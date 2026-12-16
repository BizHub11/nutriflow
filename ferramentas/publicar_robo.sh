#!/usr/bin/env bash
# Publica o robô do Instagram (Worker separado, pasta robo/). Só com o OK do dono.
# Uso: ferramentas/publicar_robo.sh                  testa e publica o robô
#      ferramentas/publicar_robo.sh segredo-resend   envia a RESEND_API_KEY do .env para o robô (sem exibir)
# Lê as chaves do .env da raiz sem exibi-las.
set -euo pipefail
cd "$(dirname "$0")/.."

MODO="${1:-publicar}"
case "$MODO" in
  publicar|segredo-resend) ;;
  *) echo "Uso: ferramentas/publicar_robo.sh [segredo-resend]"; exit 1 ;;
esac

if grep -q 'id = "00000000000000000000000000000000"' robo/wrangler.toml; then
  echo "O robo/wrangler.toml ainda tem o id provisório do KV. Crie com 'wrangler kv namespace create ROBO' e troque o id."
  exit 1
fi

CHAVES="$(python3 -m ferramentas.gerar_foto exportar-env)"
eval "$CHAVES"

if [ "$MODO" = "segredo-resend" ]; then
  python3 -c 'import sys; from ferramentas.gerar_foto import ler_env; v = ler_env().get("RESEND_API_KEY", ""); sys.exit("Falta RESEND_API_KEY no .env.") if not v else sys.stdout.write(v)' \
    | npx --yes wrangler secret put RESEND_API_KEY --config robo/wrangler.toml
  exit 0
fi

if grep -q "PREENCHER" robo/wrangler.toml; then
  echo "Preencha ENDERECO no robo/wrangler.toml com o endereço workers.dev do robô antes de publicar."
  exit 1
fi

SAIDA="$(mktemp)"
python3 -m unittest discover -s ferramentas/testes -t . >"$SAIDA" 2>&1 || { cat "$SAIDA"; echo "Testes das ferramentas falharam."; exit 1; }
npm test >"$SAIDA" 2>&1 || { cat "$SAIDA"; echo "Testes do app falharam."; exit 1; }
rm -f "$SAIDA"

npx --yes wrangler deploy --config robo/wrangler.toml
