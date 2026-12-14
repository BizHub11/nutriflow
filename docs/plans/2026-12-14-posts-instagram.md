# Posts do Instagram — plano de construção

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Um comando que monta um pacote de 14 dias de posts (carrossel de 3 imagens + legenda por dia) a partir das receitas do app, para o dono agendar no Meta Business Suite.

**Architecture:** Um módulo `ferramentas/posts_instagram.py` com funções puras (escolha das receitas, textos, páginas HTML) e uma parte de fora (fotografar o HTML com o Chrome sem janela, gravar arquivos). O registro do que já foi agendado fica em `dados/instagram-postados.json`.

**Tech Stack:** Python 3, só biblioteca padrão; Chrome (`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`) em modo `--headless=new` para virar HTML em JPEG; fontes do Google Fonts (Bricolage Grotesque, Figtree); testes `unittest`.

**Spec:** `docs/specs/2026-12-14-posts-instagram-design.md`

## Global Constraints
- Imagens 1080 × 1350 px, JPEG; carrossel de 3 imagens por dia.
- Cores e fontes da identidade "Feira" (DESIGN.md): tomate `#d62b21`, manga `#ffb000`, creme de manga `#fff1c7`, couve `#17803d`, tinta `#1d1512`, apoio `#6a4a3c`; Bricolage Grotesque 800 nos títulos (espaçamento −0,03em), Figtree no texto; sem maiúsculas forçadas.
- Só as receitas com `amostra: true` mostram preparo; as outras nunca mostram `passos` nem `resumo` nas imagens ou na legenda.
- Legenda sempre com "Receita completa no app: link na bio", "Foto ilustrativa feita com IA" e, se houver `fonte`, "Receita adaptada de <fonte.nome>". Nenhuma promessa de dieta, emagrecimento ou resultado no corpo.
- Receitas com foto reserva (`fotos/_padrao-salgadas.webp`, `fotos/_padrao-doces.webp`) não entram.
- Todo texto vindo de receita é escapado no HTML.
- Comandos: `python3 -m ferramentas.posts_instagram pacote [--dias 14] [--inicio AAAA-MM-DD]` e `python3 -m ferramentas.posts_instagram confirmar <pasta>`.
- Saída em `rascunhos/instagram/<data-inicial>/` (fora do git): `NN-<id>/1.jpg, 2.jpg, 3.jpg, legenda.txt` e `agenda.txt`.

## Review Focus
1. Todas as receitas já postadas: a escolha volta a usar as postadas há mais tempo, sem quebrar nem repetir dentro do pacote (teste na Tarefa 1).
2. Receita com muitos ingredientes (mais de 12): a imagem 2 mostra 12 e "e mais N no app" (teste na Tarefa 2).
3. Título longo (mais de 40 caracteres) na capa: o tamanho da fonte diminui em vez de vazar (teste na Tarefa 3, pela classe de tamanho escolhida).
4. `confirmar` rodado duas vezes na mesma pasta: não duplica no registro (teste na Tarefa 4).
5. Chrome ausente: o comando para com uma mensagem clara em português, sem pacote pela metade (teste na Tarefa 4).

---

### Task 1: Escolher as receitas do pacote

**Files:**
- Create: `ferramentas/posts_instagram.py`
- Test: `ferramentas/testes/test_posts_instagram.py`

**Interfaces:**
- Produces: `escolher(receitas: list[dict], postados: list[dict], dias: int, inicio: datetime.date) -> list[dict]`, cada item `{"data": "AAAA-MM-DD", "id": str, "completa": bool}`.

Regras: candidatas = receitas sem foto reserva. Ordem de preferência: nunca postadas primeiro, depois as postadas há mais tempo (menor `data` em `postados`). Alterna categoria (salgadas/doces) quando houver das duas; entre as empatadas, evita repetir o `momento` do dia anterior; desempate final por `id` (resultado determinístico). No dia 1 e a cada 7 dias (dias 1, 8, ...), prefere uma amostra (`amostra: true`) nunca postada, se houver; `completa` = a receita é amostra. Nenhum `id` repete dentro do pacote; se houver menos candidatas que `dias`, o pacote sai menor.

- [ ] **Step 1: Write the failing tests**

