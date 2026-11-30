"""Aplica uma revisão editorial (nutrientes e resumo) ao receitas.json.

Uso: python3 -m ferramentas.aplicar_revisao rascunhos/revisao-<lote>.json
O arquivo de revisão é {"<id>": {"nutrientes": [...], "resumo": [...], ...}, ...}.
Só os campos de CAMPOS são trocados; ingredientes, título, tempos e fotos nunca mudam aqui.
"""
import json
import sys
from pathlib import Path

ARQUIVO = Path(__file__).resolve().parent.parent / "site" / "dados" / "receitas.json"
CAMPOS = ("nutrientes", "resumo", "passos", "antesDeComecar", "substituicoes", "calor", "dica", "origemPreparo")


def aplicar(receitas, revisao):
    por_id = {r["id"]: r for r in receitas}
    for id_, novo in revisao.items():
        receita = por_id[id_]  # KeyError se o id não existir
        for campo in CAMPOS:
            if campo in novo:
                receita[campo] = novo[campo]
    return receitas


def main():
    revisao = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    receitas = json.loads(ARQUIVO.read_text(encoding="utf-8"))
    aplicar(receitas, revisao)
    ARQUIVO.write_text(json.dumps(receitas, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(revisao)} receitas revisadas")


if __name__ == "__main__":
    main()
