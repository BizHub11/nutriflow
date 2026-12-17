"""Comandos do Mac para o robô do Instagram (Worker em robo/).

Enviam o pacote aprovado para a fila do robô e leem a situação, sempre pelo `wrangler kv`,
com as chaves do Cloudflare lidas do .env (sem exibir). A chave do Instagram nunca é impressa.
"""
import datetime
import json
import os
import subprocess
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from ferramentas.gerar_foto import CHAVES_CLOUDFLARE, CONTEXTO_SSL, ler_env

RAIZ = Path(__file__).resolve().parent.parent
CONFIG = RAIZ / "robo" / "wrangler.toml"
API = "https://graph.instagram.com/v26.0"
API_FACEBOOK = "https://graph.facebook.com/v26.0"
# Número da conta profissional @fitculinary.app no Instagram (não é segredo; aparece no painel da Meta).
CONTA_IG = "17841420153352290"
FUSO = datetime.timezone(datetime.timedelta(hours=-3))  # Brasília, sem horário de verão
DIAS_GUARDADA = 30


class ErroRobo(Exception):
    pass


def _dm(data):
    return f"{data[8:10]}/{data[5:7]}"


class Wrangler:
    """Lê e grava no KV ROBO do robô pelo wrangler (no Cloudflare de verdade, --remote)."""

    def __init__(self, config=CONFIG, executar=subprocess.run, env=None):
        self.config = str(config)
        self.executar = executar
        if env is None:
            lidas = ler_env()
            env = {c: lidas[c] for c in CHAVES_CLOUDFLARE if lidas.get(c)}
        self.env = {**os.environ, **env}

    def _rodar(self, *args):
        comando = ["npx", "--yes", "wrangler", "kv", "key", *args,
                   "--binding", "ROBO", "--remote", "--config", self.config]
        r = self.executar(comando, capture_output=True, text=True, env=self.env, cwd=str(RAIZ))
        return r

    def ler(self, chave):
        r = self._rodar("get", chave, "--text")
        saida = (r.stdout or "") + (r.stderr or "")
        if "Value not found" in saida or "404: Not Found" in saida:
            return None
        if r.returncode != 0:
            raise SystemExit(f"Não consegui ler '{chave}' no robô: {(r.stderr or '').strip()[-300:]}")
        return r.stdout

    def gravar(self, chave, texto=None, arquivo=None, expira_em=None):
        temporario = None
        try:
            if texto is not None:
                fd, temporario = tempfile.mkstemp(prefix="robo-")
                os.chmod(temporario, 0o600)
                with os.fdopen(fd, "w", encoding="utf-8") as f:
                    f.write(texto)
                arquivo = temporario
            extra = ["--expiration", str(expira_em)] if expira_em else []
            r = self._rodar("put", chave, "--path", str(arquivo), *extra)
            if r.returncode != 0:
                raise SystemExit(f"Não consegui gravar '{chave}' no robô: {(r.stderr or '').strip()[-300:]}")
        finally:
            if temporario and os.path.exists(temporario):
                os.remove(temporario)

    def apagar(self, chave):
        r = self._rodar("delete", chave)
        if r.returncode != 0 and "not found" not in ((r.stdout or "") + (r.stderr or "")).lower():
            raise SystemExit(f"Não consegui apagar '{chave}' no robô: {(r.stderr or '').strip()[-300:]}")


def _ler_agenda(pasta):
    for linha in (Path(pasta) / "agenda.txt").read_text(encoding="utf-8").splitlines():
        if not linha.strip():
            continue
        data, _hora, resto = linha.split(None, 2)
        titulo, nome = resto.rsplit("(", 1)
        nome = nome.strip().rstrip(")")
        yield data, titulo.strip(), nome


