#!/usr/bin/env bash
# Confere tudo e publica a pasta site/ no Cloudflare Pages.
# Uso: ferramentas/publicar.sh   (lê as chaves do .env da raiz sem exibi-las)
set -euo pipefail
cd "$(dirname "$0")/.."

PROJETO="${NUTRIFLOW_PROJETO:-nutriflow}"

python3 -m ferramentas.validar
SAIDA="$(mktemp)"
python3 -m unittest discover -s ferramentas/testes -t . >"$SAIDA" 2>&1 || { cat "$SAIDA"; echo "Testes das ferramentas falharam."; exit 1; }
npm test >"$SAIDA" 2>&1 || { cat "$SAIDA"; echo "Testes do app falharam."; exit 1; }
rm -f "$SAIDA"

# Lê só as duas chaves do Cloudflare, sem executar o .env como código.
CHAVES="$(python3 -m ferramentas.gerar_foto exportar-env)"
eval "$CHAVES"

npx --yes wrangler pages deploy site --project-name "$PROJETO" --branch main --commit-dirty=true
