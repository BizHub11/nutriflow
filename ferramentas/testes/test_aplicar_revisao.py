import unittest

from ferramentas.aplicar_revisao import aplicar


class TestAplicarRevisao(unittest.TestCase):
    def test_troca_so_nutrientes_e_resumo(self):
        receitas = [{"id": "a", "titulo": "A", "nutrientes": ["velho"], "resumo": ["x"], "passos": ["p"]}]
        revisao = {"a": {"nutrientes": ["Proteína do ovo"], "resumo": ["Bata.", "Asse."], "titulo": "ignorado"}}
        resultado = aplicar(receitas, revisao)
        self.assertEqual(resultado[0], {"id": "a", "titulo": "A", "nutrientes": ["Proteína do ovo"],
                                        "resumo": ["Bata.", "Asse."], "passos": ["p"]})

    def test_id_desconhecido(self):
        with self.assertRaises(KeyError):
            aplicar([{"id": "a"}], {"b": {"nutrientes": ["x"], "resumo": ["y"]}})


if __name__ == "__main__":
    unittest.main()
