"""Monta pacotes de posts do Instagram (@fitculinary.app) a partir das receitas do app.

Cada dia vira um carrossel de 3 imagens (capa, ingredientes, fechamento) e uma legenda.
Só as receitas de amostra mostram o preparo; as outras convidam a abrir o app.
O dono agenda o pacote no Meta Business Suite e depois roda `confirmar`, que marca as
receitas em dados/instagram-postados.json para não repetirem.

Uso:
  python3 -m ferramentas.posts_instagram pacote [--dias 14] [--inicio AAAA-MM-DD]
  python3 -m ferramentas.posts_instagram confirmar rascunhos/instagram/<data>
"""
import datetime
from html import escape as _e

FOTOS_RESERVA = ("fotos/_padrao-salgadas.webp", "fotos/_padrao-doces.webp")
INTERVALO_AMOSTRA = 7


def escolher(receitas, postados, dias, inicio):
    """Escolhe uma receita por dia: nunca postadas primeiro, depois as postadas há mais tempo.

    Alterna salgada e doce, evita repetir o momento do dia anterior e reserva uma amostra
    nunca postada para o dia 1 e a cada 7 dias. Devolve [{data, id, completa}].
    """
    ultima = {}
    for p in postados:
        if p.get("data", "") > ultima.get(p.get("id"), ""):
            ultima[p["id"]] = p["data"]
    restantes = [r for r in receitas if r.get("foto") not in FOTOS_RESERVA]

    def base(r):
        return (r["id"] in ultima, ultima.get(r["id"], ""), r["id"])

    def amostra_nova(r):
        return r.get("amostra") is True and r["id"] not in ultima

    saida, anterior = [], None
    for i in range(dias):
        if not restantes:
            break
        dia_de_amostra = i % INTERVALO_AMOSTRA == 0 and any(amostra_nova(r) for r in restantes)

        def nota(r):
            return (
                amostra_nova(r) != dia_de_amostra,
                r["id"] in ultima,
                anterior is not None and r.get("categoria") == anterior.get("categoria"),
                anterior is not None and r.get("momento") == anterior.get("momento"),
                base(r),
            )

        escolhida = min(restantes, key=nota)
        restantes.remove(escolhida)
        saida.append({
            "data": (inicio + datetime.timedelta(days=i)).isoformat(),
            "id": escolhida["id"],
            "completa": escolhida.get("amostra") is True,
        })
        anterior = escolhida
    return saida

LIMITE_INGREDIENTES = 12
HASHTAGS = "#receitasfit #comidadeverdade #receitasaudavel #fitculinary"


def ingredientes_para_imagem(receita, limite=LIMITE_INGREDIENTES):
    """Devolve (ingredientes que cabem na imagem, quantos ficaram de fora)."""
    todos = list(receita.get("ingredientes") or [])
    return todos[:limite], max(0, len(todos) - limite)


def tempo_texto(minutos):
    if minutos < 60:
        return f"{minutos} min"
    horas, resto = divmod(minutos, 60)
    return f"{horas} h {resto} min" if resto else f"{horas} h"


def _minuscula(texto):
    return texto[:1].lower() + texto[1:]


def legenda(receita, completa):
    """Legenda do post: nada do modo de preparo, sempre os avisos do app e da IA."""
    partes = [receita["titulo"]]
    nutrientes = [_minuscula(n) for n in (receita.get("nutrientes") or [])[:2]]
    if nutrientes:
        partes.append("Com " + " e ".join(nutrientes) + ".")
    partes.append(f"Pronta em {tempo_texto(receita['tempoTotal'])}.")
    if completa:
        partes.append("Resumo do preparo nas imagens.")
    partes.append("Receita completa no app: link na bio")
    fonte = receita.get("fonte")
    if isinstance(fonte, dict) and fonte.get("nome"):
        partes.append(f"Receita adaptada de {fonte['nome']}")
    partes.append("Foto ilustrativa feita com IA.")
    partes.append(HASHTAGS)
    return "\n\n".join(partes) + "\n"


# ---------- Páginas HTML das 3 imagens (1080 x 1350) ----------

FOLHA_SVG = (
    '<svg viewBox="-1 2 66 66" xmlns="http://www.w3.org/2000/svg">'
    '<path d="M8 50C8 25 27 7 57 7c1 27-17 45-42 45-2 0-5 0-7-2z" fill="#d62b21"/>'
    '<path d="M15 45C25 33 35 24 48 16" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'
    '<path d="M4 57c9-6 17-6 25-1s16 5 25-1 6-3 6-3" fill="none" stroke="#17803d" '
    'stroke-width="6.5" stroke-linecap="round"/></svg>'
)
MARCA = f'<div class="marca"><span class="folha">{FOLHA_SVG}</span><span class="nome">fit<b>culinary</b></span></div>'

