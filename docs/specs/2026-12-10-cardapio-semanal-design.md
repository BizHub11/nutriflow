# Cardápio Semanal — desenho

_10/12/2026. Conversa com o dono; o que é proposta do Claude está marcado como "decisão do Claude"._

## Para que serve
Quem vive na correria não tem tempo nem criatividade para pensar no que comer, ou não sabe combinar os
ingredientes. O Cardápio Semanal tira essa decisão das mãos da pessoa: ela abre o app e já sabe o que
cozinhar em cada dia da semana, com o passo a passo na mão. Comida de verdade, saudável, no espírito
fitness do app. O ganho é **praticidade** (palavras do dono).

## Metas
- Semanas **prontas, montadas com cuidado**: refeições que combinam e ingredientes que se repetem na
  semana, para não sobrar comida.
- Rotina **mista**: um preparo no domingo adianta o grosso da semana; no dia a dia, coisas rápidas.
- Tudo **dentro do app**, usando as receitas que já existem.
- Vendido como **order bump** na compra do app **e** separado, por um botão dentro do app, para quem já
  tem o app (decisão do dono).

## Fora do escopo (agora)
- Botão **"trocar esta refeição"**: vem numa atualização depois (decisão do dono). O formato dos dados
  já deve permitir isso (cada refeição sabe o seu momento do dia).
- Cardápio sorteado pelo app; ajuste de porções; contagem de calorias ou macros (as receitas não têm
  esses dados e não inventamos).
- Faixa de renovação própria do cardápio (só a do app continua existindo).

## O que não pode acontecer (anti-metas)
- Prometer dieta, emagrecimento ou resultado. O texto fala de praticidade e comida de verdade.
- Inventar dados: quantidade, tempo ou ingrediente que a receita não informa não aparece na lista de
  compras nem no roteiro.
- O cardápio ficar aberto para quem não pagou (nem por um arquivo público no site).
- Alguém pagar pelo cardápio antes de ele existir no app: o produto na Kiwify só é ligado depois que o
  cardápio estiver publicado (decisão de 09/12).

## Regras de negócio (decididas pelo dono)
- **Prazo:** 1 ano a partir da compra do cardápio (como o app hoje). Comprar de novo soma 1 ano.
  Reembolso cancela sozinho.
- **Só funciona com o app ativo.** Quem tem o cardápio ativo mas o app vencido vê a área do cardápio com
  o aviso para renovar o app (botão para o link do app), e não as semanas.
- Quem tem o app e não tem o cardápio vê a área com cadeado e o botão **"Liberar o Cardápio Semanal"**,
  que leva ao link de pagamento do cardápio na Kiwify.
- Com a venda desligada (`VENDA_LIGADA` diferente de "sim"), o cardápio abre para todos, como as receitas.

## Caminhos considerados
1. **Semanas no servidor, entregues só a quem tem acesso (escolhido).** Mesmo padrão das receitas
   completas: arquivo fora de `site/`, entregue por uma rota da API que confere login e acessos.
2. **PDF para baixar:** descartado; sai do app e pode ser repassado à vontade.
3. **Semanas abertas em `site/`:** descartado; qualquer pessoa leria sem pagar.

Sobre o conteúdo, o dono escolheu **semanas prontas** (em vez de sorteadas), com a troca de refeição
como atualização futura.

