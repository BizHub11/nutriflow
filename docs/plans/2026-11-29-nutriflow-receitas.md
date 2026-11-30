# NutriFlow só de receitas — Plano de execução

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transformar o NutriFlow num app estático só de receitas, com dados numa fonte única, fluxo `/nova-receita` (link → receita + foto gerada) e publicação no Cloudflare Pages.

**Architecture:** O site publicado fica isolado em `site/` (HTML + CSS + JS em módulos ES, sem build) e lê `site/dados/receitas.json`. A lógica pura do front (busca, filtros, rotas) fica em `site/js/receitas.js`, testada com `node --test`. As ferramentas em Python só com a biblioteca padrão (`ferramentas/`) validam os dados, migram o catálogo antigo e geram fotos no Cloudflare Workers AI.

**Tech Stack:** HTML/CSS/JS puro (módulos ES), Python 3 só com a biblioteca padrão (`unittest`), Node 18+ (`node --test`, `npx wrangler`), `sips` do macOS, git.

**Spec:** `docs/specs/2026-11-29-nutriflow-receitas-design.md`

## Global Constraints
- Só `site/` é publicado. `.env`, `ferramentas/`, `docs/`, `rascunhos/` e `teste-fotos/` nunca vão para o ar nem para o git (o `.env`, em qualquer pasta).
- Nenhuma dependência para instalar no projeto: Python só com a biblioteca padrão; Node só para testes e para o `npx wrangler`.
- Formato de receita exatamente como na seção "Formato de uma receita" do spec (nomes de campos em português).
- `categoria` ∈ {`salgadas`, `doces`}; `momento` ∈ {`café`, `almoço/jantar`, `lanche`, `pré/pós-treino`}.
- Campos que a fonte não informa ficam vazios (`""`, `[]` ou `null`), nunca inventados. `fonte` pode ser `null`.
- Fotos novas: JPEG com largura de 1200 px e qualidade ~80, em `site/fotos/<id>.jpg`. Fotos antigas mantêm a extensão.
- Gerador de fotos: Cloudflare `@cf/black-forest-labs/flux-1-schnell`, `steps: 8`, sem `seed` (a API recusa). O sufixo de estilo é o texto de `ferramentas/estilo-fotos.md`.
- Textos de interface em português do Brasil. Todo texto vindo de receita é escapado antes de entrar no HTML.
- Visual: mantém a identidade atual (cabeçalho preto com a logo, fundo branco, destaque `#494fdf`, verde `#176b57`, fonte DM Sans). Sem Tailwind e sem Fraunces.
- Chaves só lidas do `.env` na raiz do projeto, nunca impressas.

## Review Focus
1. Receita com campos opcionais vazios (`fonte: null`, `utensilios: []`, `rendimento: ""`): a tela da receita esconde a seção, nunca mostra "undefined" ou "null". → Task 5, teste `montarSecoes omite seções vazias`.
2. Link `#receita/<id>` com id inexistente (receita apagada ou link antigo): volta para a lista com o aviso "Receita não encontrada", sem quebrar. → Task 3 (`lerRota`) e Task 5 (verificação manual).
3. Busca com acento, maiúsculas e espaços ("  PAO ", "pão", "Frango cenoura"): encontra "Pão de Aveia…"; várias palavras exigem todas. → Task 3.
4. Texto de receita com `<`, `&` e aspas: aparece literal, sem virar HTML. → Task 3 (`escaparHtml`).
5. Foto que não carrega: o card mostra a foto padrão da categoria. → Task 2 (`validar` exige `fotos/_padrao-salgadas.webp` e `fotos/_padrao-doces.webp`) e Task 5 (`onerror`).

---

### Task 1: Repositório, estrutura de pastas e validador de dados

