import datetime
import json
import os
import stat
import subprocess
import tempfile
import unittest
from pathlib import Path

from ferramentas import robo

HOJE = datetime.date(2026, 12, 16)


class WranglerFalso:
    def __init__(self, dados=None):
        self.dados = dict(dados or {})
        self.ops = []

    def ler(self, chave):
        return self.dados.get(chave)

    def gravar(self, chave, texto=None, arquivo=None, expira_em=None):
        self.ops.append(("gravar", chave, expira_em))
        self.dados[chave] = texto if texto is not None else Path(arquivo).read_bytes()

    def apagar(self, chave):
        self.ops.append(("apagar", chave))
        self.dados.pop(chave, None)


def pacote(raiz, datas):
    pasta = Path(raiz) / "pacote"
    linhas = []
    for n, data in enumerate(datas, 1):
        nome = f"{n:02d}-receita-{n}"
        dia = pasta / nome
        dia.mkdir(parents=True)
        for i in (1, 2, 3):
            (dia / f"{i}.jpg").write_bytes(b"\xff\xd8" + bytes([n, i]))
        (dia / "legenda.txt").write_text(f"Legenda {n}\n\n#fitculinary\n", encoding="utf-8")
        linhas.append(f"{data} 12:00  Receita {n}  ({nome})")
    (pasta / "agenda.txt").write_text("\n".join(linhas) + "\n", encoding="utf-8")
    return pasta


class TestMontarFila(unittest.TestCase):
    def test_pula_dias_passados(self):
        with tempfile.TemporaryDirectory() as d:
            p = pacote(d, ["2026-12-16", "2026-12-17", "2026-12-18"])
            fila, enviados, pulados = robo.montar_fila(p, [], HOJE)
        self.assertEqual([x["data"] for x in fila], ["2026-12-17", "2026-12-18"])
        self.assertEqual([x["id"] for x in enviados], ["receita-2", "receita-3"])
        self.assertEqual(len(pulados), 1)
        self.assertIn("16/12", pulados[0])
        post = fila[0]
        self.assertEqual(post["titulo"], "Receita 2")
        self.assertEqual(post["legenda"], "Legenda 2\n\n#fitculinary")
        self.assertEqual(post["imagens"], [f"img/2026-12-17-{i}.jpg" for i in (1, 2, 3)])
        self.assertEqual(post["estado"], "esperando")
        self.assertEqual(post["tentativas"], 0)


class TestEnviar(unittest.TestCase):
    def test_envia_imagens_antes_da_fila_e_registra(self):
        with tempfile.TemporaryDirectory() as d:
            p = pacote(d, ["2026-12-17", "2026-12-18"])
            postados = Path(d) / "postados.json"
            postados.write_text("[]", encoding="utf-8")
            w = WranglerFalso()
            resumo = robo.enviar(p, w, HOJE, postados)
            chaves = [op[1] for op in w.ops]
            self.assertEqual(chaves[-1], "fila")
            self.assertEqual(len([c for c in chaves if c.startswith("img/")]), 6)
            self.assertEqual(w.dados["img/2026-12-17-2.jpg"], b"\xff\xd8\x01\x02")
            # validade: fim do dia 17/12 em Brasília (18/12 03:00 UTC) + 30 dias
            esperado = int(datetime.datetime(2027, 1, 17, 3, 0, tzinfo=datetime.timezone.utc).timestamp())
            self.assertEqual([op[2] for op in w.ops if op[1] == "img/2026-12-17-1.jpg"], [esperado])
            self.assertEqual(json.loads(postados.read_text()), [
                {"id": "receita-1", "data": "2026-12-17"}, {"id": "receita-2", "data": "2026-12-18"}])
            self.assertIn("2", resumo)

    def test_enviar_duas_vezes_nao_duplica(self):
        with tempfile.TemporaryDirectory() as d:
            p = pacote(d, ["2026-12-17", "2026-12-18"])
            postados = Path(d) / "postados.json"
            postados.write_text("[]", encoding="utf-8")
            w = WranglerFalso()
            robo.enviar(p, w, HOJE, postados)
            robo.enviar(p, w, HOJE, postados)
            self.assertEqual(len(json.loads(w.dados["fila"])), 2)
            self.assertEqual(len(json.loads(postados.read_text())), 2)

    def test_pacote_todo_no_passado_nao_grava_nada(self):
        with tempfile.TemporaryDirectory() as d:
            p = pacote(d, ["2026-12-15", "2026-12-16"])
            postados = Path(d) / "postados.json"
            postados.write_text("[]", encoding="utf-8")
            w = WranglerFalso()
            resumo = robo.enviar(p, w, HOJE, postados)
            self.assertEqual(w.ops, [])
            self.assertIn("nada", resumo.lower())


