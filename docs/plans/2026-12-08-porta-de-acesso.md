# Porta de acesso pago (FitCulinary): plano de construção

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para executar este plano tarefa por tarefa. Os passos usam checkbox (`- [ ]`).

**Objetivo:** vender 1 ano de acesso ao FitCulinary pela Kiwify. A liberação é automática e a entrada é por e-mail mais um código de 6 dígitos. Quem não comprou vê a vitrine com amostra.

**Arquitetura:** o site estático continua em `site/`. O servidor são Pages Functions (`functions/api/*.js`), que só ligam requisições e respostas. A lógica fica em módulos puros em `servidor/`, testados no Node. O banco é o D1, testado com um "D1 falso" sobre `node:sqlite`. O texto completo das receitas sai de `site/` e vai para `dados/receitas.json`, embutido nas Functions no momento da publicação. A vitrine pública (`site/dados/vitrine.json`) é gerada por uma ferramenta Python.

**Tecnologia:** JS puro (módulos ES), Node 26 (`node --test`, `node:sqlite`), Python só com biblioteca padrão, Cloudflare Pages Functions + D1, wrangler 4, Resend (envio de e-mail pela API HTTP) e Kiwify (aviso de compra, ou webhook).

**Desenho:** `docs/specs/2026-12-08-porta-de-acesso-design.md` (aprovado em 08/12/2026).

## Regras gerais
- O `CLAUDE.md` vale inteiro, em especial: nunca ler, imprimir ou commitar o `.env`; TDD; `?v=N` ao mudar CSS/JS; registrar no CLAUDE.md e no DESIGN.md no mesmo commit; `git push` depois de cada commit; publicar só com o OK do dono.
- Segredos só como secrets do Cloudflare (`wrangler pages secret put`, digitados pelo dono no Terminal) e, localmente, em `.dev.vars`, que entra no `.gitignore`. Nomes: `KIWIFY_TOKEN`, `RESEND_API_KEY`, `SEGREDO_APP`.
- Variável comum (não secreta) `VENDA_LIGADA`: `"sim"` liga a porta. Qualquer outro valor deixa o app aberto como hoje. Em produção fica desligada até o dono mandar ligar.
- Prazos: acesso de **365 dias**; código vale **10 minutos** com **5 tentativas**; sessão de **30 dias**; aviso de vencimento a partir de **15 dias** antes; reenvio do código depois de **60 segundos**. Limites de envio: **1 por minuto e 5 por hora por e-mail**, **20 por hora por IP**.
- Produtos internos: `app` e `cardapio`. A tabela que liga o id da Kiwify ao produto interno fica em `servidor/produtos.js`. O dono passa os ids quando criar os produtos.
- Texto ao público: sempre "FitCulinary", linguagem simples e sem promessa de saúde ou dieta. A resposta de `/api/entrar` é sempre: "Se esse e-mail tiver acesso, o código chega em instantes."
- Seguir a skill `seguranca-construcao` ao escrever Functions, banco e formulários.

## Pontos de atenção na revisão
1. **E-mail com maiúsculas ou espaços** (`" Maria@Gmail.com "` na Kiwify e `maria@gmail.com` no login): tem que ser a mesma pessoa. Teste na Tarefa 2 (`normalizarEmail`) e na Tarefa 4.
2. **Avisos repetidos ou fora de ordem** (reembolso chegando antes da aprovação, ou a mesma aprovação duas vezes): nunca reativar um pedido cancelado nem duplicar acesso. Teste na Tarefa 4.
3. **Reembolso só do order bump**: o acesso `app` continua. Teste na Tarefa 4.
4. **Acesso que vence com a sessão aberta**: `/api/receitas` passa a responder 403 no dia seguinte ao vencimento, mesmo com o cookie válido. Teste na Tarefa 5.
5. **Venda desligada ou API fora do ar**: com `VENDA_LIGADA` diferente de "sim", qualquer pessoa recebe as receitas completas. Se `/api/eu` falhar, o app tenta `/api/receitas` e, se essa também falhar, mostra a vitrine em vez de uma tela vazia. Testes nas Tarefas 5 e 6.
6. **Vitrine vazando texto**: `vitrine.json` nunca contém `ingredientes` ou `passos` de receita sem `amostra: true`. Teste na Tarefa 1.

---

