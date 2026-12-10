# Cardápio Semanal — plano de construção

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Área "Cardápio Semanal" dentro do app: semanas prontas (roteiro de domingo, 7 dias × 4 refeições, lista de compras), entregues só a quem tem o produto `cardapio` **e** o app ativos, vendida como order bump e por botão no app.

**Architecture:** As semanas ficam em `dados/cardapios.json` (fora de `site/`), conferidas por `ferramentas/validar.py` e entregues por `GET /api/cardapio`, que repete a checagem de acessos de `/api/receitas`. O app decide a tela por lógica pura em `site/js/` a partir de `/api/eu`; um arquivo público pequeno (`site/dados/cardapio-exemplo.json`, gerado por `gerar_vitrine`) traz só o dia de exemplo.

**Tech Stack:** JS puro em módulos ES (app e Pages Functions), D1, Python 3 só com biblioteca padrão, testes `node --test` e `unittest`.

**Spec:** `docs/specs/2026-12-10-cardapio-semanal-design.md`

## Global Constraints
- Nada vai ao ar sem o OK do dono. **Produção só na Tarefa 8**; antes disso, só a prévia (`ferramentas/publicar.sh previa`).
- Ramo `cardapio-semanal`. Commits em português terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, seguidos de `git push`.
- TDD: mudança de comportamento começa com teste que falha.
- Nunca ler, imprimir ou mover `.env` / `.dev.vars`.
- Nunca inventar dados de receita. Prazos de geladeira: da receita ou de orientação geral de fonte confiável, **sempre com a fonte citada** (nome + link).
- Sem promessas de dieta, emagrecimento ou resultado em nenhum texto.
- Todo texto vindo dos dados passa por `escaparHtml` no app.
- Ao mudar CSS/JS: subir `?v=9` para `?v=10` em `site/index.html`, `site/app.js` (import do config) e `site/privacidade.html`.
- Visual segue `DESIGN.md` (identidade "Feira"); mudança visual é registrada lá.
- Registrar decisões e mudanças importantes em `CLAUDE.md` ("Situação atual") no mesmo commit.
- Valores fixos: dias `["segunda","terça","quarta","quinta","sexta","sábado","domingo"]`; refeições em ordem `["café","almoço","lanche","jantar"]`; compatibilidade de momento: café → receita `café`; almoço e jantar → `almoço/jantar`; lanche → `lanche` ou `pré/pós-treino`.

## Formato de `dados/cardapios.json` (decidido aqui)
```json
[
  {
    "id": "semana-1",
    "titulo": "Semana do frango e dos legumes assados",
    "resumo": "Uma frase sobre a semana.",
    "preparo": ["Passo 1 do domingo.", "Passo 2…"],
    "fontes": [{ "nome": "Anvisa — …", "url": "https://…" }],
    "dias": [
      { "dia": "segunda", "refeicoes": [
        { "momento": "café", "receita": "<id>", "nota": "" },
        { "momento": "almoço", "receita": "<id>", "nota": "" },
        { "momento": "lanche", "receita": "<id>", "nota": "" },
        { "momento": "jantar", "receita": "<id>", "nota": "Use o que sobrou do almoço." }
      ] }
    ],
    "compras": [{ "secao": "Hortifrúti", "itens": ["Abobrinha (2 receitas)"] }]
  }
]
```
`fontes` pode ser lista vazia. `nota` é opcional (texto curto).

## Review Focus
1. Cardápio ativo + app vencido → a pessoa vê o aviso de renovar o app, nunca as semanas; a API responde 403 `motivo: "app"` (Tarefas 3 e 4).
2. Receita citada no cardápio que depois some ou muda de momento em `receitas.json` → `validar` falha e `publicar.sh` recusa (Tarefa 1).
3. Link `#cardapio/semana-9` (não existe) ou `#cardapio` sem semana → abre a primeira semana, sem tela quebrada (Tarefa 4).
4. Venda desligada → cardápio aberto sem login, como as receitas (Tarefas 3 e 4).
5. Abrir uma refeição e voltar → volta para a mesma semana (hash `#cardapio/<id>` preservado) (Tarefa 5).

---

### Tarefa 1: Validação do cardápio

**Files:**
- Modify: `ferramentas/validar.py`
- Create: `dados/cardapios.json` (conteúdo `[]`)
- Test: `ferramentas/testes/test_validar.py`

