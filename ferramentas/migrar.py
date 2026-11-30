"""Migração única do catálogo antigo (pasta legado/) para site/dados/receitas.json.

Uso: python3 -m ferramentas.migrar
"""
import json
import re
import shutil
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
LEGADO = RAIZ / "legado"
SITE = RAIZ / "site"
PADRAO = {"salgadas": "fotos/_padrao-salgadas.webp", "doces": "fotos/_padrao-doces.webp"}


def slug(titulo):
    sem_acento = unicodedata.normalize("NFKD", titulo).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", sem_acento.lower()).strip("-")


def gerar_ids(titulos):
    usados, ids = {}, []
    for titulo in titulos:
        base = slug(titulo)
        usados[base] = usados.get(base, 0) + 1
        ids.append(base if usados[base] == 1 else f"{base}-{usados[base]}")
    return ids


def converter(antiga, detalhes):
    a = {**antiga, **(detalhes or {})}
    fonte = None
    if a.get("source") and a.get("source_url"):
        fonte = {"nome": a["source"], "url": a["source_url"]}
    return {
        "id": None,
        "titulo": a["title"],
        "categoria": a["category"],
        "momento": a["moment"],
        "tempoTotal": a["time"],
        "tempoAtivo": a.get("activeTime"),
        "rendimento": a.get("yield") or "",
        "nutrientes": a.get("nutrients") or [],
        "ingredientes": a.get("ingredients") or [],
        "utensilios": a.get("utensils") or [],
        "antesDeComecar": a.get("prep") or "",
        "calor": a.get("oven") or "",
        "passos": a.get("detailedSteps") or a.get("steps") or [],
        "resumo": a.get("steps") or [],
        "substituicoes": a.get("substitutions") or "",
        "dica": a.get("note") or None,
        "fonte": fonte,
        "foto": a.get("image") or "",
        "descricaoFoto": "",
        "adicionadaEm": None,
    }


def _copiar_foto(imagem_antiga, id_, categoria):
    caminho = re.sub(r"^\.?/", "", imagem_antiga or "")
    origem = LEGADO / caminho
    if not caminho.startswith("recipes/") or not origem.is_file():
        print(f"  sem foto própria: {id_} (usa a padrão)")
        return PADRAO[categoria]
    destino = SITE / "fotos" / f"{id_}{origem.suffix}"
    shutil.copyfile(origem, destino)
    return f"fotos/{destino.name}"


def migrar(raiz=RAIZ):
    base = json.loads((LEGADO / "receitas-base.json").read_text(encoding="utf-8"))
    detalhes = json.loads((LEGADO / "recipe-details.json").read_text(encoding="utf-8"))
    extras = json.loads((LEGADO / "extended-recipes.json").read_text(encoding="utf-8"))
    titulos_base = {r["title"] for r in base}
    antigas = base + [r for r in extras if r["title"] not in titulos_base]
    novas = [converter(r, detalhes.get(r["title"])) for r in antigas]
    (SITE / "fotos").mkdir(parents=True, exist_ok=True)
    shutil.copyfile(LEGADO / "recipes" / "fallback-salgada.webp", SITE / PADRAO["salgadas"])
    shutil.copyfile(LEGADO / "recipes" / "fallback-doce.webp", SITE / PADRAO["doces"])
    for receita, id_ in zip(novas, gerar_ids([r["titulo"] for r in novas])):
        receita["id"] = id_
        receita["foto"] = _copiar_foto(receita["foto"], id_, receita["categoria"])
    novas.sort(key=lambda r: slug(r["titulo"]))
    (SITE / "dados").mkdir(exist_ok=True)
    (SITE / "dados" / "receitas.json").write_text(
        json.dumps(novas, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(novas)} receitas migradas")
    return novas


if __name__ == "__main__":
    migrar()
