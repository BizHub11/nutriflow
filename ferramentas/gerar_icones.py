"""Desenha os ícones do FitCulinary (folha tomate + onda couve) em PNG e ICO, só com biblioteca padrão.
Mesmo desenho de site/favicon.svg. Uso: python3 -m ferramentas.gerar_icones"""
import struct
import zlib
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SITE = RAIZ / "site"
VISTA = (1, 3, 61)  # x, y e lado da área desenhada (viewBox do SVG)
TOMATE, COUVE, BRANCO = (214, 43, 33), (23, 128, 61), (255, 255, 255)


def bezier(p0, p1, p2, p3, passos=24):
    return [tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d
                  for a, b, c, d in zip(p0, p1, p2, p3)) for t in (i / passos for i in range(passos + 1))]


FOLHA = (bezier((8, 50), (8, 25), (27, 7), (57, 7)) + bezier((57, 7), (58, 34), (40, 52), (15, 52))
         + bezier((15, 52), (13, 52), (10, 52), (8, 50)))
NERVURA = bezier((15, 45), (25, 33), (35, 24), (48, 16))
ONDA = (bezier((4, 57), (13, 51), (21, 51), (29, 56)) + bezier((29, 56), (37, 61), (45, 61), (54, 55))
        + bezier((54, 55), (63, 49), (60, 52), (60, 52)))
# Camadas em ordem: (cor, tipo, pontos, espessura)
CAMADAS = ((TOMATE, "preenche", FOLHA, 0), (BRANCO, "traço", NERVURA, 4), (COUVE, "traço", ONDA, 6.5))


def dentro(x, y, poligono):
    dentro_ = False
    for (x1, y1), (x2, y2) in zip(poligono, poligono[1:] + poligono[:1]):
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
            dentro_ = not dentro_
    return dentro_


def perto(x, y, linha, raio):
    r2 = raio * raio
    for (x1, y1), (x2, y2) in zip(linha, linha[1:]):
        dx, dy = x2 - x1, y2 - y1
        t = max(0.0, min(1.0, ((x - x1) * dx + (y - y1) * dy) / ((dx * dx + dy * dy) or 1)))
        if (x - x1 - t * dx) ** 2 + (y - y1 - t * dy) ** 2 <= r2:
            return True
    return False


def desenhar(lado, fundo=None, margem=0.0, amostras=4):
    """Devolve linhas RGBA. fundo=None deixa transparente; margem é fração do lado."""
    x0, y0, vista = VISTA
    util = lado * (1 - 2 * margem)
    escala = vista / util
    linhas = []
    for py in range(lado):
        linha = bytearray()
        for px in range(lado):
            soma = [0.0, 0.0, 0.0, 0.0]
            for sy in range(amostras):
                for sx in range(amostras):
                    x = x0 + (px + (sx + 0.5) / amostras - lado * margem) * escala
                    y = y0 + (py + (sy + 0.5) / amostras - lado * margem) * escala
                    cor = None
                    for c, tipo, pts, esp in CAMADAS:
                        if (dentro(x, y, pts) if tipo == "preenche" else perto(x, y, pts, esp / 2)):
                            cor = c
                    if cor is None and fundo:
                        cor = fundo
                    if cor:
                        soma[0] += cor[0]; soma[1] += cor[1]; soma[2] += cor[2]; soma[3] += 1
            n = amostras * amostras
            a = soma[3] / n
            if a:
                linha += bytes((round(soma[0] / soma[3]), round(soma[1] / soma[3]), round(soma[2] / soma[3]), round(a * 255)))
            else:
                linha += b"\x00\x00\x00\x00"
        linhas.append(linha)
    return linhas


def png(lado, linhas):
    cru = b"".join(b"\x00" + bytes(l) for l in linhas)
    bloco = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    return (b"\x89PNG\r\n\x1a\n" + bloco(b"IHDR", struct.pack(">IIBBBBB", lado, lado, 8, 6, 0, 0, 0))
            + bloco(b"IDAT", zlib.compress(cru, 9)) + bloco(b"IEND", b""))


def ico(imagens):
    """imagens: lista de (lado, bytes_png). ICO moderno com PNG embutido."""
    cabeca = struct.pack("<HHH", 0, 1, len(imagens))
    deslocamento = 6 + 16 * len(imagens)
    entradas, dados = b"", b""
    for lado, conteudo in imagens:
        entradas += struct.pack("<BBBBHHII", lado % 256, lado % 256, 0, 0, 1, 32, len(conteudo), deslocamento + len(dados))
        dados += conteudo
    return cabeca + entradas + dados


def main():
    pequenos = [(n, png(n, desenhar(n))) for n in (16, 32, 48)]
    (SITE / "favicon.ico").write_bytes(ico(pequenos))
    (SITE / "favicon.png").write_bytes(dict(pequenos)[32])
    (SITE / "marca" / "icone.png").write_bytes(png(180, desenhar(180, fundo=BRANCO, margem=0.12, amostras=3)))
    print("favicon.ico (16/32/48), favicon.png (32), marca/icone.png (180)")


if __name__ == "__main__":
    main()
