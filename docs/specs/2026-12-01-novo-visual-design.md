# Novo visual do NutriFlow — desenho (aprovado em 01/12/2026)

## Por quê
O dono quer atualizar o visual a partir de um design.md (estilo editorial preto e branco com blocos pastel) e corrigir as caixas desalinhadas na página da receita.

## Problemas encontrados
- No computador, `.receita-corpo` usa grade de 2 colunas com colunas fixas por seção: a coluna da direita começa uma linha abaixo, deixando buraco ao lado de "Em resumo" e espaços desiguais.
- 129 receitas têm `rendimento: "Consulte as quantidades da ficha técnica anexada."` (sobra do app antigo; não há ficha).

## Abordagens consideradas
1. **Duas colunas independentes (escolhida):** cada seção diz a que coluna pertence (`topo`, `lado`, `principal`); o app monta dois blocos que descem sem buracos.
2. CSS `grid-auto-flow: dense` / `masonry`: menos código, mas a ordem visual fica imprevisível e `masonry` não tem suporte geral.
3. Uma coluna só no computador: alinhado, mas desperdiça a largura.

## Desenho
- **Estilo**, não marca: nenhum nome/logo da Figma. Fontes substitutas gratuitas: **Inter** (títulos e texto) e **JetBrains Mono** (etiquetas em maiúsculas).
- **Monocromático:** preto `#000` e branco; sem azul/verde. Selecionado = fundo preto. Texto sempre preto; hierarquia por peso, não por cinza.
- **Pílulas:** todos os botões, abas e filtros com raio 50px.
- **Blocos pastel** (raio 24px, padding 48px; no celular, sangram até a borda sem cantos): abertura da lista em **limão** `#e4f222`-ish suave; na receita, "Em resumo" em limão e "Dica" em lilás. Nunca dois na mesma tela por intenção de composição.
- **Cartões:** borda fina `#e6e6e6`, sem sombra, foto com raio 8px; selo de tempo e momento em mono maiúsculo.
- **Receita no computador:** "Em resumo" largura toda; abaixo, coluna esquerda estreita (Ingredientes, Utensílios, fixa ao rolar) e coluna direita (Antes de começar, Forno / calor, Modo de preparo, Substituições, Dica). Celular: tudo empilhado na ordem de hoje.
- **Rendimento:** a frase-modelo vira `""` nas 129 receitas (regra: não inventar); a ficha já esconde Rendimento vazio. O validador passa a recusar "ficha técnica anexada".

## Fica com o construtor
Tons exatos dos pastéis (contraste AA com texto preto), tamanhos de título no celular.