### Tarefa 1: Receitas fora do site e vitrine gerada

**Arquivos:**
- Mover: `site/dados/receitas.json` → `dados/receitas.json` (com `git mv`)
- Modificar: `ferramentas/validar.py`, `ferramentas/aplicar_revisao.py`, `ferramentas/migrar.py` (só o caminho de saída), `ferramentas/publicar.sh`, `.claude/skills/nova-receita/SKILL.md`, `CLAUDE.md`
- Criar: `ferramentas/gerar_vitrine.py`, `ferramentas/testes/test_gerar_vitrine.py`, `site/dados/vitrine.json` (gerado e commitado)

**Interfaces:**
- Produz: `dados/receitas.json` (fonte única, com o campo novo `amostra: true` em exatamente 6 receitas); `site/dados/vitrine.json`, uma lista na mesma ordem, em que cada item tem `id, titulo, categoria, momento, tempoTotal, tempoAtivo, nutrientes, resumo, foto, amostra` e, **só se `amostra`**, todos os demais campos da receita.
- Produz: `gerar_vitrine.montar(receitas: list) -> list` e `gerar_vitrine.main()`, que escreve o arquivo.

- [ ] **Passo 1: testes que falham** em `ferramentas/testes/test_gerar_vitrine.py`:
  - `test_amostra_leva_tudo`: a receita com `amostra: True` sai com `ingredientes` e `passos` iguais aos da original.
  - `test_trancada_so_leva_campos_de_cartao`: a receita sem `amostra` sai com as chaves exatamente iguais a `{"id","titulo","categoria","momento","tempoTotal","tempoAtivo","nutrientes","resumo","foto","amostra"}` e `amostra is False`.
  - `test_ordem_preservada`.
  - Em `test_validar.py`: `test_exige_seis_amostras` (5 amostras dá erro com "amostra"; 6 passa) e `test_amostra_tres_de_cada_categoria` (3 salgadas e 3 doces).
- [ ] **Passo 2:** `python3 -m unittest discover -s ferramentas/testes -t .` → os testes novos FALHAM.
- [ ] **Passo 3:** implementar `gerar_vitrine.py` (lê `dados/receitas.json` e escreve `site/dados/vitrine.json` com `ensure_ascii=False` e indentação 2). No `validar.py`, ler de `RAIZ / "dados" / "receitas.json"` com fotos ainda em `site/` e acrescentar a regra das 6 amostras (3 por categoria). Atualizar os caminhos nas outras ferramentas e na skill.
- [ ] **Passo 4:** escolher as 6 amostras: 3 salgadas e 3 doces, de momentos diferentes, dando preferência a `origemPreparo: "fonte"` e a fotos bonitas. Mostrar a lista ao dono no fim da tarefa, sem esperar resposta. Rodar `python3 -m ferramentas.gerar_vitrine`.
- [ ] **Passo 5:** no `publicar.sh`, rodar `python3 -m ferramentas.gerar_vitrine` antes do `validar` e abortar se `git status --porcelain site/dados/vitrine.json` não vier vazio depois de gerar (vitrine desatualizada no commit).
- [ ] **Passo 6:** os dois conjuntos de testes e `python3 -m ferramentas.validar` → tudo passa, "154 receitas, 0 erros".
- [ ] **Passo 7:** commit "Receitas completas saem do site; vitrine com 6 amostras", com CLAUDE.md atualizado (estrutura: `dados/`, `gerar_vitrine`), e push.

> Aviso: entre esta tarefa e a Tarefa 6, o app local (`preview_start nutriflow`) não encontra `dados/receitas.json`. Não publicar no meio do caminho.

### Tarefa 2: Regras de acesso (lógica pura)

**Arquivos:** criar `servidor/acesso.js` e `testes/acesso.test.js`.

**Interfaces (produz):**
- `normalizarEmail(texto: string) -> string`: corta os espaços e passa para minúsculas. Devolve `''` se não parecer e-mail (sem `@`, ou com espaço no meio).
- `DIAS_ACESSO = 365`
- `inicioDoNovoPedido(hojeISO: string, venceAtualISO: string|null) -> string`: o maior entre hoje e o vencimento atual.
- `somarDias(dataISO, dias) -> string`. As datas são sempre `AAAA-MM-DD` em UTC.
- `resumirAcessos(linhas: {produto, vence_em, situacao}[], hojeISO) -> { [produto]: { vence_em, ativo: boolean, diasRestantes: number } }`: pega o maior `vence_em` entre as linhas `ativo`. `ativo` vale `vence_em >= hoje`.

