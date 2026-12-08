# FitCulinary (ex-NutriFlow)

Receitas saudáveis e fitness, rápidas e fáceis, sempre à mão. App estático (HTML, CSS e JavaScript puro),
publicado no Cloudflare Pages: https://fitculinary.com.br

## Pastas
- `site/` — o app publicado. As receitas ficam em `site/dados/receitas.json` e as fotos em `site/fotos/`.
- `ferramentas/` — scripts em Python (só biblioteca padrão): validar receitas, gerar fotos, publicar.
- `docs/` — desenho e plano do projeto.
- `legado/` — a versão antiga (Manus), guardada só para consulta.
- `.env` — chaves do Cloudflare. Fica só no seu computador; nunca vai para o git nem para o ar.

## Rodar no computador
```bash
python3 -m http.server 8080 -d site
```
Abra http://localhost:8080.

## Adicionar uma receita
Numa conversa com o Claude dentro desta pasta, digite `/nova-receita` e cole o link (YouTube ou blog).
O Claude extrai a receita, gera 3 opções de foto, mostra para você aprovar e publica.

## Conferir e publicar
```bash
python3 -m ferramentas.validar
npm test
ferramentas/publicar.sh
```
O `.env` precisa ter `CLOUDFLARE_ACCOUNT_ID` e `CLOUDFLARE_API_TOKEN` (com permissões *Workers AI: Read* e
*Cloudflare Pages: Edit*).