**Files:**
- Create: `.gitignore`, `ferramentas/validar.py`, `ferramentas/testes/test_validar.py`, `ferramentas/__init__.py`, `ferramentas/testes/__init__.py`
- Move: `index.html`, `styles.css`, `app.js` → `site/`; `brand/` → `site/marca/`; `recipes/` → `legado/recipes/`; `extended-recipes.json`, `recipe-details.json`, `TODO.md`, `RECIPE_SOURCES.md`, `app.config.ts`, `manus-routes.json`, `public/` → `legado/`
- Move: `teste-fotos/estilo-fotos.md` → `ferramentas/estilo-fotos.md`

**Interfaces:**
- Produces: `validar(receitas: list[dict], pasta_site: Path) -> list[str]` (lista de erros legíveis, vazia = ok); CLI `python3 -m ferramentas.validar` (lê `site/dados/receitas.json`, imprime os erros e sai com código 1 se houver algum). Constantes `CATEGORIAS`, `MOMENTOS`, `TEXTOS_MODELO`.

- [ ] **Step 1: Criar o repositório e o `.gitignore`.** `git init -b main`. O `.gitignore` cobre `.env`, `**/.env`, `rascunhos/`, `teste-fotos/resultado/`, `.DS_Store`, `__pycache__/` e `node_modules/`. Verificação: `git check-ignore teste-fotos/.env` imprime o caminho.
- [ ] **Step 2: Commit inicial do estado atual** (antes de mover qualquer coisa), para guardar o app antigo no histórico: `git add -A && git commit -m "Estado inicial do NutriFlow (versão Manus)"`. Antes, confira com `git status --short | grep env` que nenhum `.env` está na lista.
- [ ] **Step 3: Mover os arquivos** conforme a lista Files, usando `git mv`.
- [ ] **Step 4: Pedir ao dono para mover `teste-fotos/.env` para `.env` na raiz** (o Claude não manipula arquivos com credenciais). Comando para ele: `mv teste-fotos/.env .env`.
- [ ] **Step 5: Escrever os testes que falham**, em `ferramentas/testes/test_validar.py` (`unittest`, com pasta temporária contendo `fotos/_padrao-salgadas.webp`, `fotos/_padrao-doces.webp` e `fotos/a.jpg`). Uma receita válida mínima `RECEITA_OK` (todos os campos do spec, `id: "a"`, `foto: "fotos/a.jpg"`, `fonte: null`) deve dar `[]`. Cada teste a seguir altera um campo e confere se algum erro contém o trecho indicado:
  - `id` repetido em duas receitas → `"id repetido: a"`
  - `foto` apontando para arquivo inexistente → `"foto não encontrada"`
  - `tempoAtivo: 30, tempoTotal: 20` → `"tempoAtivo maior que tempoTotal"`
  - `tempoTotal: "20"` (texto) → `"tempoTotal deve ser número"`
  - `categoria: "bebidas"` → `"categoria inválida"`
  - `momento: "jantar"` → `"momento inválido"`
  - `ingredientes: []` → `"sem ingredientes"`; `passos: []` → `"sem passos"`
  - `resumo` com 4 itens → `"resumo deve ter de 1 a 3 passos"`
  - `nutrientes: ["Ingredientes da receita"]` → `"texto-modelo"` (`TEXTOS_MODELO` contém "Ingredientes da receita", "Preparo caseiro", "Variedade no prato", "Separe os ingredientes e deixe", "Adapte os ingredientes conforme sua rotina")
  - `fonte: {"nome": "X", "url": "javascript:alert(1)"}` → `"url da fonte inválida"` (só `http://` e `https://`)
  - `id: "Com Espaço"` → `"id deve ter só letras minúsculas, números e hífens"`
  - pasta sem `fotos/_padrao-doces.webp` → `"foto padrão ausente"`
- [ ] **Step 6: Rodar** `python3 -m unittest ferramentas.testes.test_validar -v`. Esperado: FAIL (módulo inexistente).
- [ ] **Step 7: Implementar `validar` em `ferramentas/validar.py`.** O CLI resolve os caminhos a partir da raiz do projeto (`Path(__file__).parent.parent`).
- [ ] **Step 8: Rodar os testes de novo.** Esperado: todos PASS.
- [ ] **Step 9: Commit** `"Estrutura site/ e validador de receitas"`.