- [ ] **Passo 1: testes que falham:**
  - `normalizarEmail(' Maria@Gmail.com ') === 'maria@gmail.com'`; `normalizarEmail('sem-arroba') === ''`.
  - `inicioDoNovoPedido('2026-12-08', null) === '2026-12-08'`; `inicioDoNovoPedido('2026-12-08', '2027-03-01') === '2027-03-01'`; `inicioDoNovoPedido('2026-12-08', '2026-01-01') === '2026-12-08'`.
  - `somarDias('2026-12-08', 365) === '2027-12-08'`.
  - `resumirAcessos`: com uma linha `cancelado` mais longa e uma `ativo` mais curta, vale a `ativo`; vencendo hoje dá `ativo: true, diasRestantes: 0`; vencida ontem dá `ativo: false`.
- [ ] **Passo 2:** `npm test` → FALHA (módulo inexistente).
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** `npm test` → passa.
- [ ] **Passo 5:** commit e push.

### Tarefa 3: Aviso da Kiwify (leitura e assinatura)

**Arquivos:** criar `servidor/kiwify.js`, `servidor/produtos.js`, `testes/kiwify.test.js` e `testes/fixtures/kiwify-*.json`.

**Interfaces (produz):**
- `PRODUTOS_KIWIFY: { [idKiwify: string]: 'app' | 'cardapio' }` em `produtos.js`. Começa vazio, com um comentário explicando como preencher.
- `async assinaturaValida(corpoTexto: string, assinatura: string, token: string) -> boolean`
- `lerAviso(corpo: object, produtos) -> { tipo: 'aprovado'|'cancelado'|'ignorado', pedidoId: string, email: string, itens: ('app'|'cardapio')[], desconhecidos: string[] }`

- [ ] **Passo 1:** confirmar na documentação da Kiwify (docs.kiwify.com.br, webhooks de vendas) e anotar no topo de `kiwify.js`:
  - o formato do corpo (campos de pedido, situação, cliente, produto e order bump);
  - onde vem a assinatura e qual algoritmo ela usa (a referência conhecida é a assinatura na query `signature`, HMAC-SHA1 hex do corpo com o token).
  
  Montar as fixtures a partir dos exemplos da documentação, sem dados reais de pessoas: aprovado com bump, aprovado sem bump, reembolso, chargeback, boleto gerado. Se a documentação divergir da referência, seguir a documentação e registrar a decisão.
- [ ] **Passo 2: testes que falham:**
  - assinatura certa → `true`; corpo alterado em 1 caractere → `false`; assinatura vazia → `false`.
  - aprovado com bump → `{tipo:'aprovado', itens:['app','cardapio']}` (com o mapa de teste `{ 'ID-APP':'app', 'ID-BUMP':'cardapio' }`) e e-mail já normalizado.
  - reembolso e chargeback → `tipo:'cancelado'`; boleto gerado → `tipo:'ignorado'`.
  - produto fora do mapa → vai para `desconhecidos`, não para `itens`.
- [ ] **Passo 3:** `npm test` → FALHA.
- [ ] **Passo 4:** implementar, usando `crypto.subtle` (funciona no Node e no Workers) e comparação em tempo constante.
- [ ] **Passo 5:** `npm test` → passa. Commit e push.

### Tarefa 4: Banco (esquema e operações)

**Arquivos:** criar `migracoes/0001_inicial.sql`, `servidor/banco.js`, `testes/apoio/d1-falso.js` e `testes/banco.test.js`.

**Esquema (`0001_inicial.sql`):**
- `acessos(pedido_id TEXT, produto TEXT, email TEXT, inicio TEXT, vence_em TEXT, situacao TEXT CHECK(situacao IN ('ativo','cancelado')), criado_em TEXT, atualizado_em TEXT, PRIMARY KEY(pedido_id, produto))` com índice em `email`.
- `codigos(email TEXT PRIMARY KEY, codigo_hash TEXT, expira_em TEXT, tentativas INTEGER, criado_em TEXT)`, com um código vivo por e-mail.
- `sessoes(token_hash TEXT PRIMARY KEY, email TEXT, expira_em TEXT, criado_em TEXT)`.
- `envios(chave TEXT, criado_em TEXT)`, em que a chave é `email:<e>` ou `ip:<ip>`, com índice em `(chave, criado_em)`.
- `eventos_kiwify(id INTEGER PRIMARY KEY, recebido_em TEXT, tipo TEXT, pedido_id TEXT, corpo TEXT)`.
- As datas com hora ficam em ISO UTC completo.