**Interfaces:**
- Produces: `validar_cardapio(cardapios: list, receitas: list) -> list[str]` (mensagens de erro); `main()` também lê `dados/cardapios.json` e soma esses erros. Constantes `DIAS`, `REFEICOES`, `MOMENTOS_ACEITOS` (dict refeição → conjunto de momentos de receita).

- [ ] **Step 1: Testes que falham** em `test_validar.py`, classe `TestCardapio`, com uma semana válida montada no teste (receitas de apoio `cafe-x` café, `prato-x` almoço/jantar, `lanche-x` lanche, `treino-x` pré/pós-treino):
  - `test_semana_valida_sem_erros`: `validar_cardapio([SEMANA], RECEITAS) == []`
  - `test_lista_vazia_valida`: `validar_cardapio([], RECEITAS) == []`
  - `test_receita_inexistente`: trocar uma receita por `"nao-existe"` → um erro contendo `"semana-1"`, `"segunda"` e `"nao-existe"`
  - `test_momento_errado`: café apontando para `prato-x` → erro contendo `"café"`
  - `test_lanche_aceita_pre_pos_treino`: lanche → `treino-x` sem erro
  - `test_dias_incompletos_ou_fora_de_ordem`: 6 dias → erro; terça antes de segunda → erro
  - `test_refeicoes_incompletas`: dia com 3 refeições → erro
  - `test_id_repetido`: duas semanas `semana-1` → erro
  - `test_campos_vazios`: `titulo`, `resumo`, `preparo` ou `compras` vazios → um erro cada; seção de compras sem itens → erro
  - `test_fonte_sem_link`: fonte com `url` sem `https://` → erro
- [ ] **Step 2:** `python3 -m unittest ferramentas.testes.test_validar -v` → FAIL (`validar_cardapio` não existe).
- [ ] **Step 3:** Implementar `validar_cardapio` e ligar em `main()` (imprime `"N semanas no cardápio"` junto do resumo; sai com 1 se houver qualquer erro). Criar `dados/cardapios.json` com `[]`.
- [ ] **Step 4:** `python3 -m unittest discover -s ferramentas/testes -t .` e `python3 -m ferramentas.validar` → OK, `0 erros`.
- [ ] **Step 5:** Commit `Cardápio: validação das semanas`.

### Tarefa 2: Dia de exemplo público

**Files:**
- Modify: `ferramentas/gerar_vitrine.py`
- Create (gerado): `site/dados/cardapio-exemplo.json`
- Test: `ferramentas/testes/test_gerar_vitrine.py`

**Interfaces:**
- Consumes: formato de `dados/cardapios.json`.
- Produces: `montar_exemplo(cardapios: list, receitas: list) -> dict | None`, gravado em `site/dados/cardapio-exemplo.json` como `{"dia": "segunda", "refeicoes": [{"momento": "café", "receita": "<id>", "titulo": "<título da receita>"}, …]}` (primeiro dia da primeira semana) ou `null` se a lista estiver vazia.

- [ ] **Step 1: Testes que falham:** `test_exemplo_so_tem_nomes` — com uma semana, o resultado tem exatamente as chaves `dia` e `refeicoes`, e cada refeição só `momento`, `receita`, `titulo` (nada de `preparo`, `compras`, `nota`, outros dias); `test_exemplo_vazio` — `montar_exemplo([], …) is None`.
- [ ] **Step 2:** rodar → FAIL.
- [ ] **Step 3:** Implementar e fazer `main()` gravar o arquivo (UTF-8, `ensure_ascii=False`).
- [ ] **Step 4:** testes Python passam; `python3 -m ferramentas.gerar_vitrine` cria `site/dados/cardapio-exemplo.json` com `null`.
- [ ] **Step 5:** Commit `Cardápio: dia de exemplo público`.

### Tarefa 3: Rota `GET /api/cardapio`

**Files:**
- Create: `functions/api/cardapio.js`
- Test: `testes/cardapio-api.test.js`

**Interfaces:**
- Consumes: `resumirAcessos`, `acessosDe`, `agora`, `emailLogado`, `json` (mesmos de `functions/api/receitas.js`); `dados/cardapios.json` importado como JSON.
- Produces: `onRequestGet({ request, env })`. Respostas: venda desligada → 200 lista; sem login → 401 `{erro}`; app inativo → 403 `{erro, motivo: "app"}`; cardápio inativo → 403 `{erro, motivo: "cardapio"}`; os dois ativos → 200 lista. Cabeçalho `Cache-Control: private, no-store` (já vem de `json`).

