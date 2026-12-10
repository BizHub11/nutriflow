"""Confere dados/receitas.json, as fotos de site/fotos/ e o cardápio (dados/cardapios.json).

Uso: python3 -m ferramentas.validar
"""
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CATEGORIAS = {"salgadas", "doces"}
MOMENTOS = {"café", "almoço/jantar", "lanche", "pré/pós-treino"}
TEXTOS_MODELO = (
    "Ingredientes da receita",
    "Preparo caseiro",
    "Variedade no prato",
    "Separe os ingredientes e deixe",
    "Adapte os ingredientes conforme sua rotina",
    "Organize e pese os ingredientes",
    "Execute o preparo usando os utensílios",
    "Finalize e sirva após o tempo informado",
    "Separe os ingredientes e organize os utensílios",
    "Ficha técnica incorporada",
    "ficha técnica anexada",
)
ORIGENS_PREPARO = {"fonte", "nutriflow"}
LISTAS_DE_TEXTO = ("ingredientes", "passos", "nutrientes", "resumo", "utensilios")
TEXTOS = ("rendimento", "calor", "antesDeComecar", "substituicoes")
LIMITE_CALOR = 160
FOTOS_PADRAO = ("fotos/_padrao-salgadas.webp", "fotos/_padrao-doces.webp")
TOTAL_AMOSTRAS = 6
ID_VALIDO = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")


def _e_numero(valor):
    return isinstance(valor, (int, float)) and not isinstance(valor, bool)


def _textos(receita):
    for campo in ("nutrientes", "resumo", "passos"):
        yield from (t for t in receita.get(campo) or [] if isinstance(t, str))
    for campo in ("rendimento", "substituicoes", "antesDeComecar", "dica"):
        if isinstance(receita.get(campo), str):
            yield receita[campo]


def validar_receita(r, pasta_site):
    nome = r.get("id") or r.get("titulo") or "(sem id)"
    erros = []

    def erro(msg):
        erros.append(f"{nome}: {msg}")

    if not isinstance(r.get("id"), str) or not ID_VALIDO.match(r["id"]):
        erro("id deve ter só letras minúsculas, números e hífens")
    if not isinstance(r.get("titulo"), str) or not r["titulo"].strip():
        erro("sem título")
    for campo in LISTAS_DE_TEXTO:
        valor = r.get(campo)
        if not isinstance(valor, list) or not all(isinstance(i, str) and i.strip() for i in valor):
            erro(f"{campo} deve ser lista de textos")
    for campo in TEXTOS:
        if not isinstance(r.get(campo, ""), str):
            erro(f"{campo} deve ser texto")
    if r.get("dica") is not None and not isinstance(r["dica"], str):
        erro("dica deve ser texto ou null")
    if _e_numero(r.get("tempoTotal")) and r["tempoTotal"] <= 0:
        erro("tempoTotal deve ser maior que zero")
    if r.get("categoria") not in CATEGORIAS:
        erro(f"categoria inválida ({r.get('categoria')!r})")
    if r.get("momento") not in MOMENTOS:
        erro(f"momento inválido ({r.get('momento')!r})")
    if not _e_numero(r.get("tempoTotal")):
        erro("tempoTotal deve ser número")
    ativo = r.get("tempoAtivo")
    if ativo is not None and not _e_numero(ativo):
        erro("tempoAtivo deve ser número ou null")
    elif _e_numero(ativo) and _e_numero(r.get("tempoTotal")) and ativo > r["tempoTotal"]:
        erro("tempoAtivo maior que tempoTotal")
    if not r.get("ingredientes"):
        erro("sem ingredientes")
    if not r.get("passos"):
        erro("sem passos")
    if isinstance(r.get("resumo"), list) and not 1 <= len(r["resumo"]) <= 3:
        erro("resumo deve ter de 1 a 3 passos")
    if not r.get("nutrientes"):
        erro("sem nutrientes")
    for texto in _textos(r):
        if any(modelo in texto for modelo in TEXTOS_MODELO):
            erro(f"texto-modelo: {texto[:60]!r}")
            break
    if isinstance(r.get("calor"), str) and len(r["calor"]) > LIMITE_CALOR:
        erro("calor longo demais (texto colado?)")
    if r.get("origemPreparo", "fonte") not in ORIGENS_PREPARO:
        erro("origemPreparo inválida")
    fonte = r.get("fonte")
    if fonte is not None:
        url = fonte.get("url") if isinstance(fonte, dict) else None
        if not isinstance(url, str) or not url.startswith(("http://", "https://")):
            erro("url da fonte inválida")
    foto = r.get("foto")
    pasta_fotos = (pasta_site / "fotos").resolve()
    if not isinstance(foto, str) or not (pasta_site / foto).is_file():
        erro(f"foto não encontrada ({foto!r})")
    elif (pasta_site / foto).resolve().parent != pasta_fotos:
        erro(f"foto deve ficar em fotos/ ({foto!r})")
    return erros


def validar_amostras(receitas):
    amostras = [r for r in receitas if r.get("amostra") is True]
    erros = []
    if len(amostras) != TOTAL_AMOSTRAS:
        erros.append(f"amostra: devem ser {TOTAL_AMOSTRAS} receitas com amostra: true (há {len(amostras)})")
    for categoria in sorted(CATEGORIAS):
        n = sum(1 for r in amostras if r.get("categoria") == categoria)
        if n != TOTAL_AMOSTRAS // 2:
            erros.append(f"amostra: devem ser {TOTAL_AMOSTRAS // 2} de {categoria} (há {n})")
    return erros


