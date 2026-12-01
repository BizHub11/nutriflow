import struct
import unittest

from ferramentas.gerar_icones import desenhar, ico, png


class TestGerarIcones(unittest.TestCase):
    def test_png_tem_o_tamanho_pedido(self):
        dados = png(16, desenhar(16, amostras=1))
        self.assertEqual(dados[:8], b"\x89PNG\r\n\x1a\n")
        self.assertEqual(struct.unpack(">II", dados[16:24]), (16, 16))

    def test_centro_da_folha_e_vermelho_e_canto_transparente(self):
        linhas = desenhar(32, amostras=1)
        self.assertEqual(tuple(linhas[20][16 * 4:16 * 4 + 4]), (214, 43, 33, 255))
        self.assertEqual(linhas[0][3], 0)

    def test_ico_lista_cada_imagem(self):
        a, b = png(16, desenhar(16, amostras=1)), png(32, desenhar(32, amostras=1))
        dados = ico([(16, a), (32, b)])
        self.assertEqual(struct.unpack("<HHH", dados[:6]), (0, 1, 2))
        lado, _, _, _, _, _, tamanho, inicio = struct.unpack("<BBBBHHII", dados[22:38])
        self.assertEqual((lado, tamanho), (32, len(b)))
        self.assertEqual(dados[inicio:inicio + 8], b"\x89PNG\r\n\x1a\n")