- [ ] **Step 1: Testes que falham** (mesmo apoio de `testes/api.test.js`: D1 falso, `aprovarPedido`, sessão logada):
  - `cardapio: venda desligada entrega sem login` → 200, corpo é array
  - `cardapio: sem login → 401`
  - `cardapio: só o app → 403 motivo cardapio`
  - `cardapio: só o cardápio (app vencido) → 403 motivo app` (app aprovado com `AGORA` de mais de 1 ano antes)
  - `cardapio: app e cardápio ativos → 200` e `cache-control` contém `no-store`
  - `cardapio: cardápio reembolsado → 403 motivo cardapio` (usar `cancelarPedido`)
- [ ] **Step 2:** `node --test testes/cardapio-api.test.js` → FAIL (módulo não existe).
- [ ] **Step 3:** Implementar seguindo `functions/api/receitas.js`.
- [ ] **Step 4:** `npm test` → tudo passa.
- [ ] **Step 5:** Commit `Cardápio: rota da API com checagem de app e cardápio`.

### Tarefa 4: Lógica das telas do cardápio

**Files:**
- Modify: `site/js/receitas.js`
- Test: `testes/receitas.test.js`

**Interfaces:**
- Produces:
  - `lerRota(hash)` passa a reconhecer `#cardapio` → `{ tela: 'cardapio', semana: null }` e `#cardapio/<id>` → `{ tela: 'cardapio', semana: '<id>' }` (decodificado, como `#receita/`).
  - `decidirCardapio(eu) -> 'aberto' | 'entrar' | 'comprar' | 'renovar-app' | 'sem-app'`: venda desligada → `'aberto'`; sem `eu` ou não conectado → `'entrar'`; `acessos.cardapio.ativo` e `acessos.app.ativo` → `'aberto'`; cardápio ativo sem app → `'renovar-app'`; app ativo sem cardápio → `'comprar'`; nenhum dos dois → `'sem-app'` (decisão do plano: o cardápio não funciona sozinho, então primeiro se oferece o app).
  - `escolherSemana(cardapios, id) -> object | null`: a semana com esse id ou, se não houver, a primeira; `null` para lista vazia.

- [ ] **Step 1: Testes que falham:** um teste por linha acima, mais `lerRota('#cardapio/semana%201')` → `semana: 'semana 1'`; `escolherSemana(lista, 'semana-9')` → primeira semana; `decidirCardapio({vendaLigada:false, conectado:false})` → `'aberto'`.
- [ ] **Step 2:** `npm test` → FAIL nos novos.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm test` → passa.
- [ ] **Step 5:** Commit `Cardápio: rotas e decisão de tela`.

### Tarefa 5: Telas no app

**Files:**
- Modify: `site/index.html` (seção `#tela-cardapio`, entrada no topo, `?v=10`), `site/app.js` (`?v=10`, desenho das telas), CSS do app, `site/config.js` (`checkoutCardapio: ''`), `site/privacidade.html` (`?v=10`), `DESIGN.md`, `CLAUDE.md`

**Interfaces:**
- Consumes: `lerRota`, `decidirCardapio`, `escolherSemana` (Tarefa 4); `GET /api/cardapio` (Tarefa 3); `/dados/cardapio-exemplo.json` (Tarefa 2); `CONFIG.checkoutCardapio`, `CONFIG.checkoutApp`.
- Produces: tela `#cardapio` com as situações do desenho (mais `'sem-app'`):
  - `'entrar'` e `'comprar'`: explicação curta (praticidade, comida de verdade, sem promessas), o dia de exemplo (se o arquivo não for `null`), botão "Liberar o Cardápio Semanal" (só se `checkoutCardapio` for um link) e, em `'entrar'`, "Já comprei, entrar".
  - `'renovar-app'`: "Seu cardápio está ativo, mas o app venceu. Renove o app para usar." + botão para `checkoutApp`.
  - `'sem-app'`: "O Cardápio Semanal funciona junto com o app. Libere o app primeiro." + o dia de exemplo + botão para `checkoutApp`.
  - `'aberto'`: abas das semanas (links `#cardapio/<id>`), título e resumo, "Domingo de preparo" (passos numerados + fontes com link), os 7 dias com as 4 refeições (cada uma link `#receita/<id>` com o título da receita) e "Lista de compras" por seção; com lista vazia: "As semanas chegam em breve."
  - Entrada "Cardápio Semanal" no topo, visível para todos.
  - Ao abrir uma receita a partir do cardápio e voltar (botão voltar do navegador ou o "voltar" da tela de receita), retorna a `#cardapio/<id>` da mesma semana.

