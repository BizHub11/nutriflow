import datetime
import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from ferramentas import posts_instagram as pi

INICIO = datetime.date(2026, 12, 15)


def receita(id_, categoria="salgadas", momento="lanche", amostra=False, foto=None, **extra):
    r = {
        "id": id_, "titulo": f"Receita {id_}", "categoria": categoria, "momento": momento,
        "tempoTotal": 20, "tempoAtivo": None, "rendimento": "2 porções",
        "nutrientes": ["Proteína dos ovos", "Fibras da aveia"], "ingredientes": ["2 ovos", "1 colher de aveia"],
        "utensilios": [], "antesDeComecar": "", "calor": "", "passos": ["Bata tudo muito bem."],
        "resumo": ["Bata e asse."], "substituicoes": "", "dica": None, "fonte": None,
        "foto": foto or f"fotos/{id_}.jpg", "descricaoFoto": "", "adicionadaEm": "2026-12-11",
        "origemPreparo": "fonte",
    }
    if amostra:
        r["amostra"] = True
    r.update(extra)
    return r


class TestEscolher(unittest.TestCase):
    def test_nunca_postadas_primeiro(self):
        rs = [receita("a"), receita("b"), receita("c")]
        saida = pi.escolher(rs, [{"id": "a", "data": "2026-12-01"}], 2, INICIO)
        self.assertNotIn("a", [d["id"] for d in saida])

    def test_alterna_categoria(self):
        rs = [receita("s1"), receita("s2"), receita("d1", "doces"), receita("d2", "doces")]
        saida = pi.escolher(rs, [], 4, INICIO)
        cats = [next(r["categoria"] for r in rs if r["id"] == d["id"]) for d in saida]
        for a, b in zip(cats, cats[1:]):
            self.assertNotEqual(a, b)

    def test_sem_foto_reserva(self):
        rs = [receita("a", foto="fotos/_padrao-doces.webp"), receita("b"), receita("c")]
        saida = pi.escolher(rs, [], 3, INICIO)
        self.assertNotIn("a", [d["id"] for d in saida])

    def test_amostra_no_dia_1_e_8(self):
        rs = [receita(f"r{i:02d}", "salgadas" if i % 2 else "doces") for i in range(10)]
        rs += [receita("am1", amostra=True), receita("am2", "doces", amostra=True)]
        saida = pi.escolher(rs, [], 8, INICIO)
        self.assertTrue(saida[0]["completa"])
        self.assertTrue(saida[7]["completa"])
        self.assertEqual(sum(d["completa"] for d in saida), 2)

    def test_sem_repetir_no_pacote(self):
        rs = [receita(i) for i in "abcde"]
        postados = [{"id": i, "data": f"2026-12-0{n}"} for n, i in enumerate("edcba", 1)]
        saida = pi.escolher(rs, postados, 3, INICIO)
        ids = [d["id"] for d in saida]
        self.assertEqual(len(set(ids)), 3)
        self.assertEqual(set(ids), {"e", "d", "c"})

    def test_datas_seguidas(self):
        saida = pi.escolher([receita(i) for i in "abc"], [], 3, INICIO)
        self.assertEqual([d["data"] for d in saida], ["2026-12-15", "2026-12-16", "2026-12-17"])

    def test_menos_receitas_que_dias(self):
        self.assertEqual(len(pi.escolher([receita("a"), receita("b")], [], 5, INICIO)), 2)

    def test_evita_mesmo_momento_seguido(self):
        rs = [receita("a", momento="café"), receita("b", momento="café"), receita("c", momento="lanche")]
        saida = pi.escolher(rs, [], 2, INICIO)
        self.assertEqual([d["id"] for d in saida], ["a", "c"])

    def test_nunca_postada_vale_mais_que_alternar(self):
        rs = [receita("a"), receita("b"), receita("z", "doces")]
        saida = pi.escolher(rs, [{"id": "z", "data": "2026-12-01"}], 2, INICIO)
        self.assertEqual([d["id"] for d in saida], ["a", "b"])
