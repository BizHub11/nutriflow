# Robô do Instagram — plano de construção

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Um Worker do Cloudflare publica sozinho, todo dia às 12:00 (Brasília), o post do dia do pacote aprovado no @fitculinary.app.

**Architecture:** Worker separado em `robo/` (cron + rota pública só para as imagens), com tudo guardado num KV `ROBO`. A lógica é dividida em funções puras (fila, datas, avisos), um cliente da API do Instagram e o ponto de entrada. No Mac, `ferramentas/robo.py` envia pacotes e lê a fila pelo `wrangler kv`, chamado por subcomandos novos de `posts_instagram`.

**Tech Stack:** Cloudflare Workers (módulos ES, Web APIs), Workers KV, API do Instagram com login do Instagram (`graph.instagram.com`), Resend; Node `node --test`; Python 3 só biblioteca padrão + unittest.

**Spec:** `docs/specs/2026-12-16-robo-instagram-design.md`

## Global Constraints
- Horários: cron `0 15 * * *` (12:00 Brasília) e `30 15 * * *` (12:30). Fuso de Brasília = UTC−3, sem horário de verão.
- KV binding `ROBO`; chaves `fila`, `img/<data>-<n>.jpg`, `chave`, `pausado`, `avisos`.
- Estados do post: `esperando`, `publicado`, `falhou`. Campos: `{data, id, titulo, legenda, imagens, estado, tentativas, container, midia, erro}`.
- Carrossel com `is_ai_generated=true` só no contêiner do carrossel.
- Imagens no KV com validade = fim do dia do post + 30 dias.
- E-mail de `FitCulinary Robô <robo@fitculinary.com.br>` para `contato@fitculinary.com.br`; no máximo um e-mail de cada tipo por dia (registro em `avisos`).
- Renovar a chave quando `renovadaEm` tiver mais de 7 dias.
- Nunca imprimir, registrar em log ou devolver em erro o token do Instagram, a `RESEND_API_KEY` ou o `.env`.
- Textos para o dono em português simples, sem jargão.
- Python só biblioteca padrão; JS sem dependências novas.
- Commits em português terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus
1. Nova tentativa às 12:30 depois de um `media_publish` que respondeu com erro mas publicou: não pode sair post duplicado (teste na Tarefa 3).
2. Robô fora do ar num dia: o post daquele dia fica `falhou` e não sai atrasado no dia seguinte (teste na Tarefa 1).
3. Pausado: nada publicado e nenhum e-mail de falha (teste na Tarefa 3).
4. Falha ao renovar a chave não impede o post do dia (teste na Tarefa 3).
5. `enviar` do mesmo pacote duas vezes, ou de um pacote com dias já passados: sem duplicar na fila, dias passados pulados com aviso (teste na Tarefa 4).

---

### Task 1: Fila, datas e avisos (funções puras)

**Files:**
- Create: `robo/fila.js`
- Test: `testes/robo-fila.test.js`

**Interfaces:**
- Produces:
  - `hojeBrasilia(agora: Date) -> "AAAA-MM-DD"`
  - `postDeHoje(fila: Post[], hoje: string) -> Post | null` (só `estado === "esperando"` com `data === hoje`)
  - `marcarPerdidos(fila, hoje) -> {fila, perdidos: Post[]}` (`esperando` com data < hoje vira `falhou`, `erro: "o robô não rodou nesse dia"`)
  - `diasRestantes(fila, hoje) -> number` (posts `esperando` com data > hoje)
  - `precisaAvisar(avisos: {[tipo]: "AAAA-MM-DD"}, tipo: string, hoje) -> boolean` e `registrarAviso(avisos, tipo, hoje) -> avisos`
  - `precisaRenovar(chave: {renovadaEm}, agora: Date) -> boolean` (> 7 dias)

- [ ] **Step 1: testes que falham**, com estes casos:
  - `hojeBrasilia(new Date("2026-12-17T02:30:00Z")) === "2026-12-16"`; `hojeBrasilia(new Date("2026-12-16T15:00:00Z")) === "2026-12-16"`.
  - `postDeHoje` ignora `publicado`/`falhou` do mesmo dia e devolve `null` para fila vazia.
  - `marcarPerdidos` com um `esperando` de ontem e um de hoje: só o de ontem vira `falhou`; não altera o objeto recebido.
  - `diasRestantes` conta só os futuros esperando.
  - `precisaAvisar({falha: "2026-12-16"}, "falha", "2026-12-16") === false`; no dia seguinte `true`.
  - `precisaRenovar({renovadaEm: "2026-12-09T15:00:00Z"}, new Date("2026-12-16T15:00:01Z")) === true`; com 6 dias `false`; sem `renovadaEm` `true`.
- [ ] **Step 2:** `npm test` → FAIL (módulo não existe).
- [ ] **Step 3:** implementar `robo/fila.js`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** commit "Robô do Instagram: fila e datas".