- [ ] **Step 1:** Montar as telas; tudo que vem dos dados passa por `escaparHtml`.
- [ ] **Step 2:** `npm test` passa.
- [ ] **Step 3:** Conferir no navegador com `preview_start` `fitculinary-dev` e uma semana de teste temporária em `dados/cardapios.json` (não commitada): as 4 situações (liberando/cancelando acessos no banco local), celular e computador, Review Focus 3 e 5. Tirar print das telas.
- [ ] **Step 4:** Registrar a área nova em `DESIGN.md` e `CLAUDE.md`.
- [ ] **Step 5:** Commit `Cardápio: telas no app`.

### Tarefa 6: Semana 1 (conteúdo) e prévia

**Files:**
- Modify: `dados/cardapios.json`, `site/dados/cardapio-exemplo.json` (gerado), `CLAUDE.md`

- [ ] **Step 1:** Montar a Semana 1 com receitas de `dados/receitas.json`: ingredientes que se repetem na semana, jantar podendo reaproveitar o almoço, roteiro de domingo na ordem real da cozinha, prazos de geladeira com fonte citada em `fontes`, lista de compras por seção (quantidade só quando as receitas informam; senão "para N receitas").
- [ ] **Step 2:** `python3 -m ferramentas.validar` e `python3 -m ferramentas.gerar_vitrine` → 0 erros.
- [ ] **Step 3:** Mostrar a Semana 1 ao dono (texto completo) e aplicar as correções. **Parar até o OK do dono no conteúdo.**
- [ ] **Step 4:** Com o OK do dono para publicar: `ferramentas/publicar.sh previa`; conferir na prévia (o acesso de teste `contato@fitculinary.com.br` precisa do produto `cardapio` liberado à mão: `python3 -m ferramentas.acesso --previa liberar contato@fitculinary.com.br cardapio`).
- [ ] **Step 5:** Commit `Cardápio: Semana 1`.

### Tarefa 7: Semanas 2 a 4

**Files:**
- Modify: `dados/cardapios.json`, `site/dados/cardapio-exemplo.json` (gerado), `CLAUDE.md`

- [ ] **Step 1:** Para cada semana, mesmos critérios da Tarefa 6, variando proteínas e preparos em relação às semanas anteriores.
- [ ] **Step 2:** `validar` → 0 erros a cada semana.
- [ ] **Step 3:** Mostrar cada semana ao dono e corrigir. **Parar até o OK de cada uma.**
- [ ] **Step 4:** Com o OK, publicar na prévia e conferir.
- [ ] **Step 5:** Um commit por semana: `Cardápio: Semana N`.

### Tarefa 8: Lançamento (com o dono)

**Files:**
- Modify: `servidor/produtos.js`, `site/config.js`, `testes/kiwify.test.js`, `docs/lancamento.md` (seção nova do cardápio), `CLAUDE.md`

- [ ] **Step 1:** Dono cria na Kiwify o produto "Cardápio Semanal" (pagamento único, "Área de membros externa", preço à escolha dele) e passa o id e o link de pagamento.
- [ ] **Step 2: Teste que falha:** `produto real da Kiwify (Cardápio Semanal) libera o cardápio` — aviso com esse `product_id` gera acesso `cardapio`; e aviso do app com `order_bumps: [{ product_id: <id do cardápio> }]` libera `app` e `cardapio`.
- [ ] **Step 3:** Adicionar o id em `PRODUTOS_KIWIFY` (`'cardapio'`) e o link em `CONFIG.checkoutCardapio`; `npm test` passa; commit.
- [ ] **Step 4:** Com o OK do dono: juntar ao `main`, `ferramentas/publicar.sh` (produção) e conferir: `/api/cardapio` 401 sem login, tela do cardápio com o botão de compra.
- [ ] **Step 5:** Dono liga o order bump no produto do app e faz a compra de conferência com o bump marcado; conferir no banco os dois acessos e o formato real de `order_bumps` no aviso guardado. Se o formato for diferente do esperado: teste com o aviso real, corrigir `servidor/kiwify.js`, publicar com OK. Depois reembolso (os dois acessos cancelam) e uma compra só do cardápio pelo botão do app (+ reembolso).
- [ ] **Step 6:** Registrar em `CLAUDE.md` e na `docs/lancamento.md`; commit e push.
