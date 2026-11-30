import tempfile
import unittest
from pathlib import Path

from ferramentas.gerar_foto import achar_imagem_base64, exportacoes, ler_env, ler_estilo, montar_prompt


class TestGerarFoto(unittest.TestCase):
    def test_ler_env_ignora_comentarios_e_tira_aspas(self):
        with tempfile.TemporaryDirectory() as pasta:
            (Path(pasta) / ".env").write_text('# comentário\n\nA=1\nB="dois"\nC=\'tres\'\n', encoding="utf-8")
            self.assertEqual(ler_env(Path(pasta)), {"A": "1", "B": "dois", "C": "tres"})

    def test_ler_env_sem_arquivo(self):
        with tempfile.TemporaryDirectory() as pasta:
            self.assertEqual(ler_env(Path(pasta)), {})

    def test_exportacoes_seguras_para_o_shell(self):
        env = {"CLOUDFLARE_ACCOUNT_ID": "abc", "CLOUDFLARE_API_TOKEN": "t$ok'en; rm -rf x", "OUTRA": "y"}
        linhas = exportacoes(env).splitlines()
        self.assertEqual(linhas[0], "export CLOUDFLARE_ACCOUNT_ID=abc")
        self.assertEqual(linhas[1], "export CLOUDFLARE_API_TOKEN='t$ok'\"'\"'en; rm -rf x'")
        self.assertEqual(len(linhas), 2)

    def test_exportacoes_sem_chave_falha(self):
        with self.assertRaises(SystemExit):
            exportacoes({"CLOUDFLARE_ACCOUNT_ID": "abc"})

    def test_montar_prompt(self):
        prompt = montar_prompt("A bowl.", "Food photography.")
        self.assertTrue(prompt.startswith("A bowl."))
        self.assertTrue(prompt.endswith("Food photography."))

    def test_estilo_vem_do_markdown(self):
        estilo = ler_estilo()
        self.assertTrue(estilo.startswith("Professional food photography"))
        self.assertIn("no watermark", estilo)
        self.assertNotIn("\n", estilo)

    def test_imagem_no_formato_cloudflare(self):
        dados = "a" * 1001
        self.assertEqual(achar_imagem_base64({"result": {"image": dados}}), dados)

    def test_imagem_no_formato_gemini(self):
        resposta = {"steps": [{"content": [{"type": "image", "data": "x"}]}]}
        self.assertEqual(achar_imagem_base64(resposta), "x")

    def test_resposta_sem_imagem(self):
        self.assertIsNone(achar_imagem_base64({"errors": []}))


if __name__ == "__main__":
    unittest.main()
