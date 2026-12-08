#!/usr/bin/env bash
# Confere tudo e publica a pasta site/ no Cloudflare Pages.
# Uso: ferramentas/publicar.sh           publica em produção (fitculinary.com.br)
#      ferramentas/publicar.sh previa    publica a prévia de testes (branch previa, banco fitculinary-previa)
# Lê as chaves do .env da raiz sem exibi-las.
set -euo pipefail
cd "$(dirname "$0")/.."

MODO="${1:-producao}"
case "$MODO" in
  producao|previa) ;;
  *) echo "Uso: ferramentas/publicar.sh [previa]   (sem argumento publica em produção)"; exit 1 ;;
esac
if [ "$#" -gt 1 ]; then
  echo "Uso: ferramentas/publicar.sh [previa]   (sem argumento publica em produção)"; exit 1
fi

# Os bancos precisam ter sido criados e o wrangler.toml preenchido com os ids reais.
if grep -q "00000000-0000-0000-0000-000000000000" wrangler.toml; then
  echo "O wrangler.toml ainda tem o id provisório do banco (00000000-...). Crie os bancos D1 e coloque os ids reais antes de publicar."
  exit 1
fi

PROJETO="${NUTRIFLOW_PROJETO:-nutriflow}"

# A vitrine pública precisa estar em dia com dados/receitas.json (e commitada).
python3 -m ferramentas.gerar_vitrine
if [ -n "$(git status --porcelain site/dados/vitrine.json)" ]; then
  echo "A vitrine (site/dados/vitrine.json) está desatualizada ou sem commit. Rode 'git add site/dados/vitrine.json' e faça o commit antes de publicar."
  exit 1
fi

python3 -m ferramentas.validar
SAIDA="$(mktemp)"
python3 -m unittest discover -s ferramentas/testes -t . >"$SAIDA" 2>&1 || { cat "$SAIDA"; echo "Testes das ferramentas falharam."; exit 1; }
npm test >"$SAIDA" 2>&1 || { cat "$SAIDA"; echo "Testes do app falharam."; exit 1; }
rm -f "$SAIDA"

# Lê só as duas chaves do Cloudflare, sem executar o .env como código.
CHAVES="$(python3 -m ferramentas.gerar_foto exportar-env)"
eval "$CHAVES"

if [ "$MODO" = "previa" ]; then
  npx --yes wrangler d1 migrations apply fitculinary-previa --remote --env preview
  npx --yes wrangler pages deploy site --project-name "$PROJETO" --branch previa --commit-dirty=true
else
  npx --yes wrangler d1 migrations apply fitculinary --remote
  npx --yes wrangler pages deploy site --project-name "$PROJETO" --branch main --commit-dirty=true
fi
