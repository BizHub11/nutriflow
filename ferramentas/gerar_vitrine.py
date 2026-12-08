"""Gera site/dados/vitrine.json a partir de dados/receitas.json.

A vitrine é a única lista pública: cada receita traz só os campos do cartão;
as 6 receitas marcadas com `amostra: true` levam o texto completo.

Uso: python3 -m ferramentas.gerar_vitrine
"""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ORIGEM = RAIZ / "dados" / "receitas.json"
DESTINO = RAIZ / "site" / "dados" / "vitrine.json"
CAMPOS_CARTAO = ("id", "titulo", "categoria", "momento", "tempoTotal", "tempoAtivo",
                 "nutrientes", "resumo", "foto")


def montar(receitas):
    vitrine = []
    for r in receitas:
        if r.get("amostra") is True:
            vitrine.append({**r, "amostra": True})
        else:
            vitrine.append({**{c: r.get(c) for c in CAMPOS_CARTAO}, "amostra": False})
    return vitrine


def main():
    receitas = json.loads(ORIGEM.read_text(encoding="utf-8"))
    DESTINO.write_text(json.dumps(montar(receitas), ensure_ascii=False, indent=2) + "\n",
                       encoding="utf-8")
    amostras = sum(1 for r in receitas if r.get("amostra") is True)
    print(f"vitrine: {len(receitas)} receitas, {amostras} amostras")


if __name__ == "__main__":
    main()