### Task 2: Migração do catálogo para `site/dados/receitas.json`

**Files:**
- Create: `ferramentas/migrar.py`, `ferramentas/testes/test_migrar.py`, `ferramentas/exportar_base.mjs`
- Create (gerados): `legado/receitas-base.json`, `site/dados/receitas.json`, `site/fotos/*`

**Interfaces:**
- Consumes: `validar()` da Task 1.
- Produces: `slug(titulo: str) -> str`; `converter(antiga: dict, detalhes: dict | None) -> dict` (formato novo); `migrar(raiz: Path) -> list[dict]`. Arquivo `site/dados/receitas.json` com uma lista ordenada por `titulo`.

- [ ] **Step 1: Exportar as 24 receitas embutidas em `site/app.js`** com `ferramentas/exportar_base.mjs`. O script lê o arquivo, recorta o literal `const recipes = [ ... ];` (do início até a linha `];` que fecha a lista), avalia com `new Function('return ' + literal)()` e grava `legado/receitas-base.json`. Rodar `node ferramentas/exportar_base.mjs`. Esperado: arquivo com 24 itens.
- [ ] **Step 2: Escrever os testes que falham** em `test_migrar.py`:
  - `slug("Filé de Tilápia Empanado") == "file-de-tilapia-empanado"`; `slug("Overnight de cacau & chia") == "overnight-de-cacau-chia"`
  - `converter` de uma receita antiga com `title, category, moment, time, activeTime, nutrients, steps, substitutions, ingredients, utensils, yield, prep, oven, detailedSteps, note, image, source, source_url` devolve `titulo, categoria, momento, tempoTotal=time, tempoAtivo=activeTime, nutrientes, resumo=steps, substituicoes, ingredientes, utensilios, rendimento=yield, antesDeComecar=prep, calor=oven, passos=detailedSteps, dica=note, fonte={"nome": source, "url": source_url}, descricaoFoto="", adicionadaEm=None`
  - Sem `source` → `fonte is None`; sem `activeTime` → `tempoAtivo is None`; sem `detailedSteps` → `passos == steps`
  - `detalhes` (vindo de `recipe-details.json`) sobrescreve os campos da receita antiga, como faz o app atual
  - Dois títulos que geram o mesmo slug → o segundo recebe o sufixo `-2`
- [ ] **Step 3: Rodar** `python3 -m unittest ferramentas.testes.test_migrar -v`. Esperado: FAIL.
- [ ] **Step 4: Implementar `ferramentas/migrar.py`.** A função `migrar` junta `legado/receitas-base.json` + `legado/recipe-details.json` (chave = título) + `legado/extended-recipes.json`, sem repetir títulos (a receita embutida ganha, como hoje). Copia cada foto de `legado/recipes/...` para `site/fotos/<id>.<ext original>` e acerta o campo `foto`. Copia `fallback-salgada.webp` e `fallback-doce.webp` para `site/fotos/_padrao-salgadas.webp` e `_padrao-doces.webp`. Grava o JSON com `ensure_ascii=False, indent=2`.
- [ ] **Step 5: Rodar os testes.** Esperado: PASS.
- [ ] **Step 6: Rodar a migração** `python3 -m ferramentas.migrar` e depois `python3 -m ferramentas.validar`. Esperado: 153 receitas. Os únicos erros permitidos neste ponto são de `texto-modelo` (resolvidos na Task 6). Anote quantos são.
- [ ] **Step 7: Commit** `"Catálogo migrado para site/dados/receitas.json"`.

### Task 3: Lógica pura do front (busca, filtros, rotas, escape)

**Files:**
- Create: `site/js/receitas.js`, `testes/receitas.test.js`, `package.json` (`{"private": true, "type": "module", "scripts": {"test": "node --test testes/"}}`)

