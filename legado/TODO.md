# NutriFlow — entregas

## Dashboard “Descomplica”
- [x] Alternar entre categorias Salgadas e Doces.
- [x] Aplicar filtros combináveis por tempo (Menos de 10 min / Menos de 20 min / Menos de 30 min / Mais de 30 min) e momento do dia (Café, Almoço/Jantar, Lanche, Pré/Pós-Treino).
- [x] Exibir cards com imagem/placeholder, tempo, Supernutrientes, preparo em até 3 passos e Substituições Inteligentes.

## Troca Saudável
- [x] Campo interativo aceitar ultraprocessados e hábitos comuns.
- [x] Retornar alternativa nutritiva em menos de 5 minutos e benefício imediato da troca.

## Regra das Cores
- [x] Selecionar Verdes escuros, Proteínas, Grãos/Fibras e Frutas/Castanhas.
- [x] Gerar pontuação de Densidade Nutritiva sem contar calorias.
- [x] Mostrar feedback positivo contextual.

## Planejador Express
- [x] Sugerir menu simples de 3 dias alternando receitas salgadas e doces.
- [x] Gerar lista de compras enxuta e unificada a partir do menu.

## Entrega técnica
- [x] Interface mobile-first, responsiva e com navegação inferior.
- [x] Dados mockados organizados em JavaScript puro, sem backend complexo.
- [x] Preview funcional em navegador e manifesto de rotas válido.

## Expansão editorial do catálogo
- [x] Extrair e resumir receitas culinárias confirmáveis das fontes fornecidas, equilibrando as categorias Salgadas e Doces.
- [x] Exibir a fonte original clicável nos novos cards e registrar fontes analisadas sem receita estruturada.

## Guias completos e fotografia editorial
- [x] Todas as 24 receitas têm ingredientes com medidas, rendimento, utensílios, preparo prévio, sequência detalhada e parâmetros de forno/calor em `recipe-details.json`.
- [x] O botão “Como fazer” foi ampliado para “Guia completo”, com ficha técnica expansível dentro de cada card.
- [x] Cada receita recebeu uma imagem editorial individual vinculada ao card; os assets gerados são servidos pelo armazenamento gerenciado.

## Atualização visual baseada no modelo anexado
- [x] Aplicar sistema de alto contraste com faixas pretas e brancas, azul-violeta de destaque e tipografia sans-serif editorial.
- [x] Converter CTAs, filtros e navegação para linguagem de pílulas, com cards de 20px e inputs de 12px.
- [x] Preservar o fluxo mobile-first, os guias completos, fontes clicáveis, Troca Saudável, Medidor e Planejador.

## Correção de assets e melhoria das telas utilitárias
- [x] Persistir localmente as imagens profissionais válidas em `recipes/` para que funcionem no Preview e no domínio publicado, sem depender de `/manus-storage/`.
- [x] Remover referências a assets que eram páginas de falha, mantendo fallback visual seguro sem “Image generation failed”.
- [x] Troca Saudável: adicionar instrução de uso, ação para copiar a troca e atalho funcional para voltar às receitas.
- [x] Medidor: adicionar instrução contextual, contador de grupos selecionados e ação para limpar a refeição.
- [x] 3 Dias: tornar os dias clicáveis para abrir a receita correspondente, permitir marcar itens já disponíveis e manter cópia da lista.

## Capa fotográfica da primeira dobra
- [x] Aplicar uma imagem de prato saudável como fundo panorâmico do hero, com overlay escuro para manter a legibilidade do conteúdo.
- [x] Usar foto local persistida como fallback imediato enquanto a nova capa editorial gerenciada é finalizada.

## Fotografia profissional em todos os cards
- [x] Gerar imagens culinárias realistas específicas para os 11 cards que ainda não tinham foto.
- [x] Associar os 24 cards do catálogo a uma imagem, sem usar ícones de alimentos como fallback.
- [x] Ajustar o estado de erro para não substituir fotos por emojis.

## Persistência final das fotos culinárias
- [x] Baixar e validar os 10 assets gerados que estavam prontos em formato WebP.
- [x] Persistir os assets dentro de `recipes/` para não depender do armazenamento assíncrono no domínio publicado.
- [x] Garantir 24 referências locais válidas; o card de salada de atum mantém uma fotografia profissional local enquanto seu novo asset específico não está disponível.

