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
        momentos = [next(r["momento"] for r in rs if r["id"] == d["id"]) for d in saida]
        self.assertNotEqual(momentos[0], momentos[1])

    def test_ordem_misturada_e_fixa(self):
        rs = [receita(c) for c in "abcdefghijklmnopqrstuvwxyz"]
        uma = [d["id"] for d in pi.escolher(rs, [], 5, INICIO)]
        self.assertNotEqual(uma, list("abcde"))
        self.assertEqual(uma, [d["id"] for d in pi.escolher(list(reversed(rs)), [], 5, INICIO)])

    def test_nunca_postada_vale_mais_que_alternar(self):
        rs = [receita("a"), receita("b"), receita("z", "doces")]
        saida = pi.escolher(rs, [{"id": "z", "data": "2026-12-01"}], 2, INICIO)
        self.assertEqual([d["id"] for d in saida], ["a", "b"])


class TestTextos(unittest.TestCase):
    def test_ingredientes_corta_em_12(self):
        r = receita("a", ingredientes=[f"item {i}" for i in range(15)])
        itens, resto = pi.ingredientes_para_imagem(r)
        self.assertEqual(len(itens), 12)
        self.assertEqual(resto, 3)

    def test_ingredientes_poucos(self):
        r = receita("a", ingredientes=["a", "b", "c", "d"])
        self.assertEqual(pi.ingredientes_para_imagem(r), (["a", "b", "c", "d"], 0))

    def test_legenda_tem_avisos(self):
        texto = pi.legenda(receita("a"), False)
        self.assertIn("Receita completa no app: link na bio", texto)
        self.assertIn("Foto ilustrativa feita com IA.", texto)
        self.assertIn("Receita a", texto)
        self.assertIn("proteína dos ovos", texto)

    def test_legenda_credita_fonte(self):
        r = receita("a", fonte={"nome": "Receiteria", "url": "https://www.receiteria.com.br/x/"})
        self.assertIn("Receita adaptada de Receiteria", pi.legenda(r, False))

    def test_legenda_sem_fonte(self):
        self.assertNotIn("adaptada", pi.legenda(receita("a"), False))

    def test_legenda_nao_mostra_passos(self):
        texto = pi.legenda(receita("a"), False)
        self.assertNotIn("Bata tudo muito bem.", texto)
        self.assertNotIn("Bata e asse.", texto)
        self.assertNotIn("Resumo do preparo", texto)

    def test_legenda_completa_avisa_resumo(self):
        texto = pi.legenda(receita("a", amostra=True), True)
        self.assertIn("Resumo do preparo nas imagens.", texto)
        self.assertIn("Receita completa no app: link na bio", texto)

    def test_tempo_em_horas(self):
        self.assertIn("Pronta em 4 h", pi.legenda(receita("a", tempoTotal=240), False))
        self.assertIn("Pronta em 1 h 5 min", pi.legenda(receita("a", tempoTotal=65), False))
        self.assertIn("Pronta em 20 min", pi.legenda(receita("a"), False))


class TestPaginas(unittest.TestCase):
    SITE = Path("/tmp/site-falso")

    def test_tres_paginas(self):
        paginas = pi.paginas_html(receita("a"), False, self.SITE)
        self.assertEqual(len(paginas), 3)
        for p in paginas:
            self.assertIn("1080px", p)
            self.assertIn("1350px", p)

    def test_escapa_texto(self):
        r = receita("a", ingredientes=["Sal & <pimenta>"])
        pagina = pi.paginas_html(r, False, self.SITE)[1]
        self.assertIn("Sal &amp; &lt;pimenta&gt;", pagina)
        self.assertNotIn("<pimenta>", pagina)

    def test_titulo_longo_usa_fonte_menor(self):
        r = receita("a", titulo="X" * 45)
        self.assertIn("titulo-pequeno", pi.paginas_html(r, False, self.SITE)[0])
        self.assertIn("titulo-grande", pi.paginas_html(receita("a"), False, self.SITE)[0])

    def test_sem_preparo_quando_nao_completa(self):
        for p in pi.paginas_html(receita("a"), False, self.SITE):
            self.assertNotIn("Bata tudo muito bem.", p)
            self.assertNotIn("Bata e asse.", p)

    def test_resumo_quando_completa(self):
        pagina = pi.paginas_html(receita("a", amostra=True), True, self.SITE)[2]
        self.assertIn("Bata e asse.", pagina)
        self.assertIn("Em resumo", pagina)

    def test_fechamento_convida_para_o_app(self):
        pagina = pi.paginas_html(receita("a"), False, self.SITE)[2]
        self.assertIn("Modo de preparo completo no app FitCulinary", pagina)
        self.assertIn("Link na bio", pagina)

    def test_foto_da_receita(self):
        pagina = pi.paginas_html(receita("a"), False, self.SITE)[0]
        self.assertIn((self.SITE / "fotos/a.jpg").as_uri(), pagina)

    def test_poucos_ingredientes_letra_maior(self):
        self.assertIn('class="lista curta"', pi.paginas_html(receita("a"), False, self.SITE)[1])
        r = receita("a", ingredientes=[f"item {i}" for i in range(9)])
        self.assertIn('<ul class="lista">', pi.paginas_html(r, False, self.SITE)[1])

    def test_ingredientes_que_sobram(self):
        r = receita("a", ingredientes=[f"item {i}" for i in range(15)])
        self.assertIn("e mais 3 no app", pi.paginas_html(r, False, self.SITE)[1])