**Interfaces:**
- Produces (exports de `site/js/receitas.js`):
  - `normalizar(texto: string): string` (minúsculas, sem acentos, espaços colapsados, sem espaços nas pontas)
  - `filtrar(receitas: Receita[], f: {categoria: string, tempo: 'todos'|'10'|'20'|'30'|'mais-30', momento: string, busca: string}): Receita[]`
  - `lerRota(hash: string): {tela: 'lista'} | {tela: 'receita', id: string}`
  - `escaparHtml(valor: unknown): string`
  - `montarSecoes(r: Receita): {titulo: string, tipo: 'lista'|'passos'|'texto', conteudo: string|string[]}[]` (só seções com conteúdo, nesta ordem: Ingredientes, Utensílios, Antes de começar, Forno / calor, Modo de preparo, Substituições, Dica)

- [ ] **Step 1: Escrever os testes que falham** em `testes/receitas.test.js` (`node:test` + `node:assert/strict`):
  - `normalizar("  PÃO  de Açúcar ") === "pao de acucar"`
  - busca `"  PAO "` encontra "Pão de Aveia com Iogurte"; `"frango cenoura"` encontra só receitas com as duas palavras em `titulo` ou `ingredientes`; busca vazia não filtra
  - `tempo: '10'` mantém `tempoTotal <= 10`; `'mais-30'` mantém `> 30`; `'todos'` não filtra
  - `categoria` sempre filtra; `momento: 'todos'` não filtra
  - `lerRota('#receita/file-de-tilapia')` → `{tela:'receita', id:'file-de-tilapia'}`; `lerRota('')`, `lerRota('#descomplica')` e `lerRota('#receita/')` → `{tela:'lista'}`
  - `escaparHtml('<b>"A&B"</b>')` → `'&lt;b&gt;&quot;A&amp;B&quot;&lt;/b&gt;'`; `escaparHtml(null) === ''`
  - `montarSecoes omite seções vazias`: receita com `utensilios: []`, `antesDeComecar: ""`, `dica: null` e `substituicoes` preenchida → os títulos não incluem "Utensílios", "Antes de começar" nem "Dica", e incluem "Substituições"
- [ ] **Step 2: Rodar** `npm test`. Esperado: FAIL.
- [ ] **Step 3: Implementar `site/js/receitas.js`.** Busca: a receita passa se cada palavra da busca normalizada estiver contida em `normalizar(titulo + ' ' + ingredientes.join(' '))`.
- [ ] **Step 4: Rodar** `npm test`. Esperado: PASS.
- [ ] **Step 5: Commit** `"Lógica de busca, filtros e rotas"`.

### Task 4: Ferramenta de fotos

**Files:**
- Create: `ferramentas/gerar_foto.py`, `ferramentas/testes/test_gerar_foto.py`
- Delete: `teste-fotos/` (depois que o novo script funcionar)

**Interfaces:**
- Produces:
  - `ler_env(raiz: Path) -> dict[str, str]`
  - `montar_prompt(descricao: str, estilo: str) -> str`
  - `achar_imagem_base64(resposta: object) -> str | None` (igual ao do teste)
  - `gerar_opcoes(id: str, descricao: str, n: int = 3) -> list[Path]` → grava `rascunhos/fotos/<id>-1.jpg` … `-n.jpg`
  - `finalizar(origem: Path, id: str) -> Path` → `sips --resampleWidth 1200 -s format jpeg -s formatOptions 80` para `site/fotos/<id>.jpg`
  - CLI: `python3 -m ferramentas.gerar_foto gerar <id> "<descricao>" [-n 3]` e `python3 -m ferramentas.gerar_foto finalizar <arquivo> <id>`

