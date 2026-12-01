# NutriFlow — guia para o Claude

App estático de receitas saudáveis e fitness, em português do Brasil, publicado no Cloudflare Pages
(https://nutriflow-c0x.pages.dev). O dono não é programador: explique em linguagem simples, sem jargão.

## Estrutura
- `site/` — **a única pasta publicada.** HTML + CSS + JS puro em módulos ES, sem build.
  - `site/dados/receitas.json` — fonte única das receitas (lista ordenada por `id`).
  - `site/fotos/<id>.jpg|.webp` — uma foto por receita; `_padrao-salgadas.webp` e `_padrao-doces.webp` são as fotos reserva.
  - `site/js/receitas.js` — lógica pura (busca, filtros, rotas, escape, seções), testada no Node.
  - `site/app.js` — DOM e eventos. Todo texto vindo de receita passa por `escaparHtml`.
- `ferramentas/` — Python só com biblioteca padrão: `validar.py`, `gerar_foto.py`, `aplicar_revisao.py`, `migrar.py` (uso único), `publicar.sh`, `estilo-fotos.md`, `gerar_icones.py` (ícones do app).
- `testes/` (Node) e `ferramentas/testes/` (unittest).
- `DESIGN.md` — identidade visual "Feira" (cores, fontes, marca, layout). Consulte antes de mexer no visual.
- `docs/specs/` e `docs/plans/` — desenho e plano aprovados. `legado/` — versão antiga do Manus, só consulta.
- `rascunhos/` — fotos geradas e arquivos de trabalho (fora do git).

## Comandos
```bash
python3 -m ferramentas.validar                              # confere receitas e fotos
python3 -m unittest discover -s ferramentas/testes -t .      # testes das ferramentas
npm test                                                     # testes do app
python3 -m ferramentas.gerar_foto gerar <id> "<descrição em inglês>" -n 3
python3 -m ferramentas.gerar_foto finalizar rascunhos/fotos/<id>-<n>.jpg <id>
python3 -m ferramentas.gerar_icones                       # refaz favicon.ico/png e ícone do iPhone
ferramentas/publicar.sh                                      # valida, testa e publica site/
```
App local: `preview_start` com a configuração `nutriflow` (serve só `site/` na porta 8080).

## Regras
- **Segredos:** `.env` (raiz) tem `CLOUDFLARE_ACCOUNT_ID` e `CLOUDFLARE_API_TOKEN`. Nunca ler, imprimir, mover ou commitar. Scripts leem as chaves via `ler_env` / `exportar-env`.
- **Receitas:** nunca inventar dados. Campo que a fonte não informa fica vazio. Preparo escrito pelo Claude leva `origemPreparo: "nutriflow"` (o app mostra um aviso). Texto sempre em linguagem própria, com `fonte` quando houver.
- **Adicionar receita:** use o comando `/nova-receita` (`.claude/skills/nova-receita/SKILL.md`).
- **Fotos:** Cloudflare Workers AI, FLUX Schnell (gratuito). Gere 3 opções, olhe cada uma e descarte as com defeito (letras, objetos deformados, ingrediente errado). Fotos novas: JPEG 1200 px, qualidade 80.
- **Publicar** só com o OK do dono. Antes, `validar` e os dois conjuntos de testes precisam passar (o `publicar.sh` já confere).
- **TDD:** mudança de comportamento começa com teste que falha.
- **Registro:** toda mudança importante (visual, estrutura, regras, comandos) deve ser gravada neste `CLAUDE.md` e, se for de visual, no `DESIGN.md`, no mesmo commit.
- **Cache:** ao mudar CSS/JS, suba o `?v=N` em `site/index.html` e no import de `site/app.js`.
- **Commits** em português, terminando com a linha de coautoria do Claude.
- **GitHub:** repositório privado `BizHub11/nutriflow` (remoto `origin`, via SSH com a chave `~/.ssh/id_ed25519` do Mac). Depois de commitar, `git push` para manter a cópia salva.
- `wrangler pages deploy` publica no Pages clássico; não usar `--force` (só foi preciso para criar o projeto).
