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