- [ ] **Step 1: Escrever os testes que falham:** `ler_env` ignora comentários e linhas vazias e tira aspas; `montar_prompt("A bowl.", estilo)` começa com `"A bowl."` e termina com o estilo; `achar_imagem_base64` acha a imagem em `{"result": {"image": "<1001+ chars>"}}`, em `{"steps": [{"content": [{"type": "image", "data": "x"}]}]}` e devolve `None` para `{"errors": []}`. Sem chamadas de rede nos testes.
- [ ] **Step 2: Rodar** `python3 -m unittest ferramentas.testes.test_gerar_foto -v`. Esperado: FAIL.
- [ ] **Step 3: Implementar.** Reaproveitar de `teste-fotos/gerar_teste.py` o contexto SSL com `/etc/ssl/cert.pem` e a chamada ao Cloudflare. O estilo é lido do bloco "Texto enviado ao gerador" de `ferramentas/estilo-fotos.md`. Um erro numa opção não interrompe as outras.
- [ ] **Step 4: Rodar os testes.** Esperado: PASS.
- [ ] **Step 5: Teste real:** `python3 -m ferramentas.gerar_foto gerar salada-de-atum-com-feijao-fradinho "<descrição em inglês>" -n 3`, olhar as 3 opções, escolher a melhor e rodar `finalizar`. Atualizar o `foto` dessa receita em `receitas.json` (hoje ela usa a foto do bowl de grão-de-bico) e rodar `python3 -m ferramentas.validar`.
- [ ] **Step 6: Apagar `teste-fotos/`** (o `.env` já foi movido na Task 1) e fazer commit `"Ferramenta de geração de fotos"`.

### Task 5: Novo app (uma tela de receitas + tela da receita)

**Files:**
- Rewrite: `site/index.html`, `site/app.js`, `site/styles.css`

**Interfaces:**
- Consumes: exports de `site/js/receitas.js` (Task 3); `site/dados/receitas.json` (Task 2).

- [ ] **Step 1: `index.html`.** Cabeçalho preto com `marca/Logo_NutriFlow_com_Folha_e_Ondas-removebg-preview.png` (caminho local, sem `/manus-storage/`). Hero curto: título "Comer bem pode caber no seu dia." e uma linha de subtítulo. Depois: campo de busca (`placeholder="Buscar por receita ou ingrediente"`), abas Salgadas/Doces, filtros de tempo (Tudo, < 10 min, < 20 min, < 30 min, > 30 min) e de momento (Todos, Café, Almoço/Jantar, Lanche, Pré/Pós-Treino), contagem de resultados, `#lista` e o estado vazio com o botão "Limpar filtros". Uma `<section id="tela-receita" hidden>` para a receita. Sem menu inferior, sem Tailwind, só a fonte DM Sans. `<script type="module" src="app.js">`.
- [ ] **Step 2: `app.js`.** Carrega `dados/receitas.json`, guarda o estado dos filtros e renderiza os cards (foto com `loading="lazy"` e `onerror` para `fotos/_padrao-<categoria>.webp`, título, tempo total, momento e até 3 nutrientes). Cada card é um link `#receita/<id>`. Escuta `hashchange`: `lerRota` decide a tela. Na tela da receita aparecem foto grande, título, rendimento, tempo ativo e total, o resumo, as seções de `montarSecoes`, o link da fonte (se houver, com `target="_blank" rel="noopener noreferrer"`) e um botão "← Voltar às receitas" que volta à lista mantendo filtros e rolagem. Id inexistente leva à lista com um aviso "Receita não encontrada". O `document.title` acompanha a receita aberta. Todo texto passa por `escaparHtml`.
- [ ] **Step 3: `styles.css` reescrito do zero** (mobile-first, com breakpoints em 720 px e 1100 px), seguindo as Global Constraints de visual. Grade de cards: 1 coluna no celular, 2 no tablet, 3 no desktop. Foco visível nos elementos clicáveis.
- [ ] **Step 4: Servir só a pasta `site/`** com `.claude/launch.json` (`python3 -m http.server 8080 -d site`) e abrir no navegador. Verificar no celular (375 px) e no desktop:
  - 153 receitas no total entre as duas abas
  - "pao" acha o Pão de Aveia
  - filtros combinados mudam a contagem
  - abrir uma receita e voltar com o botão do navegador
  - abrir `#receita/nao-existe` mostra o aviso
  - uma receita com `fonte: null` não mostra o link
  - nenhum erro no console