```python
def test_nunca_postadas_primeiro(self):  # postados=[{"id":"a","data":"2026-12-01"}], receitas a,b,c -> "a" não aparece se dias=2
def test_alterna_categoria(self):        # 2 salgadas + 2 doces, dias=4 -> categorias alternam
def test_sem_foto_reserva(self):         # receita com foto "fotos/_padrao-doces.webp" nunca escolhida
def test_amostra_no_dia_1_e_8(self):     # dias=8, 2 amostras não postadas -> itens 0 e 7 com completa=True
def test_sem_repetir_no_pacote(self):    # todas postadas, dias=3 -> 3 ids distintos, os de data mais antiga
def test_datas_seguidas(self):           # inicio=2026-12-15, dias=3 -> datas 15, 16, 17
def test_menos_receitas_que_dias(self):  # 2 receitas, dias=5 -> 2 itens
```

- [ ] **Step 2:** `python3 -m unittest ferramentas.testes.test_posts_instagram -v` → FAIL (módulo não existe).
- [ ] **Step 3:** Implementar `escolher` (escolha gulosa dia a dia com as regras acima).
- [ ] **Step 4:** Mesmo comando → PASS.
- [ ] **Step 5:** Commit `Instagram: escolha das receitas do pacote`.

### Task 2: Textos do post

**Files:** Modify `ferramentas/posts_instagram.py`; Test `ferramentas/testes/test_posts_instagram.py`

**Interfaces:**
- Produces: `ingredientes_para_imagem(receita: dict, limite: int = 12) -> tuple[list[str], int]` (itens mostrados, quantos ficaram de fora); `legenda(receita: dict, completa: bool) -> str`.

Legenda, nesta ordem, separada por linha em branco: título; uma frase a partir dos `nutrientes` ("Com <n1> e <n2>." usando até 2, com a primeira letra minúscula); "Pronta em <tempoTotal> min" (ou "<h> h <m> min" a partir de 60); se `completa`, "Resumo do preparo nas imagens."; sempre "Receita completa no app: link na bio"; "Receita adaptada de <fonte.nome>" se houver fonte; "Foto ilustrativa feita com IA."; hashtags fixas `#receitasfit #comidadeverdade #receitasaudavel #fitculinary`.

- [ ] **Step 1: Write the failing tests**

```python
def test_ingredientes_corta_em_12(self):   # 15 ingredientes -> (12 itens, 3)
def test_ingredientes_poucos(self):        # 4 -> (4 itens, 0)
def test_legenda_tem_avisos(self):         # contém "link na bio" e "Foto ilustrativa feita com IA."
def test_legenda_credita_fonte(self):      # fonte {"nome":"Receiteria"} -> "Receita adaptada de Receiteria"
def test_legenda_sem_fonte(self):          # fonte None -> "adaptada" ausente
def test_legenda_nao_mostra_passos(self):  # completa=False -> nenhum texto de passos/resumo na legenda
def test_tempo_em_horas(self):             # tempoTotal 240 -> "4 h"; 65 -> "1 h 5 min"
```

- [ ] **Step 2:** rodar → FAIL. **Step 3:** implementar. **Step 4:** rodar → PASS. **Step 5:** Commit `Instagram: legenda e lista de ingredientes`.

### Task 3: Páginas HTML das 3 imagens

**Files:** Modify `ferramentas/posts_instagram.py`; Test `ferramentas/testes/test_posts_instagram.py`

**Interfaces:**
- Consumes: `ingredientes_para_imagem` (Tarefa 2).
- Produces: `paginas_html(receita: dict, completa: bool, pasta_site: pathlib.Path) -> list[str]` (3 documentos HTML completos, 1080 × 1350, `body` com `margin:0`).

Conteúdo (Global Constraints valem):
1. Capa: foto (`file://` + `pasta_site / receita["foto"]`) cobrindo a imagem; faixa tomate embaixo com o título em branco (Bricolage 800); folha da marca (SVG do `site/favicon.svg`, `viewBox="-1 2 66 66"`) pequena no canto de cima, sobre um círculo branco. Tamanho do título por classe: `titulo-grande` até 28 caracteres, `titulo-medio` até 40, `titulo-pequeno` acima.
2. Ingredientes: fundo branco; "Ingredientes" em tomate; lista em tinta; se sobrou, "e mais N no app" em apoio; rodapé com selo manga "⏱ <tempo>" e o rendimento, se houver.
3. Fechamento: fundo creme de manga; se `completa`, "Em resumo" + os itens de `resumo`; senão "Modo de preparo completo no app FitCulinary" e "Link na bio"; marca completa (folha + "fit" tomate "culinary" couve) embaixo.

- [ ] **Step 1: Write the failing tests**

