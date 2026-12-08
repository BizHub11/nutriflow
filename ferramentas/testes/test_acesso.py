import unittest

from ferramentas.acesso import montar_sql


class TestMontarSql(unittest.TestCase):
    def test_liberar_normaliza_email_e_usa_produto(self):
        sql = montar_sql("liberar", [" Maria@X.com ", "app"], hoje="2026-12-08")
        self.assertIn("'maria@x.com'", sql)
        self.assertIn("'app'", sql)
        self.assertIn("'manual-20261208-liberar-", sql)
        self.assertIn("+365 days", sql)
        self.assertIn("ON CONFLICT (pedido_id, produto) DO NOTHING", sql)

    def test_pedido_id_unico_por_email_e_por_momento(self):
        import re
        def pid(email, hora):
            sql = montar_sql("liberar", [email, "app"], hoje="2026-12-08", hora=hora)
            return re.search(r"'(manual-[^']+)'", sql).group(1)
        a = pid("a@x.com", "101010")
        self.assertNotEqual(a, pid("b@x.com", "101010"))
        self.assertNotEqual(a, pid("a@x.com", "101011"))
        self.assertEqual(a, pid(" A@X.com ", "101010"))
        self.assertTrue(a.startswith("manual-20261208-liberar-101010-"))

    def test_liberar_com_dias(self):
        self.assertIn("+30 days", montar_sql("liberar", ["a@b.com", "cardapio", "30"], hoje="2026-12-08"))

    def test_email_com_aspas_ou_ponto_e_virgula(self):
        for ruim in ["a'b@x.com", "a@x.com; DROP TABLE acessos", 'a"@x.com', "a@x.com'--", "sem-arroba", ""]:
            with self.assertRaises(ValueError, msg=ruim):
                montar_sql("liberar", [ruim, "app"])

    def test_produto_invalido(self):
        for ruim in ["outro", "APP", "app'; --", ""]:
            with self.assertRaises(ValueError, msg=ruim):
                montar_sql("liberar", ["a@b.com", ruim])

    def test_dias_invalidos(self):
        for ruim in ["abc", "1.5", "-3", "0", "10; x", "", "99999"]:
            with self.assertRaises(ValueError, msg=ruim):
                montar_sql("liberar", ["a@b.com", "app", ruim])

    def test_cancelar(self):
        sql = montar_sql("cancelar", ["Maria@X.com", "app"])
        self.assertIn("'cancelado'", sql)
        self.assertIn("'maria@x.com'", sql)
        with self.assertRaises(ValueError):
            montar_sql("cancelar", ["a@b.com", "x"])

    def test_trocar_email(self):
        sql = montar_sql("trocar-email", ["Velho@x.com", "novo@x.com"])
        self.assertIn("'velho@x.com'", sql)
        self.assertIn("'novo@x.com'", sql)
        with self.assertRaises(ValueError):
            montar_sql("trocar-email", ["velho@x.com", "novo'@x.com"])

    def test_ver(self):
        sql = montar_sql("ver", ["Maria@X.com"])
        self.assertTrue(sql.startswith("SELECT"))
        self.assertIn("'maria@x.com'", sql)

    def test_subcomando_e_numero_de_argumentos(self):
        with self.assertRaises(ValueError):
            montar_sql("apagar", ["a@b.com"])
        with self.assertRaises(ValueError):
            montar_sql("ver", [])
        with self.assertRaises(ValueError):
            montar_sql("liberar", ["a@b.com"])
        with self.assertRaises(ValueError):
            montar_sql("liberar", ["a@b.com", "app", "5", "extra"])


if __name__ == "__main__":
    unittest.main()