## Ajuste de legibilidade no desktop
- [x] Na versão Desktop, deixar a tipografia mais adequada e ajustar os tamanhos das fontes um pouco maiores para melhorar a visibilidade e a experiência do usuário.
- [x] Retirar os ícones dos botões "Salgados" e "Doces", deixando apenas o texto.

## Reforço tipográfico desktop
- [x] Aumentar de forma mais perceptível a escala dos textos do desktop em títulos, filtros, categorias, cards, botões, telas utilitárias e navegação, preservando os breakpoints mobile.

## Simplificação da navegação
- [x] Retirar a função "Medidor" do menu principal, mantendo as demais opções de navegação.

## Correção do menu mobile
- [x] Centralizar o menu no rodapé do app em telas de celular, evitando que a transformação horizontal desloque parte do componente para fora da tela.

## Atualização da logomarca
- [x] Substituir a marca anterior pela imagem de logo NutriFlow fornecida, com ajuste responsivo no cabeçalho desktop e mobile.
- [x] Remover o fundo quadriculado embutido na imagem para integrar a logomarca ao cabeçalho escuro.
- [x] Recolorir a palavra "Nutri" para branco e remover o destaque arredondado, mantendo a logomarca transparente sobre o fundo preto.
- [x] Substituir pela nova logo anexada e fazer o retângulo preto do header ocupar toda a largura útil do app, sem faixas brancas laterais.
- [x] Preservar o preenchimento branco de "Nutri" na nova imagem transparente, evitando que a remoção do quadriculado apague o texto.
- [x] Refinar a máscara da imagem para manter o preenchimento branco e a sombra original de "Nutri" na renderização final.
- [x] Estreitar a máscara do texto para remover resíduos visuais do quadriculado ao redor da palavra "Nutri".
- [x] Substituir a logo processada pela nova imagem PNG transparente fornecida pelo usuário, mantendo o header preto em largura total.

## Simplificação do cabeçalho
- [x] Remover temporariamente os controles de ajuda e perfil do cabeçalho, mantendo apenas a logomarca.

## Ampliação do filtro e catálogo de receitas
- [x] Incorporar ao app as receitas salgadas e doces catalogadas no arquivo anexado, preservando categoria, momento, tempo, ingredientes e utensílios.
- [x] Atualizar o filtro de tempo para oferecer também a opção de receitas de até 30 minutos.
- [x] Manter a contagem de resultados, os filtros de categoria/momento e a abertura das fichas técnicas funcionando com o catálogo ampliado.

## Auditoria de tempos e imagens do catálogo
- [x] Corrigir o cálculo que confundia temperaturas em °C com minutos, mantendo os tempos reais de forno, fogão, geladeira e congelador.
- [x] Exibir separadamente preparo ativo e tempo total nas fichas e filtrar receitas com tempo total acima de 30 minutos.
- [x] Substituir o texto “foto em processamento” por um fallback visual neutro nos cards sem imagem.

## Confiabilidade das imagens e proporção do menu
- [x] Impedir que URLs assíncronas em estado “Generating” ou “Image generation failed” sejam exibidas nos cards, usando imagens locais estáveis com fallback automático.
- [x] Ajustar altura, largura, espaçamento, tipografia e tamanho dos ícones do menu inferior para manter proporção e centralização em desktop e mobile.

## Correção definitiva de imagens e menu
- [x] Remover todas as referências `/manus-storage/async-images/` do catálogo e do hero, substituindo-as por assets locais que carregam de forma determinística.
- [x] Reduzir e equilibrar altura, largura, espaçamento e escala dos ícones/textos da navegação inferior em desktop e mobile.

## Centralização definitiva do menu inferior
- [x] Fixar o menu no centro inferior do viewport com largura controlada, margem inferior segura e transformação horizontal de 50%.

## Restauração das fotos individuais
- [x] Restaurar as referências originais de imagem de cada receita, evitando que todos os cards usem o mesmo fallback.
- [x] Manter os fallbacks locais somente para receitas sem foto ou para erros reais de carregamento.

## Imagens locais persistentes para o catálogo
- [x] Remover da renderização as URLs assíncronas que exibiam “Generating image” mesmo com resposta HTTP válida.
- [x] Materializar uma imagem local persistente para cada uma das 129 receitas, com referências distintas e fallback local para qualquer erro de carregamento.