def fotografar_falso(html, destino):
    destino.write_bytes(b"jpg")


class TestPacote(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.saida = self.tmp / "instagram"
        self.registro = self.tmp / "postados.json"
        self.registro.write_text("[]\n", encoding="utf-8")
        self.rs = [receita("a"), receita("b", "doces")]

    def montar(self, dias=2):
        return pi.montar_pacote(self.rs, [], dias, INICIO, self.saida, self.tmp, fotografar=fotografar_falso)

    def test_pacote_cria_pastas_e_agenda(self):
        pasta = self.montar()
        self.assertEqual(pasta, self.saida / "2026-12-15")
        dias = sorted(p.name for p in pasta.iterdir() if p.is_dir())
        self.assertEqual(dias, ["01-a", "02-b"])
        for d in dias:
            for nome in ("1.jpg", "2.jpg", "3.jpg", "legenda.txt"):
                self.assertTrue((pasta / d / nome).exists(), f"{d}/{nome}")
        linhas = (pasta / "agenda.txt").read_text(encoding="utf-8").strip().splitlines()
        self.assertEqual(len(linhas), 2)
        self.assertTrue(linhas[0].startswith("2026-12-15 12:00"))
        self.assertIn("(01-a)", linhas[0])

    def test_pacote_nao_mexe_no_registro(self):
        self.montar()
        self.assertEqual(self.registro.read_text(encoding="utf-8"), "[]\n")

    def test_confirmar_grava(self):
        pasta = self.montar()
        self.assertEqual(pi.confirmar(pasta, self.registro), 2)
        dados = json.loads(self.registro.read_text(encoding="utf-8"))
        self.assertEqual(dados, [{"id": "a", "data": "2026-12-15"}, {"id": "b", "data": "2026-12-16"}])

    def test_confirmar_duas_vezes(self):
        pasta = self.montar()
        pi.confirmar(pasta, self.registro)
        self.assertEqual(pi.confirmar(pasta, self.registro), 0)
        self.assertEqual(len(json.loads(self.registro.read_text(encoding="utf-8"))), 2)

    def test_sem_chrome_para_com_mensagem(self):
        with mock.patch.object(pi, "CHROME", self.tmp / "nao-existe"):
            with self.assertRaises(SystemExit) as erro:
                pi.montar_pacote(self.rs, [], 2, INICIO, self.saida, self.tmp)
        self.assertIn("Chrome não encontrado", str(erro.exception))
        self.assertFalse((self.saida / "2026-12-15").exists())

    def test_refazer_regera_dia_com_receita_atual(self):
        pasta = self.montar()
        fotos = []
        self.rs[1]["ingredientes"] = ["3 ovos"]
        self.rs[1]["titulo"] = "Receita b corrigida"
        refeitos = pi.refazer(pasta, ["b"], self.rs, self.tmp,
                              fotografar=lambda html, destino: (fotos.append(html), destino.write_bytes(b"novo")))
        self.assertEqual(refeitos, ["02-b"])
        self.assertEqual(len(fotos), 3)
        self.assertIn("3 ovos", fotos[1])
        self.assertEqual((pasta / "02-b" / "2.jpg").read_bytes(), b"novo")
        self.assertEqual((pasta / "01-a" / "2.jpg").read_bytes(), b"jpg")
        self.assertTrue((pasta / "02-b" / "legenda.txt").read_text(encoding="utf-8").startswith("Receita b corrigida"))

    def test_refazer_id_fora_do_pacote_avisa(self):
        pasta = self.montar()
        with self.assertRaises(SystemExit) as erro:
            pi.refazer(pasta, ["zzz"], self.rs, self.tmp, fotografar=fotografar_falso)
        self.assertIn("zzz", str(erro.exception))

    def test_pacote_existente_nao_e_apagado(self):
        self.montar()
        with self.assertRaises(SystemExit):
            self.montar()


class TestInicio(unittest.TestCase):
    HOJE = datetime.date(2026, 12, 27)

    def test_sem_postados_comeca_amanha(self):
        self.assertEqual(pi.proximo_inicio([], self.HOJE), datetime.date(2026, 12, 28))

    def test_continua_depois_do_ultimo_agendado(self):
        postados = [{"id": "a", "data": "2026-12-16"}, {"id": "b", "data": "2026-12-29"}]
        self.assertEqual(pi.proximo_inicio(postados, self.HOJE), datetime.date(2026, 12, 30))

    def test_agendados_antigos_nao_atrasam(self):
        self.assertEqual(pi.proximo_inicio([{"id": "a", "data": "2026-12-01"}], self.HOJE),
                         datetime.date(2026, 12, 28))