## O conteúdo
- **4 semanas** no lançamento; depois o dono pode pedir mais (decisão do Claude).
- Cada semana tem:
  1. **Título curto e uma frase** sobre a semana (ex.: "Semana do frango e dos legumes assados").
  2. **Domingo de preparo:** roteiro em passos numerados, na ordem certa da cozinha ("coloque o frango
     no forno; enquanto assa, corte os legumes…"), dizendo o que guardar na geladeira e por quantos dias.
     Prazos de conservação vêm da receita ou, quando ela não informa, de orientação geral de fonte
     confiável (ex.: Anvisa, órgãos de segurança dos alimentos), **sempre com a fonte citada no app**
     (decisão do dono em 10/12/2026). Escrito pelo Claude a partir das receitas da semana: leva o aviso de
     "organizado pelo FitCulinary", como os preparos de `origemPreparo: "nutriflow"`.
  3. **7 dias** (segunda a domingo), cada um com **café, almoço, lanche e jantar**. Cada refeição aponta
     para uma receita do app pelo `id`, com o momento do dia certo. Pode ter uma nota curta (ex.: "use o
     que sobrou do almoço"). Jantar repetindo o almoço do mesmo dia é permitido.
  4. **Lista de compras** da semana, separada por seção do mercado (hortifrúti, carnes e ovos,
     laticínios, mercearia, temperos). Cada item diz para quantas receitas serve; quantidade só quando as
     receitas informam.
- Montado pelo Claude, **aprovado pelo dono** antes de publicar (semana a semana).
- Só usa receitas que existem em `dados/receitas.json`. Repetir receita entre semanas é normal (há 28
  cafés para 28 dias).

## Como fica no app
Entrada nova **"Cardápio Semanal"** no topo do app (decisão do Claude: ao lado de "Entrar"/menu da conta),
que abre a área do cardápio (`#cardapio`).

```
Cardápio Semanal
 [Semana 1] [Semana 2] [Semana 3] [Semana 4]

 Semana do frango e dos legumes assados
 ▸ Domingo de preparo (roteiro)
 ▸ Lista de compras
 Segunda   Café: Panqueca de banana · Almoço: Frango assado com legumes
           Lanche: Bolinho de aveia · Jantar: sobra do almoço
 Terça     ...
```
- Cada refeição é um link para a receita (`#receita/<id>`); voltar retorna à semana.
- Telas por situação:
  - **Sem login:** explicação curta do cardápio, um dia de exemplo (Segunda da Semana 1, só os nomes das
    receitas), botão "Liberar o Cardápio Semanal" e "Já comprei, entrar".
  - **Com app, sem cardápio:** a mesma explicação com o botão de compra.
  - **Com cardápio, app vencido:** "Seu cardápio está ativo, mas o app venceu. Renove o app para usar." +
    botão de renovar o app.
  - **Com os dois ativos:** as semanas.
- Visual segue o `DESIGN.md` (identidade "Feira").

## Peças técnicas
- **Dados:** `dados/cardapios.json` (fora de `site/`), lista de semanas. Formato proposto:
  `{ id, titulo, resumo, preparo: [passos], dias: [{ dia, refeicoes: [{ momento, receita, nota? }] }],
  compras: [{ secao, itens: [texto] }] }`, com `momento` em café | almoço | lanche | jantar. O formato
  exato fica com o construtor.
- **Validação:** `ferramentas/validar.py` passa a conferir o cardápio: toda receita citada existe;
  7 dias com as 4 refeições; café aponta para receita de café, almoço e jantar para almoço/jantar,
  lanche para lanche ou pré/pós-treino (decisão do Claude); nenhuma seção vazia.
- **API:** `GET /api/cardapio`:
  - venda desligada → devolve o cardápio;
  - sem login → 401; app inativo → 403 com motivo "app"; cardápio inativo → 403 com motivo "cardapio";
  - os dois ativos → o cardápio. Sem cópia em cache (`private, no-store`, como hoje).
- **Exemplo da tela trancada:** o dia de exemplo (só nomes e ids) vai num arquivo público pequeno, gerado
  junto com a vitrine; nunca o cardápio inteiro.
- **Porta de acesso:** já pronta para o produto `cardapio` (banco, aviso da Kiwify com `order_bumps`,
  reembolso). Falta só o id do produto em `servidor/produtos.js`.
- **Configuração:** `CONFIG.checkoutCardapio` em `site/config.js` (link de pagamento do cardápio); vazio
  esconde o botão de compra, como já é com o app.
- **Testes** (TDD): rota da API nas 5 situações; validação do cardápio; telas decididas por lógica pura
  em `site/js/` (como `decidirTela`).

## Passos do dono (Kiwify), na ordem
1. Depois do cardápio publicado: criar o produto "Cardápio Semanal" (pagamento único, mesma entrega
   "Área de membros externa"), com o preço que o dono escolher.
2. Passar ao Claude o id do produto e o link de pagamento.
3. Ligar como order bump no produto do app.
4. Compra de conferência com o bump marcado (confirma o formato de `order_bumps`, ainda nunca visto num
   aviso real) e reembolso; depois uma compra só do cardápio por dentro do app.

## Respostas à leitura do construtor (decisões do Claude)
- **O conteúdo faz parte desta construção.** Primeiro as peças (dados, validação, API, telas) com a
  Semana 1; depois as Semanas 2 a 4, cada uma aprovada pelo dono. "Publicado" = as 4 semanas aprovadas
  e no ar; só então o produto é criado na Kiwify.
- **Receitas por refeição:** só as de `dados/receitas.json`. Café usa receitas de café; repetir receita
  entre semanas é permitido (não precisa usar cada café uma única vez). As regras da validação são erros
  (bloqueiam a publicação), não avisos.
- **Lista de compras e roteiro são escritos à mão pelo Claude** a partir das receitas e aprovados pelo
  dono; não há leitura automática dos ingredientes.
- **`order_bumps`:** a leitura já existe e tem teste; o trabalho é só o id do produto. A compra de
  conferência com o bump confirma o formato real; se vier diferente, ajusta-se `servidor/kiwify.js`
  com teste antes de vender.
- **Quem decide a tela:** o app decide pela resposta de `/api/eu` (que já traz os acessos); a rota
  `/api/cardapio` confere tudo de novo e é a única que entrega as semanas.
- **Arquivo público do dia de exemplo:** só título e id das 4 receitas da Segunda da Semana 1 (o mesmo
  que a vitrine já mostra de qualquer receita).

## O que fica com o construtor
Formato exato do JSON, nomes de funções, organização do CSS e das telas, texto exato das mensagens
(simples, em português, sem promessas de resultado).