class TestEnviarComRobo(unittest.TestCase):
    def test_nao_apaga_o_que_o_robo_gravou_durante_o_envio(self):
        with tempfile.TemporaryDirectory() as d:
            p = pacote(d, ["2026-12-17"])
            postados = Path(d) / "postados.json"
            postados.write_text("[]", encoding="utf-8")
            antigo = {"data": "2026-12-16", "id": "x", "titulo": "X", "legenda": "", "imagens": [],
                      "estado": "esperando", "tentativas": 0}
            w = WranglerFalso({"fila": json.dumps([antigo])})
            gravar = w.gravar

            def gravar_e_robo_roda(chave, **kw):
                if chave.startswith("img/") and "robo" not in w.dados:
                    w.dados["robo"] = 1
                    w.dados["fila"] = json.dumps([{**antigo, "container": "car", "tentativas": 1}])
                gravar(chave, **kw)

            w.gravar = gravar_e_robo_roda
            robo.enviar(p, w, HOJE, postados)
            fila = json.loads(w.dados["fila"])
            self.assertEqual([x["data"] for x in fila], ["2026-12-16", "2026-12-17"])
            self.assertEqual(fila[0]["container"], "car")
            self.assertEqual(fila[0]["tentativas"], 1)

    def test_recusa_enviar_perto_do_meio_dia(self):
        with tempfile.TemporaryDirectory() as d:
            p = pacote(d, ["2026-12-17"])
            postados = Path(d) / "postados.json"
            postados.write_text("[]", encoding="utf-8")
            w = WranglerFalso()
            for hora, minuto in ((11, 50), (12, 10), (12, 45)):
                agora = datetime.datetime(2026, 12, 16, hora, minuto, tzinfo=robo.FUSO)
                with self.assertRaises(SystemExit):
                    robo.enviar(p, w, HOJE, postados, agora=agora)
            self.assertEqual(w.ops, [])
            agora = datetime.datetime(2026, 12, 16, 13, 0, tzinfo=robo.FUSO)
            robo.enviar(p, w, HOJE, postados, agora=agora)
            self.assertIn("fila", w.dados)