ESTILO = """
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700..800&family=Figtree:wght@400..700&display=block" rel="stylesheet">
<style>
html,body{margin:0;width:1080px;height:1350px;overflow:hidden;background:#fff;color:#1d1512;
  font-family:Figtree,system-ui,sans-serif}
.t{font-family:"Bricolage Grotesque",Figtree,sans-serif;font-weight:800;letter-spacing:-0.03em;margin:0}
.marca{display:flex;align-items:center;gap:14px}
.marca .folha{width:64px;height:64px;display:block}
.marca .nome{font:800 46px/1 "Bricolage Grotesque",sans-serif;letter-spacing:-0.04em;color:#d62b21}
.marca .nome b{color:#17803d;font-weight:800}
.selo{display:inline-block;background:#ffb000;color:#1d1512;border-radius:999px;padding:14px 30px;
  font:700 34px/1 Figtree,sans-serif}
.capa{position:relative;width:1080px;height:1350px}
.capa img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.capa .emblema{position:absolute;top:44px;left:44px;width:116px;height:116px;border-radius:50%;
  background:#fff;display:flex;align-items:center;justify-content:center}
.capa .emblema svg{width:76px;height:76px}
.capa .faixa{position:absolute;left:0;right:0;bottom:0;background:#d62b21;color:#fff;padding:48px 64px 60px}
.capa .faixa .selo{margin-bottom:26px}
.titulo-grande{font-size:88px;line-height:.98}
.titulo-medio{font-size:72px;line-height:1}
.titulo-pequeno{font-size:58px;line-height:1.04}
.pagina{box-sizing:border-box;width:1080px;height:1350px;padding:96px 88px 80px;display:flex;flex-direction:column}
.pagina h1{font-size:86px;color:#d62b21}
.pagina .sub{font:600 36px/1.25 Figtree,sans-serif;color:#6a4a3c;margin:18px 0 44px}
.lista{list-style:none;margin:0;padding:0;font-size:35px;line-height:1.3}
.lista li{position:relative;padding-left:44px;margin-bottom:16px}
.lista li::before{content:"";position:absolute;left:4px;top:15px;width:16px;height:16px;border-radius:50%;background:#d62b21}
.mais{font:600 34px/1.3 Figtree,sans-serif;color:#6a4a3c;margin-top:6px}
.rodape{margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:24px}
.rodape .selos{display:flex;gap:16px;flex-wrap:wrap}
.fecha{background:#fff1c7}
.fecha h1{color:#1d1512;font-size:92px;line-height:1}
.fecha .passos{counter-reset:p;list-style:none;margin:40px 0 0;padding:0;font-size:38px;line-height:1.3}
.fecha .passos li{counter-increment:p;position:relative;padding-left:76px;margin-bottom:26px}
.fecha .passos li::before{content:counter(p);position:absolute;left:0;top:-4px;width:54px;height:54px;border-radius:50%;
  background:#d62b21;color:#fff;font:800 32px/54px "Bricolage Grotesque",sans-serif;text-align:center}
.fecha .convite{font:600 42px/1.25 Figtree,sans-serif;margin-top:40px}
.botao{display:inline-block;background:#17803d;color:#fff;border-radius:999px;padding:26px 54px;
  font:700 44px/1 Figtree,sans-serif;margin-top:48px}
</style>
"""


def _doc(corpo):
    return f'<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">{ESTILO}</head><body>{corpo}</body></html>'


def _classe_titulo(titulo):
    if len(titulo) <= 28:
        return "titulo-grande"
    return "titulo-medio" if len(titulo) <= 40 else "titulo-pequeno"


def paginas_html(receita, completa, pasta_site):
    """As 3 páginas do carrossel. Sem `completa`, nada do modo de preparo aparece."""
    titulo = receita["titulo"]
    tempo = tempo_texto(receita["tempoTotal"])
    foto = (pasta_site / receita["foto"]).as_uri()
    capa = _doc(
        f'<div class="capa"><img src="{_e(foto)}" alt="">'
        f'<div class="emblema">{FOLHA_SVG}</div>'
        f'<div class="faixa"><span class="selo">⏱ {_e(tempo)}</span>'
        f'<h1 class="t {_classe_titulo(titulo)}">{_e(titulo)}</h1></div></div>'
    )

    itens, resto = ingredientes_para_imagem(receita)
    lista = "".join(f"<li>{_e(i)}</li>" for i in itens)
    mais = f'<div class="mais">e mais {resto} no app</div>' if resto else ""
    selos = f'<span class="selo">⏱ {_e(tempo)}</span>'
    if receita.get("rendimento"):
        selos += f'<span class="selo">{_e(receita["rendimento"])}</span>'
    ingredientes = _doc(
        f'<div class="pagina"><h1 class="t">Ingredientes</h1><div class="sub">{_e(titulo)}</div>'
        f'<ul class="lista">{lista}</ul>{mais}'
        f'<div class="rodape"><div class="selos">{selos}</div>{MARCA}</div></div>'
    )

    if completa:
        passos = "".join(f"<li>{_e(p)}</li>" for p in receita.get("resumo") or [])
        miolo = (f'<h1 class="t">Em resumo</h1><ol class="passos">{passos}</ol>'
                 '<div class="convite">Esta é uma das receitas abertas. As outras estão no app FitCulinary.</div>')
    else:
        miolo = ('<h1 class="t">Modo de preparo completo no app FitCulinary</h1>'
                 f'<div class="convite">{_e(titulo)}: o passo a passo completo está no app.</div>')
    fechamento = _doc(
        f'<div class="pagina fecha">{miolo}<div><span class="botao">Link na bio</span></div>'
        f'<div class="rodape"><span></span>{MARCA}</div></div>'
    )
    return [capa, ingredientes, fechamento]
