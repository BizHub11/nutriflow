#!/usr/bin/env bash
# Confere tudo e publica a pasta site/ no Cloudflare Pages.
# Uso: ferramentas/publicar.sh   (lê as chaves do .env da raiz sem exibi-las)
set -euo pipefail
cd "$(dirname "$0")/.."

PROJETO="${NUTRIFLOW_PROJETO:-nutriflow}"

python3 -m ferramentas.validar
python3 -m unittest discover -s ferramentas/testes -t . >/dev/null 2>&1 || { echo "Testes das ferramentas falharam."; exit 1; }
npm test >/dev/null 2>&1 || { echo "Testes do app falharam."; exit 1; }

set -a
# shellcheck disable=SC1091
. ./.env
set +a

npx --yes wrangler pages deploy site --project-name "$PROJETO" --branch main --commit-dirty=true