- [ ] **Step 5: Commit** `"Novo app focado em receitas"`.

### Task 6: Revisão editorial das receitas importadas

**Files:**
- Create: `ferramentas/aplicar_revisao.py`, `rascunhos/revisao-<lote>.json` (fora do git)
- Modify: `site/dados/receitas.json`

**Interfaces:**
- Consumes: `validar()` e `TEXTOS_MODELO` (Task 1).
- Produces: `aplicar(receitas: list[dict], revisao: dict[str, dict]) -> list[dict]`: para cada `id` em `revisao`, troca só `nutrientes` (2–4 itens) e `resumo` (até 3 passos curtos), sem mexer nos outros campos. Um `id` desconhecido gera erro.

- [ ] **Step 1: Teste que falha** (`test_aplicar_revisao.py`): `aplicar` troca só `nutrientes` e `resumo`; um `id` desconhecido lança `KeyError`.
- [ ] **Step 2: Implementar e rodar o teste.** Esperado: PASS.
- [ ] **Step 3: Revisar as receitas em lotes de ~30**, nas que hoje falham o `validar` por `texto-modelo`. Para cada uma, o Claude lê `ingredientes` e `passos` e escreve:
  - `nutrientes`: o que os ingredientes realmente trazem, por exemplo "Proteína do frango", "Fibras da aveia", "Gorduras boas do azeite"
  - `resumo`: 3 frases curtas tiradas do modo de preparo real

  Aplicar com `python3 -m ferramentas.aplicar_revisao rascunhos/revisao-<lote>.json`.
- [ ] **Step 4: Rodar** `python3 -m ferramentas.validar`. Esperado: nenhum erro. Abrir 5 receitas revisadas no navegador para conferir.
- [ ] **Step 5: Commit** `"Revisão editorial do catálogo importado"`.

### Task 7: Comando `/nova-receita`, README e publicação

**Files:**
- Create: `.claude/skills/nova-receita/SKILL.md`, `README.md`, `ferramentas/publicar.sh`

- [ ] **Step 1: `SKILL.md`** com o fluxo da seção "Fluxo `/nova-receita`" do spec, como passos numerados, incluindo:
  - os comandos exatos de `gerar_foto`, `finalizar` e `validar`
  - a regra de não inventar dados e de recusar a fonte que não tiver receita confirmável
  - a conferência de receita duplicada (mesmo `fonte.url` ou título normalizado igual)
  - o `yt-dlp` só com o OK do dono, para baixar só a legenda
  - mostrar ao dono o resumo e as fotos aprovadas antes de gravar
  - o commit `"Receita: <título>"` e a publicação com `ferramentas/publicar.sh`
- [ ] **Step 2: `README.md`**, curto: o que é o app, rodar localmente, adicionar receita (`/nova-receita <link>`) e publicar.
- [ ] **Step 3: `ferramentas/publicar.sh`.** Carrega o `.env` sem ecoar nada, roda `python3 -m ferramentas.validar` e `npm test` (aborta se algum falhar) e depois `npx wrangler pages deploy site --project-name nutriflow --branch main`.
- [ ] **Step 4: Pedir ao dono:**
  - criar um token novo no Cloudflare com as permissões *Workers AI: Read* e *Cloudflare Pages: Edit*
  - trocar o token no `.env` e apagar o token antigo, que apareceu na conversa

  Testar `gerar_foto` com o token novo.
- [ ] **Step 5: Confirmar com o dono antes da primeira publicação.** Criar o projeto (`npx wrangler pages project create nutriflow --production-branch main`; se o nome estiver ocupado, usar `nutriflow-receitas`) e rodar `ferramentas/publicar.sh`. Abrir o endereço `*.pages.dev` e repetir as verificações da Task 5, Step 4.
- [ ] **Step 6: Teste do fluxo completo** com um link real enviado pelo dono, usando `/nova-receita`.
- [ ] **Step 7: Commit** `"Comando /nova-receita, README e publicação"`.
