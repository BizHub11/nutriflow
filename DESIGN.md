# FitCulinary — identidade visual "Feira"

Escolhida pelo dono em 01/12/2026. Objetivo: app moderno, ligado à nutrição, que **abra o apetite** de quem lê. Fonte da verdade do código: `site/styles.css` (variáveis em `:root`).

## Ideia
Banca de feira: o vermelho do tomate e o amarelo da manga despertam a fome; o verde da couve lembra que é saudável. Fundo branco limpo para as fotos dos pratos brilharem. Títulos grossos e "suculentos".

## Cores
| Nome | Hex | Uso |
|---|---|---|
| Tomate | `#d62b21` | Marca, abertura (bloco), aba selecionada, números dos passos, marcadores de lista |
| Manga | `#ffb000` | Filtro selecionado, selo de tempo nos cartões |
| Creme de manga | `#fff1c7` | Bloco "Em resumo", ficha (tempos), avisos, tela vazia |
| Couve | `#17803d` | "culinary" da marca, onda da folha, botões de ação, link da fonte, foco do teclado |
| Couve claro | `#e7f4ea` | Etiquetas de nutrientes, bloco "Dica" |
| Tinta | `#1d1512` | Texto principal, rodapé |
| Apoio | `#6a4a3c` | Texto secundário (momento, rótulos, contagem, notas) |
| Linha | `#f0e3dc` | Bordas finas de seções, abas e chips |

Branco sobre tomate tem contraste ≥ 5:1 (ok para texto). Não usar texto branco sobre manga.

## Fontes (Google Fonts)
- **Bricolage Grotesque** 700–800: marca, títulos (abertura, receita, seções, cartões), abas, números da ficha. Espaçamento negativo (−0,03 a −0,045em).
- **Figtree** 400–700: todo o texto corrido, rótulos e botões.
- Sem maiúsculas forçadas em rótulos; sem fonte mono.

## Marca
- Desenho vetorial inline no `site/index.html` (`.marca-folha` + `.marca-nome`): folha tomate com nervura branca e onda verde-couve; texto "fit" tomate + "culinary" couve em Bricolage 800 (até 08/12/2026 era "nutri" + "flow"; a marca mudou de NutriFlow para FitCulinary).
- Ícones (folha tomate + onda couve, traços engrossados para tamanho pequeno): `site/favicon.svg` (navegadores modernos), `site/favicon.ico` (16/32/48 px, Safari e antigos), `site/favicon.png` (32 px) e `site/marca/icone.png` (180 px com fundo branco, tela inicial do iPhone). Gerados por `python3 -m ferramentas.gerar_icones`; ao mudar o desenho, atualize o SVG e os pontos no script, e suba o `?v=` dos ícones no `index.html`.
- Arquivos antigos em `site/marca/` (`*.webp` e `Logo_NutriFlow_com_Folha_e_Ondas-removebg-preview.png`) não são mais usados.

## Formas e layout
- Pílula (`999px`) em todos os botões, abas, chips e selos. Blocos com raio 28px; fotos com raio 20px.
- Topo branco fixo com linha fina; abertura em bloco tomate (no celular encosta nas bordas, a partir de 768px ganha cantos).
- Sem sombras; profundidade vem dos blocos de cor.
- Página da receita: "Em resumo" largura toda; no computador (≥1100px) duas colunas independentes — Ingredientes/Utensílios à esquerda (fixa ao rolar, `top: 90px`), demais seções à direita. Celular: tudo empilhado.

## Porta de acesso (telas de venda, 08/12/2026)
- **Selo de cadeado:** nos cartões da vitrine sem amostra, canto de cima da foto, pílula tinta com texto branco "🔒 Completo" (o selo de tempo manga fica embaixo). A foto fica levemente dessaturada.
- **Tela trancada:** mesma página da receita (foto, título, tempo, nutrientes, "Em resumo"), com um bloco creme de manga (raio 28px) com "Receita completa no FitCulinary" e dois botões: "Liberar acesso" (verde-couve, só aparece com `CONFIG.checkoutApp`) e "Já comprei, entrar" (contorno tinta).
- **Tela de entrar:** caixa creme de manga, largura máx. 520px, campos em pílula com borda tinta (foco couve), código em Bricolage 800 com letras espaçadas; erros em caixa branca com borda tomate; "Enviar o código de novo" fica desligado por 60 s.
- **Topo:** "Entrar" (pílula com contorno) ou menu com o e-mail e "Sair". Só aparecem com a venda ligada.
- **Faixa de renovação:** creme de manga, abaixo do topo, texto central "Seu acesso vence em DD/MM. Renovar" (link tomate), a partir de 15 dias antes.
- **Privacidade:** `site/privacidade.html`, coluna de texto de 720px, título Bricolage; link no rodapé.

- **Foco do teclado (10/12/2026):** moldura couve só em botões, links e campos. Títulos que recebem foco ao abrir uma tela (`tabindex="-1"`, para o leitor de tela anunciar a tela) ficam sem moldura.

## Ao mudar o visual
Atualize este arquivo e o `CLAUDE.md`. Ao trocar CSS/JS, suba o `?v=N` em `site/index.html` (e no import de `app.js`) para o navegador não usar versão antiga.

## Cardápio Semanal (10/12/2026)
- Link "Cardápio Semanal" no topo, em pílula manga-claro (manga cheio quando aberto ou ao passar o mouse); no celular estreito vira só "Cardápio".
- Tela própria (`#cardapio`): título grande como o da receita; abas das semanas no estilo das abas Salgadas/Doces (tomate na ativa).
- "Domingo de preparo" (bloco manga-claro) e "Lista de compras" (bloco com borda) abrem e fecham, com "+"/"–" em tomate.
- Cada dia é um bloco com borda e o nome do dia em verde-couve; refeições em duas colunas (momento em tom de apoio, nome da receita sublinhado em tomate, nota em itálico). 1 coluna no celular, 2 no tablet, 3 no computador.
- Quem não tem acesso vê o bloco creme da tela trancada (mesmo da receita trancada) e o dia de exemplo num bloco com borda.

## Posts do Instagram (14/12/2026)
Carrossel 1080×1350 (`ferramentas/posts_instagram.py`), sempre 3 imagens:
1. **Capa:** foto da receita cobrindo tudo, emblema redondo branco com o grão no canto de cima, faixa tomate embaixo com selo manga do tempo e o título em Bricolage Grotesque 800 (88/72/58 px conforme o tamanho do título).
2. **Ingredientes:** fundo branco, título tomate, nome da receita em apoio, lista com bolinhas tomate (até 12 itens; até 7 itens usam letra maior), selos manga de tempo e rendimento e a marca no rodapé.
3. **Fechamento:** fundo creme; amostras mostram "Em resumo" com passos numerados em círculos tomate; as outras dizem "Modo de preparo completo no app FitCulinary"; botão couve "Link na bio" e a marca no rodapé.
