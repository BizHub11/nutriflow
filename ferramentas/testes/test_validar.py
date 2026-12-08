import copy
import tempfile
import unittest
from pathlib import Path

from ferramentas.validar import validar

RECEITA_OK = {
    "id": "a",
    "titulo": "Receita A",
    "categoria": "salgadas",
    "momento": "lanche",
    "tempoTotal": 20,
    "tempoAtivo": 10,
    "rendimento": "2 porções",
    "nutrientes": ["Proteína do ovo"],
    "ingredientes": ["2 ovos"],
    "utensilios": [],
    "antesDeComecar": "",
    "calor": "",
    "passos": ["Bata os ovos."],
    "resumo": ["Bata os ovos."],
    "substituicoes": "",
    "fonte": None,
    "foto": "fotos/a.jpg",
    "descricaoFoto": "",
    "adicionadaEm": None,
}


class TestValidar(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.site = Path(self._tmp.name)
        (self.site / "fotos").mkdir()
        for nome in ("_padrao-salgadas.webp", "_padrao-doces.webp", "a.jpg"):
            (self.site / "fotos" / nome).write_bytes(b"x")

    def tearDown(self):
        self._tmp.cleanup()

    def erros_com(self, **mudancas):
        receita = copy.deepcopy(RECEITA_OK)
        receita.update(mudancas)
        return validar([receita], self.site)

    def assertErro(self, erros, trecho):
        self.assertTrue(any(trecho in e for e in erros), f"{trecho!r} não está em {erros}")

    def test_receita_valida_nao_tem_erros(self):
        self.assertEqual(validar([copy.deepcopy(RECEITA_OK)], self.site), [])

    def test_id_repetido(self):
        self.assertErro(validar([copy.deepcopy(RECEITA_OK), copy.deepcopy(RECEITA_OK)], self.site),
                        "id repetido: a")

    def test_foto_inexistente(self):
        self.assertErro(self.erros_com(foto="fotos/nao-existe.jpg"), "foto não encontrada")

    def test_tempo_ativo_maior_que_total(self):
        self.assertErro(self.erros_com(tempoAtivo=30, tempoTotal=20), "tempoAtivo maior que tempoTotal")

    def test_tempo_total_texto(self):
        self.assertErro(self.erros_com(tempoTotal="20"), "tempoTotal deve ser número")

    def test_categoria_invalida(self):
        self.assertErro(self.erros_com(categoria="bebidas"), "categoria inválida")

    def test_momento_invalido(self):
        self.assertErro(self.erros_com(momento="jantar"), "momento inválido")

    def test_sem_ingredientes(self):
        self.assertErro(self.erros_com(ingredientes=[]), "sem ingredientes")

    def test_sem_passos(self):
        self.assertErro(self.erros_com(passos=[]), "sem passos")

    def test_resumo_com_quatro_passos(self):
        self.assertErro(self.erros_com(resumo=["a", "b", "c", "d"]), "resumo deve ter de 1 a 3 passos")

    def test_texto_modelo(self):
        self.assertErro(self.erros_com(nutrientes=["Ingredientes da receita"]), "texto-modelo")

    def test_passos_modelo(self):
        self.assertErro(self.erros_com(passos=["Organize e pese os ingredientes conforme a ficha técnica."]),
                        "texto-modelo")

    def test_nota_interna_na_dica(self):
        self.assertErro(self.erros_com(dica="Ficha técnica incorporada do catálogo anexado."), "texto-modelo")

    def test_rendimento_modelo(self):
        self.assertErro(self.erros_com(rendimento="Consulte as quantidades da ficha técnica anexada."),
                        "texto-modelo")

    def test_calor_longo_demais(self):
        self.assertErro(self.erros_com(calor="x" * 161), "calor longo demais")

    def test_origem_do_preparo_invalida(self):
        self.assertErro(self.erros_com(origemPreparo="outro"), "origemPreparo inválida")

    def test_listas_precisam_ser_listas_de_texto(self):
        for campo in ("ingredientes", "passos", "nutrientes", "resumo", "utensilios"):
            with self.subTest(campo=campo):
                self.assertErro(self.erros_com(**{campo: "texto solto"}), f"{campo} deve ser lista de textos")
                self.assertErro(self.erros_com(**{campo: ["ok", 3]}), f"{campo} deve ser lista de textos")

    def test_textos_precisam_ser_texto(self):
        for campo in ("rendimento", "calor", "antesDeComecar", "substituicoes"):
            with self.subTest(campo=campo):
                self.assertErro(self.erros_com(**{campo: 5}), f"{campo} deve ser texto")

    def test_titulo_que_nao_e_texto_nao_quebra(self):
        self.assertErro(self.erros_com(titulo=42), "sem título")

    def test_dica_texto_ou_nulo(self):
        self.assertErro(self.erros_com(dica=["x"]), "dica deve ser texto ou null")

    def test_tempo_total_positivo(self):
        self.assertErro(self.erros_com(tempoTotal=-5), "tempoTotal deve ser maior que zero")

    def test_foto_fora_da_pasta_de_fotos(self):
        (self.site / "solta.jpg").write_bytes(b"x")
        self.assertErro(self.erros_com(foto="solta.jpg"), "foto deve ficar em fotos/")
        self.assertErro(self.erros_com(foto="fotos/../solta.jpg"), "foto deve ficar em fotos/")

    def test_url_da_fonte_invalida(self):
        self.assertErro(self.erros_com(fonte={"nome": "X", "url": "javascript:alert(1)"}),
                        "url da fonte inválida")

    def test_id_com_espaco(self):
        self.assertErro(self.erros_com(id="Com Espaço"),
                        "id deve ter só letras minúsculas, números e hífens")

    def test_foto_padrao_ausente(self):
        (self.site / "fotos" / "_padrao-doces.webp").unlink()
        self.assertErro(validar([copy.deepcopy(RECEITA_OK)], self.site), "foto padrão ausente")

    def _lote(self, salgadas, doces):
        lote = []
        for i in range(salgadas + doces):
            r = copy.deepcopy(RECEITA_OK)
            r["id"] = f"r{i}"
            r["categoria"] = "salgadas" if i < salgadas else "doces"
            r["foto"] = "fotos/a.jpg"
            r["amostra"] = True
            lote.append(r)
        return lote

    def test_exige_seis_amostras(self):
        self.assertErro(validar(self._lote(3, 2), self.site, exigir_amostras=True), "amostra")
        self.assertEqual(validar(self._lote(3, 3), self.site, exigir_amostras=True), [])

    def test_amostra_tres_de_cada_categoria(self):
        self.assertErro(validar(self._lote(4, 2), self.site, exigir_amostras=True), "amostra")
        self.assertErro(validar(self._lote(2, 4), self.site, exigir_amostras=True), "amostra")

    def test_amostras_so_sao_exigidas_quando_pedido(self):
        self.assertEqual(validar(self._lote(1, 0), self.site), [])


if __name__ == "__main__":
    unittest.main()