def montar_fila(pasta, fila_atual, hoje, trocar=False):
    """Junta os dias do pacote à fila. Pula dias de hoje para trás e datas que já estão na fila.

    Com `trocar`, um dia que ainda espera na fila é substituído pela versão do pacote (ex.: receita
    corrigida); dia já publicado nunca é trocado.
    """
    pasta = Path(pasta)
    na_fila = {p["data"]: p for p in fila_atual}
    fila = [dict(p) for p in fila_atual]
    enviados, pulados = [], []
    for data, titulo, nome in _ler_agenda(pasta):
        if data <= hoje.isoformat():
            pulados.append(f"{_dm(data)} {titulo}: o dia já passou")
            continue
        if data in na_fila:
            if not trocar:
                pulados.append(f"{_dm(data)} {titulo}: esse dia já está na fila")
                continue
            if na_fila[data].get("estado") != "esperando":
                pulados.append(f"{_dm(data)} {titulo}: já publicado, não dá para trocar")
                continue
        imagens = sorted((pasta / nome).glob("*.jpg"), key=lambda p: int(p.stem))
        post = {
            "data": data,
            "id": nome.split("-", 1)[1],
            "titulo": titulo,
            "legenda": (pasta / nome / "legenda.txt").read_text(encoding="utf-8").strip(),
            "imagens": [f"img/{data}-{i}.jpg" for i in range(1, len(imagens) + 1)],
            "arquivos": [str(p) for p in imagens],
            "estado": "esperando",
            "tentativas": 0,
        }
        fila = [p for p in fila if p["data"] != data] + [post]
        na_fila[data] = post
        enviados.append(post)
    fila.sort(key=lambda p: p["data"])
    return fila, enviados, pulados


def _validade(data):
    """Fim do dia do post em Brasília + 30 dias, em segundos desde 1970."""
    dia = datetime.date.fromisoformat(data) + datetime.timedelta(days=1 + DIAS_GUARDADA)
    return int(datetime.datetime.combine(dia, datetime.time(0, 0), FUSO).timestamp())


