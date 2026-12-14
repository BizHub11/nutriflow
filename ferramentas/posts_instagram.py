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