def validar(receitas, pasta_site, exigir_amostras=False):
    pasta_site = Path(pasta_site)
    erros = [f"foto padrão ausente: {p}" for p in FOTOS_PADRAO if not (pasta_site / p).is_file()]
    if exigir_amostras:
        erros.extend(validar_amostras(receitas))
    vistos = set()
    for r in receitas:
        if r.get("id") in vistos:
            erros.append(f"id repetido: {r.get('id')}")
        vistos.add(r.get("id"))
        erros.extend(validar_receita(r, pasta_site))
    return erros


DIAS = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"]
REFEICOES = ["café", "almoço", "lanche", "jantar"]
MOMENTOS_ACEITOS = {
    "café": {"café"},
    "almoço": {"almoço/jantar"},
    "lanche": {"lanche", "pré/pós-treino"},
    "jantar": {"almoço/jantar"},
}


def _texto_cheio(v):
    return isinstance(v, str) and v.strip() != ""


def validar_cardapio(cardapios, receitas):
    """Confere as semanas do Cardápio Semanal. Devolve a lista de erros (vazia = tudo certo)."""
    if not isinstance(cardapios, list):
        return ["cardápio: o arquivo deve ser uma lista de semanas"]
    momento_de = {r.get("id"): r.get("momento") for r in receitas}
    erros = []
    vistos = set()
    for i, s in enumerate(cardapios):
        if not isinstance(s, dict):
            erros.append(f"cardápio: item {i + 1} não é uma semana")
            continue
        nome = s.get("id") or f"semana {i + 1}"

        def erro(msg):
            erros.append(f"cardápio {nome}: {msg}")

        if not _texto_cheio(s.get("id")) or not ID_VALIDO.match(s.get("id", "")):
            erro("id inválido")
        elif s["id"] in vistos:
            erro("id repetido")
        vistos.add(s.get("id"))
        for campo in ("titulo", "resumo"):
            if not _texto_cheio(s.get(campo)):
                erro(f"{campo} vazio")
        preparo = s.get("preparo")
        if not isinstance(preparo, list) or not preparo or not all(_texto_cheio(p) for p in preparo):
            erro("preparo vazio ou com passo vazio")
        fontes = s.get("fontes", [])
        if not isinstance(fontes, list):
            erro("fontes deve ser uma lista")
            fontes = []
        for f in fontes:
            if not isinstance(f, dict) or not _texto_cheio(f.get("nome")) \
                    or not str(f.get("url", "")).startswith("https://"):
                erro("fonte sem nome ou sem link https://")
        dias = s.get("dias")
        if not isinstance(dias, list) or [d.get("dia") if isinstance(d, dict) else None for d in dias] != DIAS:
            erro("dias devem ser " + ", ".join(DIAS) + ", nessa ordem")
            dias = [d for d in dias if isinstance(d, dict)] if isinstance(dias, list) else []
        for d in dias:
            dia = d.get("dia")
            refeicoes = d.get("refeicoes")
            if not isinstance(refeicoes, list) or \
                    [r.get("momento") if isinstance(r, dict) else None for r in refeicoes] != REFEICOES:
                erro(f"{dia}: refeições devem ser " + ", ".join(REFEICOES) + ", nessa ordem")
                refeicoes = [r for r in refeicoes if isinstance(r, dict)] if isinstance(refeicoes, list) else []
            for r in refeicoes:
                momento, receita = r.get("momento"), r.get("receita")
                if receita not in momento_de:
                    erro(f"{dia}, {momento}: receita não existe: {receita}")
                elif momento in MOMENTOS_ACEITOS and momento_de[receita] not in MOMENTOS_ACEITOS[momento]:
                    erro(f"{dia}, {momento}: a receita {receita} é de {momento_de[receita]}")
                if "nota" in r and not isinstance(r["nota"], str):
                    erro(f"{dia}, {momento}: nota deve ser texto")
        compras = s.get("compras")
        if not isinstance(compras, list) or not compras:
            erro("compras vazio")
            compras = []
        for c in compras:
            if not isinstance(c, dict) or not _texto_cheio(c.get("secao")):
                erro("compras: seção sem nome")
                continue
            itens = c.get("itens")
            if not isinstance(itens, list) or not itens or not all(_texto_cheio(t) for t in itens):
                erro(f"compras: a seção {c['secao']} está vazia ou tem item vazio")
    return erros


def main():
    pasta_site = RAIZ / "site"
    receitas = json.loads((RAIZ / "dados" / "receitas.json").read_text(encoding="utf-8"))
    cardapios = json.loads((RAIZ / "dados" / "cardapios.json").read_text(encoding="utf-8"))
    erros = validar(receitas, pasta_site, exigir_amostras=True) + validar_cardapio(cardapios, receitas)
    for e in erros:
        print(e)
    print(f"{len(receitas)} receitas, {len(cardapios)} semanas no cardápio, {len(erros)} erros")
    sys.exit(1 if erros else 0)


if __name__ == "__main__":
    main()