def _registrar_postados(arquivo, posts):
    registro = json.loads(Path(arquivo).read_text(encoding="utf-8"))
    ja = {(p["id"], p["data"]) for p in registro}
    for p in posts:
        if (p["id"], p["data"]) not in ja:
            registro.append({"id": p["id"], "data": p["data"]})
            ja.add((p["id"], p["data"]))
    registro.sort(key=lambda p: (p["data"], p["id"]))
    Path(arquivo).write_text(json.dumps(registro, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


JANELA_DO_ROBO = (datetime.time(11, 50), datetime.time(12, 45))


def enviar(pasta, wrangler, hoje, arquivo_postados, agora=None, trocar=False):
    """Manda o pacote aprovado para a fila do robô e marca as receitas como postadas.

    Recusa perto do meio-dia (o robô pode estar gravando a fila) e, antes de gravar, lê a fila de
    novo para não apagar o que o robô escreveu enquanto as imagens subiam.
    """
    if agora is not None:
        hora = agora.astimezone(FUSO).time()
        if JANELA_DO_ROBO[0] <= hora <= JANELA_DO_ROBO[1]:
            raise SystemExit("O robô posta por volta do meio-dia: envie o pacote antes das 11:50 ou depois das 12:45.")
    atual = json.loads(wrangler.ler("fila") or "[]")
    fila, enviados, pulados = montar_fila(pasta, atual, hoje, trocar)
    linhas = [f"pulado: {p}" for p in pulados]
    if not enviados:
        return "\n".join(linhas + ["Nada enviado: nenhum dia novo neste pacote."])
    for post in enviados:
        for chave, arquivo in zip(post["imagens"], post["arquivos"]):
            wrangler.gravar(chave, arquivo=arquivo, expira_em=_validade(post["data"]))
    fresca = {p["data"]: p for p in json.loads(wrangler.ler("fila") or "[]")}
    trocados = 0
    for p in enviados:
        antigo = fresca.get(p["data"])
        if antigo is not None and not (trocar and antigo.get("estado") == "esperando"):
            continue
        trocados += antigo is not None
        fresca[p["data"]] = {k: v for k, v in p.items() if k != "arquivos"}
    fila = sorted(fresca.values(), key=lambda p: p["data"])
    wrangler.gravar("fila", texto=json.dumps(fila, ensure_ascii=False))
    _registrar_postados(arquivo_postados, enviados)
    primeiro, ultimo = enviados[0]["data"], enviados[-1]["data"]
    if trocados:
        linhas.append(f"Trocados {trocados} posts na fila do robô ({_dm(primeiro)} a {_dm(ultimo)}).")
    if len(enviados) > trocados:
        linhas.append(f"Enviados {len(enviados) - trocados} posts novos para o robô ({_dm(primeiro)} a {_dm(ultimo)}).")
    return "\n".join(linhas)


NOMES = {"esperando": "na fila", "publicado": "publicado", "falhou": "não saiu"}


def situacao(wrangler, hoje):
    fila = json.loads(wrangler.ler("fila") or "[]")
    linhas = []
    if wrangler.ler("pausado"):
        linhas.append("O robô está PAUSADO (nada sai até 'retomar').")
    for p in fila:
        linha = f"{_dm(p['data'])}  {NOMES.get(p['estado'], p['estado']):<10} {p['titulo']}"
        if p.get("erro") and p["estado"] != "publicado":
            linha += f"  (motivo: {p['erro']})"
        linhas.append(linha)
    futuros = [p for p in fila if p["estado"] == "esperando" and p["data"] > hoje.isoformat()]
    linhas.append(f"Dias na fila depois de hoje: {len(futuros)}")
    return "\n".join(linhas)


def pausar(wrangler):
    wrangler.gravar("pausado", texto="sim")


def retomar(wrangler):
    wrangler.apagar("pausado")


def buscar_json(url):
    try:
        with urllib.request.urlopen(url, timeout=30, context=CONTEXTO_SSL) as r:
            return json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as erro:
        try:
            msg = json.loads(erro.read().decode("utf-8"))["error"]["message"]
        except Exception:
            msg = f"erro {erro.code}"
        raise ErroRobo(msg) from None
    except urllib.error.URLError:
        raise ErroRobo("sem conexão com o Instagram") from None


def token_do_env(env):
    """A chave do Instagram colada pelo dono no .env (linha INSTAGRAM_TOKEN=...)."""
    token = (env.get("INSTAGRAM_TOKEN") or "").strip()
    if not token:
        raise SystemExit("Não achei a linha INSTAGRAM_TOKEN= no .env. Abra o .env, adicione "
                         "INSTAGRAM_TOKEN=<a chave> numa linha nova, salve e rode de novo.")
    return token


def guardar_chave(token, wrangler, buscar=buscar_json):
    """Confere a chave no Instagram e guarda no robô. Devolve só o @ da conta.

    Aceita os dois tipos de chave da Meta: a do "Unified login" (usuário do sistema, nunca vence,
    endereço graph.facebook.com) e a do login do Instagram (vale 60 dias, renovada pelo robô).
    """
    agora = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    try:
        q = urllib.parse.urlencode({"fields": "id,username", "access_token": token})
        eu = buscar(f"{API_FACEBOOK}/{CONTA_IG}?{q}")
        chave = {"token": token, "usuario": str(eu["id"]), "api": API_FACEBOOK,
                 "renovavel": False, "renovadaEm": agora}
    except ErroRobo:
        q = urllib.parse.urlencode({"fields": "user_id,username", "access_token": token})
        try:
            eu = buscar(f"{API}/me?{q}")
        except ErroRobo as erro:
            raise SystemExit(f"O Instagram não aceitou a chave: {str(erro).replace(token, '***')}") from None
        chave = {"token": token, "usuario": str(eu["user_id"]), "api": API,
                 "renovavel": True, "renovadaEm": agora}
    wrangler.gravar("chave", texto=json.dumps(chave))
    return f"@{eu['username']}"
