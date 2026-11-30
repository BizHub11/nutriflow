"""Gera fotos de receita no Cloudflare Workers AI (FLUX Schnell) e prepara a escolhida para o site.

Uso:
    python3 -m ferramentas.gerar_foto gerar <id> "<descrição do prato em inglês>" [-n 3]
        → rascunhos/fotos/<id>-1.jpg ... <id>-n.jpg
    python3 -m ferramentas.gerar_foto finalizar <arquivo escolhido> <id>
        → site/fotos/<id>.jpg (1200 px de largura, JPEG qualidade 80)

As chaves vêm do .env na raiz do projeto (CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN) e nunca são impressas.
"""
import argparse
import base64
import json
import shlex
import ssl
import subprocess
import urllib.error
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
RASCUNHOS = RAIZ / "rascunhos" / "fotos"
FOTOS_SITE = RAIZ / "site" / "fotos"
MODELO = "@cf/black-forest-labs/flux-1-schnell"
TITULO_ESTILO = "## Texto enviado ao gerador"

# O Python do python.org no Mac às vezes não acha os certificados; usa os do sistema.
_CERTS_MAC = Path("/etc/ssl/cert.pem")
CONTEXTO_SSL = ssl.create_default_context(cafile=str(_CERTS_MAC) if _CERTS_MAC.exists() else None)


def ler_env(raiz=RAIZ):
    env = {}
    arquivo = Path(raiz) / ".env"
    if not arquivo.exists():
        return env
    for linha in arquivo.read_text(encoding="utf-8").splitlines():
        linha = linha.strip()
        if linha and not linha.startswith("#") and "=" in linha:
            chave, valor = linha.split("=", 1)
            env[chave.strip()] = valor.strip().strip('"').strip("'")
    return env


CHAVES_CLOUDFLARE = ("CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN")


def exportacoes(env):
    """Linhas `export CHAVE=valor` seguras para o shell (usado pelo publicar.sh; nunca executa o .env)."""
    faltando = [c for c in CHAVES_CLOUDFLARE if not env.get(c)]
    if faltando:
        raise SystemExit(f"Falta {', '.join(faltando)} no .env da raiz do projeto.")
    return "\n".join(f"export {c}={shlex.quote(env[c])}" for c in CHAVES_CLOUDFLARE)


def ler_estilo():
    texto = (Path(__file__).parent / "estilo-fotos.md").read_text(encoding="utf-8")
    bloco = texto.split(TITULO_ESTILO, 1)[1].split("\n", 1)[1]
    bloco = bloco.split("\n## ", 1)[0]
    return " ".join(linha.strip() for linha in bloco.splitlines() if linha.strip())


def montar_prompt(descricao, estilo):
    return f"{descricao.strip()} {estilo}"


def achar_imagem_base64(objeto):
    """Procura a imagem em base64 em qualquer lugar da resposta."""
    if isinstance(objeto, dict):
        if objeto.get("type") == "image" and isinstance(objeto.get("data"), str):
            return objeto["data"]
        if isinstance(objeto.get("image"), str) and len(objeto["image"]) > 1000:
            return objeto["image"]
        valores = objeto.values()
    elif isinstance(objeto, list):
        valores = objeto
    else:
        return None
    for valor in valores:
        achado = achar_imagem_base64(valor)
        if achado:
            return achado
    return None


def _chamar_cloudflare(prompt, env):
    url = f"https://api.cloudflare.com/client/v4/accounts/{env['CLOUDFLARE_ACCOUNT_ID']}/ai/run/{MODELO}"
    req = urllib.request.Request(
        url, method="POST", data=json.dumps({"prompt": prompt, "steps": 8}).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {env['CLOUDFLARE_API_TOKEN']}"})
    try:
        with urllib.request.urlopen(req, timeout=180, context=CONTEXTO_SSL) as resp:
            resposta = json.loads(resp.read())
    except urllib.error.HTTPError as erro:
        raise RuntimeError(f"HTTP {erro.code}: {erro.read().decode(errors='replace')[:400]}") from None
    dados = achar_imagem_base64(resposta)
    if not dados:
        raise RuntimeError("a resposta não trouxe imagem")
    return base64.b64decode(dados)


def gerar_opcoes(id_, descricao, n=3):
    env = ler_env()
    faltando = [c for c in ("CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN") if not env.get(c)]
    if faltando:
        raise SystemExit(f"Falta {', '.join(faltando)} no .env da raiz do projeto.")
    prompt = montar_prompt(descricao, ler_estilo())
    RASCUNHOS.mkdir(parents=True, exist_ok=True)
    geradas = []
    for i in range(1, n + 1):
        try:
            destino = RASCUNHOS / f"{id_}-{i}.jpg"
            destino.write_bytes(_chamar_cloudflare(prompt, env))
            geradas.append(destino)
            print(f"ok: {destino.relative_to(RAIZ)}")
        except Exception as erro:  # uma opção com erro não interrompe as outras
            print(f"erro na opção {i}: {erro}")
    return geradas


def finalizar(origem, id_):
    FOTOS_SITE.mkdir(parents=True, exist_ok=True)
    destino = FOTOS_SITE / f"{id_}.jpg"
    subprocess.run(["sips", "--resampleWidth", "1200", "-s", "format", "jpeg", "-s", "formatOptions", "80",
                    str(origem), "--out", str(destino)], check=True, capture_output=True)
    print(f"ok: {destino.relative_to(RAIZ)}")
    return destino


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="comando", required=True)
    g = sub.add_parser("gerar")
    g.add_argument("id")
    g.add_argument("descricao")
    g.add_argument("-n", type=int, default=3)
    f = sub.add_parser("finalizar")
    f.add_argument("arquivo")
    f.add_argument("id")
    sub.add_parser("exportar-env")
    args = p.parse_args()
    if args.comando == "exportar-env":
        print(exportacoes(ler_env()))
    elif args.comando == "gerar":
        gerar_opcoes(args.id, args.descricao, args.n)
    else:
        finalizar(Path(args.arquivo), args.id)


if __name__ == "__main__":
    main()
