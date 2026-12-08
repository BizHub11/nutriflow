import unittest

from ferramentas.gerar_vitrine import CAMPOS_CARTAO, montar


def receita(id_, amostra=None):
    r = {
        "id": id_, "titulo": f"Receita {id_}", "categoria": "salgadas", "momento": "lanche",
        "tempoTotal": 20, "tempoAtivo": 10, "rendimento": "2 porções",
        "nutrientes": ["Proteína"], "ingredientes": ["2 ovos"], "utensilios": [],
        "antesDeComecar": "", "calor": "", "passos": ["Bata os ovos."], "resumo": ["Bata."],
        "substituicoes": "", "dica": None, "fonte": None, "foto": f"fotos/{id_}.jpg",
        "descricaoFoto": "", "adicionadaEm": None, "origemPreparo": "fonte",
    }
    if amostra is not None:
        r["amostra"] = amostra
    return r


class TestGerarVitrine(unittest.TestCase):
    def test_amostra_leva_tudo(self):
        original = receita("a", amostra=True)
        saida = montar([original])[0]
        self.assertEqual(saida["ingredientes"], original["ingredientes"])
        self.assertEqual(saida["passos"], original["passos"])
        self.assertIs(saida["amostra"], True)

    def test_trancada_so_leva_campos_de_cartao(self):
        saida = montar([receita("b")])[0]
        self.assertEqual(set(saida), {"id", "titulo", "categoria", "momento", "tempoTotal",
                                      "tempoAtivo", "nutrientes", "resumo", "foto", "amostra"})
        self.assertEqual(set(saida) - {"amostra"}, set(CAMPOS_CARTAO))
        self.assertIs(saida["amostra"], False)

    def test_amostra_falsa_explicita_continua_trancada(self):
        saida = montar([receita("c", amostra=False)])[0]
        self.assertNotIn("ingredientes", saida)
        self.assertIs(saida["amostra"], False)

    def test_ordem_preservada(self):
        ids = ["z", "a", "m"]
        saida = montar([receita(i, amostra=(i == "a")) for i in ids])
        self.assertEqual([r["id"] for r in saida], ids)


if __name__ == "__main__":
    unittest.main()
