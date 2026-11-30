import unittest

from ferramentas.migrar import converter, gerar_ids, slug

ANTIGA = {
    "title": "Filé de Tilápia Empanado",
    "category": "salgadas",
    "moment": "almoço/jantar",
    "time": 25,
    "activeTime": 10,
    "nutrients": ["Proteína"],
    "steps": ["a", "b", "c"],
    "substitutions": "Troque X por Y.",
    "ingredients": ["4 filés"],
    "utensils": ["Assadeira"],
    "yield": "2 porções",
    "prep": "Seque os filés.",
    "oven": "Forno a 200 °C",
    "detailedSteps": ["passo 1", "passo 2"],
    "note": "Dica boa.",
    "image": "./recipes/catalog/recipe-019.webp",
    "source": "Receiteria",
    "source_url": "https://www.receiteria.com.br/x",
}


class TestSlug(unittest.TestCase):
    def test_remove_acentos(self):
        self.assertEqual(slug("Filé de Tilápia Empanado"), "file-de-tilapia-empanado")

    def test_remove_simbolos(self):
        self.assertEqual(slug("Overnight de cacau & chia"), "overnight-de-cacau-chia")

    def test_slug_repetido_ganha_sufixo(self):
        self.assertEqual(gerar_ids(["Bolo", "bolo!"]), ["bolo", "bolo-2"])


class TestConverter(unittest.TestCase):
    def test_mapeia_campos(self):
        r = converter(dict(ANTIGA), None)
        self.assertEqual(r["titulo"], "Filé de Tilápia Empanado")
        self.assertEqual(r["categoria"], "salgadas")
        self.assertEqual(r["momento"], "almoço/jantar")
        self.assertEqual(r["tempoTotal"], 25)
        self.assertEqual(r["tempoAtivo"], 10)
        self.assertEqual(r["nutrientes"], ["Proteína"])
        self.assertEqual(r["resumo"], ["a", "b", "c"])
        self.assertEqual(r["substituicoes"], "Troque X por Y.")
        self.assertEqual(r["ingredientes"], ["4 filés"])
        self.assertEqual(r["utensilios"], ["Assadeira"])
        self.assertEqual(r["rendimento"], "2 porções")
        self.assertEqual(r["antesDeComecar"], "Seque os filés.")
        self.assertEqual(r["calor"], "Forno a 200 °C")
        self.assertEqual(r["passos"], ["passo 1", "passo 2"])
        self.assertEqual(r["dica"], "Dica boa.")
        self.assertEqual(r["fonte"], {"nome": "Receiteria", "url": "https://www.receiteria.com.br/x"})
        self.assertEqual(r["descricaoFoto"], "")
        self.assertIsNone(r["adicionadaEm"])

    def test_sem_fonte(self):
        antiga = dict(ANTIGA)
        del antiga["source"], antiga["source_url"]
        self.assertIsNone(converter(antiga, None)["fonte"])

    def test_sem_tempo_ativo(self):
        antiga = dict(ANTIGA)
        del antiga["activeTime"]
        self.assertIsNone(converter(antiga, None)["tempoAtivo"])

    def test_sem_passos_detalhados_usa_steps(self):
        antiga = dict(ANTIGA)
        del antiga["detailedSteps"]
        self.assertEqual(converter(antiga, None)["passos"], ["a", "b", "c"])

    def test_detalhes_sobrescrevem(self):
        r = converter(dict(ANTIGA), {"yield": "4 porções", "ingredients": ["8 filés"]})
        self.assertEqual(r["rendimento"], "4 porções")
        self.assertEqual(r["ingredientes"], ["8 filés"])


if __name__ == "__main__":
    unittest.main()
