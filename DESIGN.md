# NutriFlow — identidade visual "Feira"

Escolhida pelo dono em 01/12/2026. Objetivo: app moderno, ligado à nutrição, que **abra o apetite** de quem lê. Fonte da verdade do código: `site/styles.css` (variáveis em `:root`).

## Ideia
Banca de feira: o vermelho do tomate e o amarelo da manga despertam a fome; o verde da couve lembra que é saudável. Fundo branco limpo para as fotos dos pratos brilharem. Títulos grossos e "suculentos".

## Cores
| Nome | Hex | Uso |
|---|---|---|
| Tomate | `#d62b21` | Marca, abertura (bloco), aba selecionada, números dos passos, marcadores de lista |
| Manga | `#ffb000` | Filtro selecionado, selo de tempo nos cartões |
| Creme de manga | `#fff1c7` | Bloco "Em resumo", ficha (tempos), avisos, tela vazia |
| Couve | `#17803d` | "flow" da marca, onda da folha, botões de ação, link da fonte, foco do teclado |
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
- Desenho vetorial inline no `site/index.html` (`.marca-folha` + `.marca-nome`): folha tomate com nervura branca e onda verde-couve; texto "nutri" tomate + "flow" couve em Bricolage 800.
- Ícones: `site/favicon.svg` (principal), `site/favicon.png` (64 px) e `site/marca/icone.png` (180 px, tela inicial do iPhone).
- Arquivos antigos em `site/marca/*.webp|png` não são mais usados.

## Formas e layout
- Pílula (`999px`) em todos os botões, abas, chips e selos. Blocos com raio 28px; fotos com raio 20px.
- Topo branco fixo com linha fina; abertura em bloco tomate (no celular encosta nas bordas, a partir de 768px ganha cantos).
- Sem sombras; profundidade vem dos blocos de cor.
- Página da receita: "Em resumo" largura toda; no computador (≥1100px) duas colunas independentes — Ingredientes/Utensílios à esquerda (fixa ao rolar, `top: 90px`), demais seções à direita. Celular: tudo empilhado.

## Ao mudar o visual
Atualize este arquivo e o `CLAUDE.md`. Ao trocar CSS/JS, suba o `?v=N` em `site/index.html` (e no import de `app.js`) para o navegador não usar versão antiga.