**Interfaces:**
- Consome: Tarefa 2 (`inicioDoNovoPedido`, `somarDias`, `DIAS_ACESSO`).
- `testes/apoio/d1-falso.js`: `criarD1Falso() -> db` com o mesmo formato do D1 (`prepare(sql).bind(...).first()/all()/run()`, `batch([...])`) sobre `DatabaseSync(':memory:')`. Ele roda o `0001_inicial.sql`.
- `banco.js` (todas as funções `async` e recebem `db` primeiro):
  - `registrarEvento(db, {tipo, pedidoId, corpo})`, que também apaga eventos com mais de 90 dias;
  - `aprovarPedido(db, {pedidoId, email, itens}, agoraISO)`;
  - `cancelarPedido(db, {pedidoId, itens|null}, agoraISO)`: `itens` nulo cancela todos os produtos do pedido;
  - `acessosDe(db, email) -> linhas`;
  - `salvarCodigo(db, email, codigoHash, agoraISO)`;
  - `conferirCodigo(db, email, codigoHash, agoraISO) -> 'ok'|'errado'|'expirado'|'bloqueado'`, que apaga o código quando dá `ok`;
  - `contarEnvios(db, chave, desdeISO) -> number`;
  - `registrarEnvio(db, chave, agoraISO)`;
  - `criarSessao(db, tokenHash, email, agoraISO)`;
  - `emailDaSessao(db, tokenHash, agoraISO) -> string|null`;
  - `apagarSessao(db, tokenHash)`.

- [ ] **Passo 1: testes que falham:**
  - aprovar `P1` com `['app']` para `maria@x.com` → uma linha `ativo`, vence em `inicio + 365`.
  - repetir o mesmo aviso → continua uma linha só (ponto de atenção 2).
  - aprovar `P2` (renovação) com o `P1` ativo até 2027-12-08 → o `P2` começa em 2027-12-08 e vence em `2028-12-07` (2028 tem 29/02; são 365 dias exatos).
  - cancelar `P1` e depois receber de novo a aprovação de `P1` → continua `cancelado` (ponto de atenção 2).
  - cancelar só `cardapio` do pedido com bump → `app` continua `ativo` (ponto de atenção 3).
  - código: certo → `ok` e apagado; 5 erros → o 6º dá `bloqueado`; depois de 10 minutos → `expirado`.
  - `contarEnvios` conta só depois de `desdeISO`.
  - sessão: criada vale; depois de 30 dias dá `null`; apagada dá `null`.
- [ ] **Passo 2:** `npm test` → FALHA.
- [ ] **Passo 3:** implementar, sempre com `bind` (nunca colar texto no SQL). O reembolso que chega antes da aprovação grava a linha já `cancelado`, para a aprovação atrasada não reativar.
- [ ] **Passo 4:** `npm test` → passa. Commit e push.

### Tarefa 5: Functions da API e envio do código

**Arquivos:** criar `servidor/email.js`, `servidor/sessao.js`, `functions/api/kiwify.js`, `functions/api/entrar.js`, `functions/api/confirmar.js`, `functions/api/sair.js`, `functions/api/eu.js`, `functions/api/receitas.js` e `testes/api.test.js`.

**Interfaces:**
- Consome: as Tarefas 2, 3 e 4, e `dados/receitas.json` (import JSON com `with { type: 'json' }` em `receitas.js`).
- `email.js`: `async enviarCodigo({ para, codigo, apiKey, fetch }) -> boolean`, com POST em `https://api.resend.com/emails`, remetente `FitCulinary <acesso@fitculinary.com.br>`, assunto `Seu código do FitCulinary: 123456`, e corpo em texto e HTML simples com o código em destaque, a validade de 10 minutos e "Se não foi você, ignore este e-mail."
- `sessao.js`:
  - `gerarCodigo() -> string` (6 dígitos, `crypto.getRandomValues`);
  - `async hashCodigo(email, codigo, segredo) -> string` (HMAC-SHA256 hex);
  - `gerarToken() -> string` (32 bytes base64url);
  - `async hashToken(token) -> string` (SHA-256 hex);
  - `lerCookie(request, 'nf_sessao')`;
  - `cookieSessao(token) -> string` (`nf_sessao=…; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`);
  - `cookieApagado()`;
  - `async emailLogado(request, env, agoraISO) -> string|null`.