### Task 2: Cliente do Instagram e e-mail

**Files:**
- Create: `robo/instagram.js`, `robo/email.js`
- Test: `testes/robo-instagram.test.js`

**Interfaces:**
- Produces:
  - `API = "https://graph.instagram.com/v24.0"` (conferir a versão atual na documentação ao construir; ruling se mudar)
  - `criarCarrossel({token, usuario, urls: string[], legenda, fetch}) -> containerId` — POST `/{usuario}/media` para cada url com `image_url` e `is_carousel_item=true`; depois POST com `media_type=CAROUSEL`, `children` (ids separados por vírgula), `caption`, `is_ai_generated=true`.
  - `estadoContainer({token, container, fetch}) -> "FINISHED"|"IN_PROGRESS"|"ERROR"|"PUBLISHED"|"EXPIRED"` — GET `/{container}?fields=status_code`.
  - `publicar({token, usuario, container, fetch}) -> midiaId` — POST `/{usuario}/media_publish` com `creation_id`.
  - `renovar({token, fetch}) -> {token, expiraEm}` — GET `https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=…`.
  - `ErroInstagram(mensagem, status)` — a mensagem vem do `error.message` da resposta; **nunca contém o token nem a url com o token**.
  - `enviarAviso({assunto, texto, apiKey, fetch}) -> boolean` em `robo/email.js` (mesmo padrão de `servidor/email.js`, texto puro).
- Token vai no parâmetro `access_token` do corpo (POST) ou da url (GET), como a API pede.

- [ ] **Step 1: testes que falham** com `fetch` falso que grava as chamadas:
  - `criarCarrossel` com 3 urls faz 4 POSTs; o último tem `media_type=CAROUSEL`, `children` com os 3 ids na ordem, `is_ai_generated=true`, e os 3 primeiros não têm `is_ai_generated`.
  - resposta `{error:{message:"Invalid image"}}` status 400 → lança `ErroInstagram` com "Invalid image" e a mensagem não contém o token de teste `TOKEN-SECRETO`.
  - `renovar` devolve o token novo e `expiraEm` a partir de `expires_in`.
  - `enviarAviso` manda `from`, `to` e `subject` certos; devolve `false` sem lançar quando o fetch falha.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** commit "Robô do Instagram: cliente da API e e-mail".

### Task 3: O robô (ponto de entrada) e a configuração

**Files:**
- Create: `robo/index.js`, `robo/wrangler.toml`
- Test: `testes/robo.test.js` (KV falso em memória com `get(chave, "json"|"arrayBuffer")`, `put`, e `fetch` falso)

**Interfaces:**
- Consumes: Tarefas 1 e 2.
- Produces:
  - `export default { fetch(request, env), scheduled(evento, env, ctx) }`
  - `rodar({env, agora: Date, fetch, esperar: ms=>Promise}) -> resumo: string` (o `scheduled` chama com `fetch` global e `setTimeout`; os testes chamam direto).
  - `wrangler.toml`: `name = "fitculinary-robo-instagram"`, `main = "index.js"`, `compatibility_date = "2026-12-08"`, `[triggers] crons = ["0 15 * * *", "30 15 * * *"]`, KV `ROBO` (id provisório `00000000000000000000000000000000` até criar), `[vars] ENDERECO = "https://fitculinary-robo-instagram.<conta>.workers.dev"` preenchido no deploy.
- Ordem de `rodar`: se `pausado` → devolve "pausado" sem nada mais. Senão: marca perdidos (avisa uma vez); renova a chave se precisar (falha vira aviso `chave`, segue); pega o post de hoje; se tem `container`, consulta o estado — `PUBLISHED` → marca `publicado`; senão cria o carrossel e grava `container` na fila **antes** de publicar; espera `FINISHED` (até 5 consultas com `esperar(3000)`); publica; grava `midia` e `publicado`. Erro → `tentativas+1`, `erro` (mensagem simples); se for a 2ª tentativa, `falhou` e e-mail `falha`. Por fim, se `diasRestantes <= 3`, e-mail `fila` (uma vez por dia).
- `fetch`: `GET /img/<nome>.jpg` → bytes do KV `img/<nome>.jpg` com `content-type: image/jpeg`; qualquer outra coisa → 404.

- [ ] **Step 1: testes que falham**:
  - pausado → nenhuma chamada ao Instagram e nenhum e-mail.
  - post de hoje sem container → publica e fica `publicado` com `midia`; urls passadas são `${ENDERECO}/img/<data>-1.jpg` etc.
  - **duplicado:** `media_publish` responde 500 na 1ª rodada; na 2ª o estado do container é `PUBLISHED` → nenhum novo `media` nem `media_publish`; fica `publicado`.
  - 2 falhas seguidas → `falhou` e um e-mail com o motivo; uma 3ª rodada no mesmo dia não manda outro e-mail.
  - **renovação falha** (fetch de refresh 400) → o post sai mesmo assim e vai um e-mail sobre a chave.
  - post de ontem `esperando` → vira `falhou`, não é publicado.
  - fila com 2 dias à frente → um e-mail "hora do próximo pacote".
  - `fetch` em `/img/x.jpg` existente → 200 image/jpeg; em `/fila` → 404.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** implementar `robo/index.js` e `robo/wrangler.toml`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** commit "Robô do Instagram: o robô e o horário".