```python
def test_tres_paginas(self):                 # len == 3, cada uma com "1080px" e "1350px"
def test_escapa_texto(self):                 # ingrediente "Sal & <pimenta>" -> "&amp;" e "&lt;pimenta&gt;", sem "<pimenta>"
def test_titulo_longo_usa_fonte_menor(self): # título de 45 caracteres -> "titulo-pequeno" na página 1
def test_sem_preparo_quando_nao_completa(self): # passos/resumo ausentes nas 3 páginas
def test_resumo_quando_completa(self):       # amostra -> itens do resumo na página 3
def test_foto_da_receita(self):              # página 1 contém o caminho file:// da foto
```

- [ ] **Step 2:** FAIL. **Step 3:** implementar com `html.escape`. **Step 4:** PASS. **Step 5:** Commit `Instagram: páginas das imagens`.

### Task 4: Fotografar, montar o pacote e confirmar

**Files:** Modify `ferramentas/posts_instagram.py`; Create `dados/instagram-postados.json` (conteúdo `[]\n`); Test `ferramentas/testes/test_posts_instagram.py`

**Interfaces:**
- Consumes: `escolher`, `legenda`, `paginas_html`.
- Produces:
  - `fotografar(html: str, destino: pathlib.Path) -> None` — grava o HTML num arquivo temporário, roda o Chrome (`--headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=1080,1350 --virtual-time-budget=5000 --screenshot=<png>`) e converte para JPEG qualidade 85 com `sips -s format jpeg -s formatOptions 85`. Sem Chrome: `SystemExit("Chrome não encontrado: instale o Google Chrome para gerar as imagens.")`.
  - `montar_pacote(receitas, postados, dias, inicio, pasta_saida, pasta_site, fotografar=fotografar) -> pathlib.Path` — cria `pasta_saida/<inicio>/`, uma pasta `NN-<id>` por dia (NN com 2 dígitos) com `1.jpg 2.jpg 3.jpg legenda.txt`, e `agenda.txt` (uma linha por dia: `AAAA-MM-DD 12:00  <titulo>  (NN-<id>)`). Gera em pasta temporária e só move para o lugar final no fim (sem pacote pela metade).
  - `confirmar(pasta: pathlib.Path, arquivo_postados: pathlib.Path) -> int` — lê `agenda.txt`, acrescenta `{id, data}` que ainda não estão no registro (mesmo id e data), grava ordenado por data e devolve quantos entraram.
  - `main(argv)` com os subcomandos `pacote` (padrões: `--dias 14`, `--inicio` = amanhã) e `confirmar <pasta>`.

- [ ] **Step 1: Write the failing tests**

```python
def test_pacote_cria_pastas_e_agenda(self):  # fotografar falso grava bytes; dias=2 -> 2 pastas com 1.jpg,2.jpg,3.jpg,legenda.txt; agenda com 2 linhas
def test_pacote_nao_mexe_no_registro(self):  # instagram-postados.json igual depois de montar_pacote
def test_confirmar_grava(self):              # agenda com 2 dias -> registro com 2 itens, devolve 2
def test_confirmar_duas_vezes(self):         # segunda chamada devolve 0, registro continua com 2
def test_sem_chrome_para_com_mensagem(self): # caminho do Chrome inexistente -> SystemExit com "Chrome não encontrado"; nenhuma pasta criada
```

(O caminho do Chrome fica numa constante `CHROME` que o teste troca.)

- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** PASS e `python3 -m unittest discover -s ferramentas/testes -t .` → OK.
- [ ] **Step 5:** Commit `Instagram: pacote de posts e confirmação`.

### Task 5: Primeiro pacote de verdade e registro

**Files:** Modify `CLAUDE.md` (Comandos, Estrutura e Situação atual); Modify `DESIGN.md` (seção curta "Posts do Instagram").

- [ ] **Step 1:** `python3 -m ferramentas.posts_instagram pacote --dias 14` → pasta em `rascunhos/instagram/`.
- [ ] **Step 2:** Olhar as 42 imagens (folha de contato) e corrigir: texto vazando, foto cortada mal, contraste. Ajuste visual que muda HTML volta à Tarefa 3 com teste quando for regra (ex.: tamanho de título).
- [ ] **Step 3:** Mostrar ao dono 2 ou 3 dias como exemplo e o `agenda.txt`; aplicar o que ele pedir.
- [ ] **Step 4:** Registrar no `CLAUDE.md` e no `DESIGN.md`; commit `Instagram: primeiro pacote e registro` e `git push`.
- [ ] **Step 5:** Só depois que o dono disser que agendou: `python3 -m ferramentas.posts_instagram confirmar rascunhos/instagram/<data>`, commit do registro e `git push`.