- Cada Function exporta `onRequestPost` ou `onRequestGet({ request, env })`. As Functions recebem `env.DB`, `env.KIWIFY_TOKEN`, `env.RESEND_API_KEY`, `env.SEGREDO_APP`, `env.VENDA_LIGADA` e `env.AGORA`, este último só nos testes, para fixar a data. Nos testes, o `fetch` do Resend é trocado por um `env.FETCH` falso.
- Respostas:
  - `POST /api/kiwify`: 401 se a assinatura for inválida; senão registra o evento e aplica `aprovarPedido` ou `cancelarPedido`; responde 200 `{ok:true}`.
  - `POST /api/entrar {email}`: 200 sempre com a frase fixa. Só envia se houver acesso ativo e os limites deixarem. Com e-mail inválido, também 200 e a mesma frase.
  - `POST /api/confirmar {email,codigo}`: 200 com `Set-Cookie` quando dá `ok`; 400 `{erro:'Código incorreto. Confira o último e-mail que enviamos.'}`; 400 `{erro:'Código expirado. Peça um novo.'}`; 429 `{erro:'Muitas tentativas. Peça um novo código.'}`.
  - `POST /api/sair`: 200 com o cookie apagado.
  - `GET /api/eu`: `{vendaLigada, conectado, email|null, acessos: resumirAcessos(...)}`.
  - `GET /api/receitas`: se `VENDA_LIGADA !== 'sim'`, devolve 200 com a lista completa. Senão: sem sessão, 401; sessão sem `app` ativo, 403; com acesso, 200. Sempre com `Cache-Control: private, no-store`.

- [ ] **Passo 1: testes que falham** em `testes/api.test.js`, chamando os handlers com `new Request(...)`, `criarD1Falso()` e um `FETCH` falso que guarda as chamadas:
  - kiwify: assinatura ruim → 401 e nada gravado; aprovado → linha criada.
  - entrar: e-mail com acesso → 200 e 1 chamada ao Resend; e-mail sem acesso → 200, a mesma frase e 0 chamadas; dois pedidos em menos de 60 s → a segunda não envia; o 21º pedido do mesmo IP na hora → não envia.
  - confirmar: código certo → `Set-Cookie` contém `HttpOnly` e `Max-Age=2592000`; código errado → 400 com a mensagem exata.
  - receitas: venda desligada e sem cookie → 200 com 154 itens (ponto de atenção 5); venda ligada e sem cookie → 401; sessão válida com acesso vencido ontem → 403 (ponto de atenção 4); acesso ativo → 200 e cabeçalho `no-store`.
  - eu: conectado mostra `acessos.app.diasRestantes`.
- [ ] **Passo 2:** `npm test` → FALHA.
- [ ] **Passo 3:** implementar. O IP vem de `request.headers.get('CF-Connecting-IP')`.
- [ ] **Passo 4:** `npm test` → passa. Commit e push.

### Tarefa 6: Telas do app (vitrine, cadeado, entrar, aviso)

**Arquivos:**
- Modificar: `site/js/receitas.js`, `site/app.js`, `site/index.html`, `site/styles.css`, `DESIGN.md`, `testes/receitas.test.js`
- Criar: `site/config.js` e `site/privacidade.html`

**Interfaces:**
- `site/config.js` exporta `CONFIG = { checkoutApp: '', contato: 'contato@fitculinary.com.br', responsavel: '' }`. O dono preenche `checkoutApp` depois que criar o produto na Kiwify. O `responsavel` fica em branco até o CNPJ.
- `receitas.js` ganha:
  - `decidirTela(eu: object|null, hojeISO) -> { modo: 'completo'|'vitrine', aviso: null | { venceEm: 'DD/MM/AAAA', dias: number } }`. É `completo` quando `!eu.vendaLigada` ou quando `acessos.app.ativo`. O aviso aparece quando `ativo && diasRestantes <= 15`. Com `eu` nulo, dá `{modo:'vitrine', aviso:null}`.
  - `receitaTrancada(r) -> boolean`: devolve `!r.ingredientes`.