### Task 4: Comandos no Mac (enviar, situação, pausar, retomar, chave)

**Files:**
- Create: `ferramentas/robo.py`
- Modify: `ferramentas/posts_instagram.py` (subcomandos novos chamam `ferramentas.robo`)
- Test: `ferramentas/testes/test_robo.py`

**Interfaces:**
- Consumes: formato do pacote (`agenda.txt`, `NN-<id>/1..3.jpg`, `legenda.txt`) e `confirmar` de `posts_instagram`.
- Produces:
  - `class Wrangler` com `ler(chave) -> str|None`, `gravar(chave, texto=None, arquivo=None, expira_em: int|None=None)`; executa `npx --yes wrangler kv key get|put --binding ROBO --remote --config robo/wrangler.toml` com o ambiente de `exportar-env`. Os testes usam um `WranglerFalso` com dicionário.
  - `montar_fila(pasta, fila_atual: list, hoje: date) -> (fila_nova, enviados: list[dict], pulados: list[str])` — dias com data ≤ hoje pulados; datas já na fila puladas (sem duplicar).
  - `enviar(pasta, wrangler, hoje, arquivo_postados) -> str` (resumo): grava as imagens (`img/<data>-<n>.jpg`, validade fim do dia + 30 dias em epoch), depois a `fila`, depois chama `confirmar` só para os dias enviados.
  - `situacao(wrangler, hoje) -> str`: uma linha por post (`16/12 publicado  Omelete…`, `17/12 falhou  motivo`), dias restantes e se está pausado.
  - `pausar(wrangler)`, `retomar(wrangler)`.
  - `guardar_chave(token, wrangler, fetch_json)`: consulta `GET https://graph.instagram.com/v24.0/me?fields=user_id,username` com o token; grava `chave = {token, usuario, renovadaEm: agora}` por arquivo temporário com permissão 600, apagado no fim; devolve só `@username`. O subcomando `chave` lê o token com `getpass`.
  - Subcomandos: `posts_instagram enviar <pasta>`, `situacao`, `pausar`, `retomar`, `chave`.

- [ ] **Step 1: testes que falham**:
  - `montar_fila` com pacote de 3 dias e `hoje` = dia 1 → envia dias 2 e 3, pula o dia 1 com aviso.
  - enviar o mesmo pacote duas vezes → a fila não duplica; `instagram-postados.json` não duplica.
  - `enviar` grava as imagens antes da fila (ordem das chamadas do `WranglerFalso`) e a legenda vem do `legenda.txt`.
  - `situacao` mostra "pausado" quando há `pausado`.
  - `guardar_chave` nunca devolve nem imprime o token; o arquivo temporário não existe depois.
- [ ] **Step 2:** `python3 -m unittest discover -s ferramentas/testes -t .` → FAIL.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** a mesma linha → PASS (todas).
- [ ] **Step 5:** commit "Robô do Instagram: comandos no Mac".

### Task 5: Publicação do robô e registro

**Files:**
- Create: `ferramentas/publicar_robo.sh`
- Modify: `CLAUDE.md` (comandos e Situação atual), `docs/specs/2026-12-14-posts-instagram-design.md` (nota apontando para o robô)

- [ ] **Step 1:** `publicar_robo.sh`: roda `npm test` e os testes do Python; recusa se `robo/wrangler.toml` tiver o id provisório do KV; carrega as chaves com `exportar-env`; `npx --yes wrangler deploy --config robo/wrangler.toml`. Opção `segredo-resend` envia `RESEND_API_KEY` do `.env` para o Worker por `wrangler secret put` via entrada padrão, sem exibir.
- [ ] **Step 2:** `bash -n ferramentas/publicar_robo.sh` → sem erro.
- [ ] **Step 3:** CLAUDE.md: comandos novos e parágrafo do robô ("construído, falta: criar o KV, publicar com OK do dono, passos do dono na Meta").
- [ ] **Step 4:** suites completas: `npm test`, `python3 -m unittest discover -s ferramentas/testes -t .`, `python3 -m ferramentas.validar` → tudo verde.
- [ ] **Step 5:** commit "Robô do Instagram: publicação e registro".

## Depois do plano (com o dono, fora das tarefas)
Criar o KV (`wrangler kv namespace create ROBO`) e pôr o id no `robo/wrangler.toml`; publicar o robô (com OK); o dono cria o app na Meta e roda `posts_instagram chave`; `posts_instagram enviar` do próximo pacote; conferir o primeiro post no ar (selo de IA, carrossel, se apareceu no Facebook).