class TestTrocar(unittest.TestCase):
    def test_trocar_substitui_dias_na_fila_e_preserva_publicados(self):
        with tempfile.TemporaryDirectory() as d:
            p = pacote(d, ["2026-12-17", "2026-12-18"])
            postados = Path(d) / "postados.json"
            postados.write_text("[]", encoding="utf-8")
            fila = [
                {"data": "2026-12-17", "id": "receita-1", "titulo": "Velha 1", "legenda": "v",
                 "imagens": ["img/2026-12-17-1.jpg"], "estado": "publicado", "tentativas": 0, "midia": "9"},
                {"data": "2026-12-18", "id": "receita-2", "titulo": "Velha 2", "legenda": "v",
                 "imagens": ["img/2026-12-18-1.jpg"], "estado": "esperando", "tentativas": 1},
            ]
            w = WranglerFalso({"fila": json.dumps(fila)})
            resumo = robo.enviar(p, w, HOJE, postados, trocar=True)
            nova = json.loads(w.dados["fila"])
            self.assertEqual(nova[0], fila[0])
            self.assertEqual(nova[1]["titulo"], "Receita 2")
            self.assertEqual(nova[1]["legenda"], "Legenda 2\n\n#fitculinary")
            self.assertEqual(nova[1]["estado"], "esperando")
            self.assertEqual(nova[1]["tentativas"], 0)
            self.assertNotIn("arquivos", nova[1])
            self.assertEqual(w.dados["img/2026-12-18-2.jpg"], b"\xff\xd8\x02\x02")
            self.assertNotIn("img/2026-12-17-2.jpg", w.dados)
            self.assertIn("Trocados 1", resumo)
            self.assertIn("já publicado", resumo)

    def test_sem_trocar_continua_pulando_dias_na_fila(self):
        with tempfile.TemporaryDirectory() as d:
            p = pacote(d, ["2026-12-18"])
            postados = Path(d) / "postados.json"
            postados.write_text("[]", encoding="utf-8")
            fila = [{"data": "2026-12-18", "id": "receita-1", "titulo": "Velha", "legenda": "v",
                     "imagens": [], "estado": "esperando", "tentativas": 0}]
            w = WranglerFalso({"fila": json.dumps(fila)})
            robo.enviar(p, w, HOJE, postados)
            self.assertEqual(json.loads(w.dados["fila"]) if "fila" in w.dados else fila, fila)


class TestSituacao(unittest.TestCase):
    def test_mostra_estados_e_pausa(self):
        fila = [
            {"data": "2026-12-16", "titulo": "Omelete", "estado": "publicado"},
            {"data": "2026-12-17", "titulo": "Bolo", "estado": "falhou", "erro": "Imagem inválida"},
            {"data": "2026-12-18", "titulo": "Pão", "estado": "esperando"},
        ]
        w = WranglerFalso({"fila": json.dumps(fila), "pausado": "sim"})
        texto = robo.situacao(w, HOJE)
        self.assertIn("pausado", texto.lower())
        self.assertIn("16/12", texto)
        self.assertIn("Imagem inválida", texto)
        self.assertIn("Pão", texto)

    def test_pausar_e_retomar(self):
        w = WranglerFalso()
        robo.pausar(w)
        self.assertEqual(w.dados["pausado"], "sim")
        robo.retomar(w)
        self.assertNotIn("pausado", w.dados)


class TestChave(unittest.TestCase):
    def test_guarda_e_devolve_so_o_usuario(self):
        w = WranglerFalso()
        urls = []

        def buscar(url):
            urls.append(url)
            if url.startswith("https://graph.facebook.com"):
                raise robo.ErroRobo("Invalid OAuth access token")
            return {"user_id": "1789", "username": "fitculinary.app"}

        r = robo.guardar_chave("TOKEN-SECRETO", w, buscar)
        self.assertEqual(r, "@fitculinary.app")
        self.assertNotIn("TOKEN-SECRETO", r)
        self.assertIn("/me?fields=user_id%2Cusername", urls[-1].replace(",", "%2C"))
        chave = json.loads(w.dados["chave"])
        self.assertEqual(chave["token"], "TOKEN-SECRETO")
        self.assertEqual(chave["usuario"], "1789")
        self.assertIn("renovadaEm", chave)
        self.assertEqual(chave["api"], "https://graph.instagram.com/v26.0")
        self.assertTrue(chave["renovavel"])

    def test_chave_do_unified_login_usa_graph_facebook(self):
        w = WranglerFalso()
        urls = []

        def buscar(url):
            urls.append(url)
            if url.startswith("https://graph.facebook.com/v26.0/17841420153352290?"):
                return {"id": "17841420153352290", "username": "fitculinary.app"}
            raise robo.ErroRobo("não devia chamar")

        r = robo.guardar_chave("TOKEN-SISTEMA", w, buscar)
        self.assertEqual(r, "@fitculinary.app")
        chave = json.loads(w.dados["chave"])
        self.assertEqual(chave["usuario"], "17841420153352290")
        self.assertEqual(chave["api"], "https://graph.facebook.com/v26.0")
        self.assertFalse(chave["renovavel"])
        self.assertEqual(len(urls), 1)

    def test_chave_recusada_nao_mostra_token(self):
        def buscar(url):
            raise robo.ErroRobo("o Instagram não aceitou a chave")

        with self.assertRaises(SystemExit) as erro:
            robo.guardar_chave("TOKEN-SECRETO", WranglerFalso(), buscar)
        self.assertNotIn("TOKEN-SECRETO", str(erro.exception))