- [ ] **Passo 1: testes que falham:**
  - `decidirTela({vendaLigada:false}) → completo`;
  - `decidirTela({vendaLigada:true, conectado:false, acessos:{}}) → vitrine`;
  - `decidirTela` com `app.ativo` e 10 dias → `completo` com aviso `dias:10`;
  - `decidirTela(null) → vitrine`;
  - `receitaTrancada` com um item da vitrine sem amostra → `true`.
- [ ] **Passo 2:** `npm test` → FALHA. **Passo 3:** implementar as funções puras. **Passo 4:** `npm test` → passa.
- [ ] **Passo 5:** `app.js`, sem lógica nova fora das funções testadas:
  - ao iniciar, `fetch('/api/eu')`; com `completo`, carrega `/api/receitas`; com `vitrine` ou erro, carrega `dados/vitrine.json`;
  - se `/api/eu` falhar, tenta `/api/receitas` antes de cair na vitrine (ponto de atenção 5);
  - cartões trancados ganham o selo de cadeado (🔒 + texto "Completo") e abrem a tela trancada, com foto, título, resumo e os botões "Liberar acesso" (`CONFIG.checkoutApp`, que some se estiver vazio) e "Já comprei, entrar";
  - tela de entrar com e-mail, depois código, reenvio liberado após 60 s e as mensagens exatas da API;
  - topo com "Entrar" ou um menu com o e-mail e "Sair";
  - faixa de aviso: "Seu acesso vence em DD/MM. Renovar";
  - a busca para quem está na vitrine procura só no título (os itens trancados não têm ingredientes, então `filtrar` já faz isso sozinho; conferir).
- [ ] **Passo 6:** `privacidade.html` no visual Feira:
  - o que é guardado (e-mail, dados do pedido, data de entrada) e para quê (liberar o acesso);
  - por quanto tempo (enquanto durar o acesso, mais 90 dias para os registros técnicos);
  - como pedir exclusão (o contato);
  - o responsável vem do `CONFIG`, ou mostra "a definir" enquanto estiver vazio.
  
  Colocar o link no rodapé.
- [ ] **Passo 7:** subir `?v=` do CSS e do JS (inclusive no import de `app.js`). Testar no app local de desenvolvimento da Tarefa 7, no celular e no computador. Se a Tarefa 7 ainda não existir, fazer pelo menos `wrangler pages dev` (com `dados` e `functions`). Atualizar o DESIGN.md (selo de cadeado, tela trancada, tela de entrar, faixa de aviso).
- [ ] **Passo 8:** os dois conjuntos de testes passam. Commit e push.

### Tarefa 7: Infraestrutura, publicação de prévia e ferramenta de acesso

**Arquivos:**
- Criar: `wrangler.toml`, `ferramentas/acesso.py` e `ferramentas/testes/test_acesso.py`
- Modificar: `.gitignore` (`.dev.vars`, `.wrangler/`), `ferramentas/publicar.sh`, `.claude/launch.json`, `CLAUDE.md`

**Interfaces:**
- `wrangler.toml`:
  - `name = "nutriflow"`, `pages_build_output_dir = "site"`, `compatibility_date` do dia;
  - `[vars] VENDA_LIGADA = "nao"`;
  - `[[d1_databases]] binding="DB" database_name="fitculinary" migrations_dir="migracoes"`;
  - `[env.preview]` com `VENDA_LIGADA = "sim"` e o D1 `fitculinary-previa`.
- `publicar.sh [previa]`: sem argumento, como hoje (`--branch main`). Com `previa`, usa `--branch previa` e aplica `wrangler d1 migrations apply fitculinary-previa --remote`. A produção aplica as migrações de `fitculinary`.
- `acesso.py`:
  - subcomandos `liberar <email> <produto> [dias=365]`, `trocar-email <antigo> <novo>`, `ver <email>`, `cancelar <email> <produto>`, e `--previa` para usar o banco de prévia;
  - `montar_sql(subcomando, args) -> str` (testável);
  - execução por `wrangler d1 execute <banco> --remote --command <sql>`, com as chaves via `exportar-env`;
  - `pedido_id` = `manual-AAAAMMDD-<subcomando>`.
