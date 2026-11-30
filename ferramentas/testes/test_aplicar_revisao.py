import unittest

from ferramentas.aplicar_revisao import aplicar


class TestAplicarRevisao(unittest.TestCase):
    def test_troca_so_nutrientes_e_resumo(self):
        receitas = [{"id": "a", "titulo": "A", "nutrientes": ["velho"], "resumo": ["x"], "passos": ["p"]}]
        revisao = {"a": {"nutrientes": ["Proteína do ovo"], "resumo": ["Bata.", "Asse."], "titulo": "ignorado"}}
        resultado = aplicar(receitas, revisao)
        self.assertEqual(resultado[0], {"id": "a", "titulo": "A", "nutrientes": ["Proteína do ovo"],
                                        "resumo": ["Bata.", "Asse."], "passos": ["p"]})

    def test_troca_preparo_completo(self):
        receitas = [{"id": "a", "ingredientes": ["2 ovos"], "passos": ["modelo"], "antesDeComecar": "modelo",
                     "substituicoes": "modelo", "calor": "texto colado", "dica": "nota interna"}]
        novo = {"passos": ["Bata.", "Asse."], "antesDeComecar": "Preaqueça.", "substituicoes": "Use claras.",
                "calor": "Forno a 200 °C por 15 min", "dica": None, "origemPreparo": "nutriflow",
                "ingredientes": ["não deve mudar"]}
        r = aplicar(receitas, {"a": novo})[0]
        self.assertEqual(r["passos"], ["Bata.", "Asse."])
        self.assertEqual(r["antesDeComecar"], "Preaqueça.")
        self.assertEqual(r["substituicoes"], "Use claras.")
        self.assertEqual(r["calor"], "Forno a 200 °C por 15 min")
        self.assertIsNone(r["dica"])
        self.assertEqual(r["origemPreparo"], "nutriflow")
        self.assertEqual(r["ingredientes"], ["2 ovos"])

    def test_id_desconhecido(self):
        with self.assertRaises(KeyError):
            aplicar([{"id": "a"}], {"b": {"nutrientes": ["x"], "resumo": ["y"]}})


if __name__ == "__main__":
    unittest.main()