class TestWrangler(unittest.TestCase):
    def test_grava_por_arquivo_temporario_que_some(self):
        vistos = {}

        def executar(args, **kw):
            caminho = args[args.index("--path") + 1]
            vistos["args"] = args
            vistos["existia"] = os.path.exists(caminho)
            vistos["modo"] = stat.S_IMODE(os.stat(caminho).st_mode)
            vistos["caminho"] = caminho
            vistos["env"] = kw.get("env", {})
            return subprocess.CompletedProcess(args, 0, "", "")

        w = robo.Wrangler(executar=executar, env={"CLOUDFLARE_API_TOKEN": "cf", "CLOUDFLARE_ACCOUNT_ID": "id"})
        w.gravar("chave", texto='{"token":"TOKEN-SECRETO"}', expira_em=123)
        self.assertTrue(vistos["existia"])
        self.assertEqual(vistos["modo"], 0o600)
        self.assertFalse(os.path.exists(vistos["caminho"]))
        self.assertNotIn("TOKEN-SECRETO", " ".join(vistos["args"]))
        self.assertIn("--remote", vistos["args"])
        self.assertIn("--expiration", vistos["args"])
        self.assertEqual(vistos["env"]["CLOUDFLARE_API_TOKEN"], "cf")

    def test_ler_chave_ausente_devolve_none(self):
        def executar(args, **kw):
            return subprocess.CompletedProcess(args, 0, "Value not found\n", "")

        w = robo.Wrangler(executar=executar, env={})
        self.assertIsNone(w.ler("fila"))

    def test_ler_chave_ausente_no_remoto_devolve_none(self):
        def executar(args, **kw):
            return subprocess.CompletedProcess(
                args, 1, "", "✘ [ERROR] A request to the Cloudflare API (/accounts/x/storage/kv/namespaces/y/values/fila) failed.\n  Failed to fetch ... - 404: Not Found")

        w = robo.Wrangler(executar=executar, env={})
        self.assertIsNone(w.ler("fila"))

    def test_erro_do_wrangler_vira_mensagem_simples(self):
        def executar(args, **kw):
            return subprocess.CompletedProcess(args, 1, "", "Authentication error [code: 10000]")

        w = robo.Wrangler(executar=executar, env={})
        with self.assertRaises(SystemExit) as erro:
            w.gravar("pausado", texto="sim")
        self.assertIn("Authentication error", str(erro.exception))


class TestComandos(unittest.TestCase):
    def test_subcomandos_chamam_o_robo(self):
        from unittest import mock
        from ferramentas import posts_instagram as pi
        w = WranglerFalso()
        with mock.patch.object(robo, "Wrangler", return_value=w), mock.patch("builtins.print"):
            pi.main(["pausar"])
            self.assertEqual(w.dados.get("pausado"), "sim")
            pi.main(["retomar"])
            self.assertNotIn("pausado", w.dados)
            pi.main(["situacao"])


if __name__ == "__main__":
    unittest.main()


class TestChaveDoEnv(unittest.TestCase):
    def test_le_instagram_token_do_env(self):
        self.assertEqual(robo.token_do_env({"INSTAGRAM_TOKEN": "  ABC123  "}), "ABC123")

    def test_sem_a_linha_explica_o_que_fazer(self):
        with self.assertRaises(SystemExit) as erro:
            robo.token_do_env({"OUTRA": "x"})
        self.assertIn("INSTAGRAM_TOKEN=", str(erro.exception))