- `.claude/launch.json`: nova configuração `fitculinary-dev`, com `npx wrangler pages dev site --port 8788` e porta 8788.

- [ ] **Passo 1: testes que falham** (`test_acesso.py`):
  - `montar_sql('liberar', ['Maria@X.com','app'])` contém `'maria@x.com'` e `'app'`;
  - e-mail com aspas ou com `;` → `ValueError`;
  - produto fora de `{'app','cardapio'}` → `ValueError`;
  - dias não inteiros → `ValueError`.
- [ ] **Passo 2:** a suíte Python → FALHA. **Passo 3:** implementar (validar tudo com regex e lista antes de montar o SQL). **Passo 4:** a suíte passa.
- [ ] **Passo 5:** criar os bancos: `wrangler d1 create fitculinary` e `wrangler d1 create fitculinary-previa`, com as chaves via `exportar-env`. Se o token não tiver permissão de D1, parar e pedir ao dono que inclua "D1 Edit" no token do Cloudflare, sem colar nada no chat. Colocar os ids no `wrangler.toml`.
- [ ] **Passo 6:** o dono cria a conta no Resend, adiciona o domínio `fitculinary.com.br` e manda um print dos registros pedidos. O Claude orienta a criar esses registros no DNS do Cloudflare. Os registros do Resend ficam no subdomínio `send` e no `resend._domainkey`, sem mexer no SPF da Hostinger. Conferir com `dig`.
- [ ] **Passo 7:** o dono digita os secrets no Terminal, nunca no chat. Para produção e prévia (`--env preview`): `KIWIFY_TOKEN`, `RESEND_API_KEY` e `SEGREDO_APP`, este último gerado com `openssl rand -hex 32` dentro do próprio comando, sem exibir. Localmente, criar `.dev.vars` com o mesmo procedimento.
- [ ] **Passo 8:** `ferramentas/publicar.sh previa` (só com o OK do dono). Conferir que o endereço de prévia responde em `/api/eu` com `vendaLigada:true`, e que a produção continua igual a hoje, com `vendaLigada:false` e as receitas completas.
- [ ] **Passo 9:** CLAUDE.md (comandos novos, `acesso.py`, prévia, secrets por nome e nunca por valor), commit e push.

### Tarefa 8: Teste de ponta a ponta e lista de lançamento

**Arquivos:** criar `docs/lancamento.md`; modificar `servidor/produtos.js`, `site/config.js` e `CLAUDE.md`.

- [ ] **Passo 1:** o dono cria na Kiwify o produto "FitCulinary: 1 ano de acesso" e o order bump "Cardápio Semanal", e cadastra o webhook apontando para o endereço de prévia `/api/kiwify`, com os eventos de compra aprovada, reembolso e chargeback. Ele passa os ids dos produtos e o link de checkout (não são segredos). O Claude preenche `PRODUTOS_KIWIFY` e `CONFIG.checkoutApp`, e publica a prévia.
- [ ] **Passo 2:** fazer um pedido de teste e conferir:
  - o acesso aparece em `acesso.py ver --previa`;
  - o código chega por e-mail;
  - o login funciona;
  - a receita trancada abre;
  - o reembolso derruba o acesso.
  
  Confirmar com o pedido real o formato do aviso (inclusive o order bump no mesmo aviso ou separado). Se divergir das fixtures, voltar à Tarefa 3 com um teste novo antes de corrigir.
- [ ] **Passo 3:** escrever `docs/lancamento.md`, com caixas de marcar:
  - CNPJ em `CONFIG.responsavel` e na Kiwify;
  - webhook de produção apontando para `https://fitculinary.com.br/api/kiwify`;
  - secrets de produção conferidos;
  - acesso do dono liberado por `acesso.py liberar`;
  - `VENDA_LIGADA = "sim"` em `[vars]`;
  - publicar com o OK do dono;
  - teste com uma compra real e reembolso;
  - plano de volta (`VENDA_LIGADA = "nao"` e republicar).
- [ ] **Passo 4:** CLAUDE.md "Situação atual" (prévia pronta, lançamento depende da lista), commit e push.
