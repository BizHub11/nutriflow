# NutriFlow — app focado em receitas, com inclusão via conversa

Data: 29/11/2026 · Status: aguardando aprovação

## Intenção
O NutriFlow existe para dar **acesso fácil e à mão a receitas saudáveis e fitness**. As receitas são o
carro-chefe. O dono do app quer **acrescentar receitas com facilidade**: ele manda um link (YouTube ou
blog) na conversa com o Claude, e o Claude extrai todas as informações e cria uma **foto realista e
profissional** da receita. Tudo com **custo mínimo**.

## Objetivos
1. App enxuto, só de receitas: encontrar uma receita rápido (busca + filtros) e conseguir prepará-la
   (ingredientes com medidas, passos, tempo).
2. Uma única fonte de dados para as receitas, num formato que o Claude consegue editar com segurança.
3. Um fluxo repetível de "link → receita publicada", guardado no projeto como o comando `/nova-receita`.
4. Fotos geradas no Cloudflare Workers AI (FLUX Schnell, gratuito) seguindo um padrão de estilo fixo.
5. Publicação no Cloudflare Pages (gratuito), com cada receita nova no ar em cerca de 1 minuto.
6. Corrigir o catálogo atual: as 129 receitas importadas têm nutrientes genéricos e passos-modelo.

## Fora do escopo
- Planejador de 3 dias, Troca Saudável e Medidor (Regra das Cores): saem do app. O código antigo fica
  guardado no histórico do git, caso algum volte.
- Login, contas de usuário, favoritos sincronizados, backend, painel de administração.
- Contagem de calorias e macros.

## O que seria um fracasso (mesmo funcionando)
- Receita com **dados inventados**: quantidade, tempo ou ingrediente que a fonte não informa.
- Foto com defeito visível (letras inventadas, objetos deformados, comida irreal) publicada no app.
- A chave do Cloudflare publicada no site ou enviada para algum repositório.
- Custo mensal surgindo sem o dono saber.
- Texto copiado literalmente das fontes (direitos autorais): o conteúdo é resumido em linguagem
  própria, sempre com o link da fonte.

## Restrições
- Mac Intel com macOS 13, Python 3, Node/npm e git já instalados. Não há `yt-dlp` nem `cwebp`.
- Sem custo fixo. A cota gratuita do Workers AI comporta cerca de 200 fotos por dia.
- O Claude não assiste a vídeos: no YouTube, usa só a descrição e a transcrição/legenda.
- O site é estático (HTML, CSS e JS puro), sem etapa de build.

## Caminhos considerados
| Caminho | Como funciona | Por que sim / não |
|---|---|---|
| **A. Pela conversa (escolhido)** | O dono cola o link, o Claude extrai, gera as fotos, o dono escolhe, o Claude publica. | Custo zero de infraestrutura e é exatamente o fluxo pedido. Exige abrir o Claude para cadastrar. |
| B. Painel de administração no app | Formulário no app chama uma API de IA. | Precisa de servidor, login e API paga por receita. Vai contra o custo baixo. |
| C. Planilha como base | Google Sheets/Notion alimenta o app. | A extração continuaria com o Claude, e a planilha vira mais uma peça para sincronizar. |

Gerador de fotos: o teste comparativo (pasta `teste-fotos/`) mostrou que o Cloudflare FLUX Schnell,
com o padrão de estilo reforçado e 2 opções por receita, sempre entregou pelo menos uma foto boa.
O Google (Gemini Flash Lite Image, ~US$ 0,034 por foto) fica como alternativa paga para casos
específicos. O gerador é trocável por configuração.

Hospedagem: Cloudflare Pages, decidido pelo dono. O Manus deixa de ser usado.

## Desenho

### Estrutura de pastas
```
nutriflow/
  site/                      ← só isto é publicado
    index.html
    styles.css
    app.js
    dados/receitas.json      ← fonte única das receitas
    fotos/<id>.jpg           ← uma foto por receita
    marca/                   ← logos
  ferramentas/
    gerar_foto.py            ← gera N opções de foto para uma receita
    validar.py               ← confere receitas.json e as fotos
    estilo-fotos.md          ← padrão visual
  .claude/skills/nova-receita/SKILL.md   ← o passo a passo do /nova-receita
  .env                       ← chaves (nunca publicado, nunca no git)
  .gitignore
  README.md
```
Separar `site/` do resto garante que `.env`, ferramentas e rascunhos nunca vão para o ar.

### Formato de uma receita (`site/dados/receitas.json`, uma lista)
```json
{
  "id": "file-de-tilapia-empanado",
  "titulo": "Filé de Tilápia Empanado",
  "categoria": "salgadas",            // salgadas | doces
  "momento": "almoço/jantar",         // café | almoço/jantar | lanche | pré/pós-treino
  "tempoTotal": 25,                   // minutos, inteiro
  "tempoAtivo": 10,
  "rendimento": "2 porções",
  "nutrientes": ["Proteína magra", "Ômega-3", "Fibras da aveia"],
  "ingredientes": ["4 filés de tilápia", "..."],
  "utensilios": ["Assadeira", "..."],
  "antesDeComecar": "...",
  "calor": "Forno a 200 °C por 15 min",   // ou "Não vai ao fogo"
  "passos": ["...", "..."],               // modo de preparo completo
  "resumo": ["...", "...", "..."],         // até 3 passos curtos para o card
  "substituicoes": "...",
  "fonte": { "nome": "Receiteria", "url": "https://..." },
  "foto": "fotos/file-de-tilapia-empanado.jpg",
  "descricaoFoto": "Two golden oven-baked tilapia fillets ...",  // em inglês, para regerar a foto
  "adicionadaEm": "2026-11-29"
}
```
Campos que a fonte não informar ficam vazios. Nunca são inventados. `fonte` é opcional: as receitas
antigas que não têm fonte registrada ficam com `null`, e o app simplesmente não mostra o link.

### O app
- **Uma tela só, a de receitas.** Topo com a logo, depois busca, abas Salgadas/Doces, filtros de tempo
  e momento, contagem de resultados e a lista de cards. O menu inferior sai, porque sobra uma seção só.
- **Busca** por nome ou ingrediente ("banana", "frango"), sem diferenciar acentos e maiúsculas.
- **Card:** foto, título, tempo total, momento e até 3 nutrientes.
- **Ao tocar num card, abre a receita completa** com endereço próprio (`#receita/<id>`), para poder
  compartilhar o link no WhatsApp. O botão voltar do celular retorna à lista. A tela da receita mostra
  foto grande, rendimento, tempos, ingredientes, utensílios, antes de começar, calor, passos,
  substituições e o link da fonte.
- **Visual:** mantém a identidade atual (cores, logo, tipografia). O Tailwind via CDN sai, porque só
  2 classes o usam; elas passam para o `styles.css`. As fontes carregadas passam a ser as mesmas que
  o CSS declara.
- O hero de abertura fica mais curto, para a lista aparecer logo no celular.

### Migração dos dados atuais
1. Juntar as 3 fontes atuais (24 receitas em `app.js`, `recipe-details.json`, 129 em
   `extended-recipes.json`) em `site/dados/receitas.json` no formato acima, com `id` único.
2. Copiar cada foto atual para `site/fotos/<id>.jpg` (ou `.webp`, mantendo o formato que já existe).
3. **Revisão editorial das 129 receitas importadas:** o Claude reescreve `nutrientes` (a partir dos
   ingredientes reais) e `resumo` (a partir do modo de preparo detalhado que já existe), substituindo
   os textos-modelo. Ingredientes e passos detalhados não mudam de sentido.
4. Corrigir o caso conhecido: "Salada de atum com feijão-fradinho" usa a foto do bowl de grão-de-bico
   e ganha uma foto própria.
5. Rodar `validar.py`: todos os campos obrigatórios presentes, `id` único, foto existente, tempos
   numéricos coerentes (tempoAtivo ≤ tempoTotal), categoria e momento válidos.

### Fluxo `/nova-receita`
1. O dono cola um ou mais links.
2. O Claude lê a fonte:
   - **Blog:** o texto da página, de preferência os dados estruturados de receita (JSON-LD `Recipe`)
     quando existirem.
   - **YouTube:** a descrição do vídeo e, se houver, a transcrição/legenda. Se a descrição não
     bastar, o Claude propõe instalar o `yt-dlp` (gratuito, via `pip`) para baixar só a legenda,
     nunca o vídeo, e só instala com o OK do dono.
   - Se a fonte não trouxer uma receita confirmável (sem ingredientes ou sem preparo), o Claude avisa
     e não cadastra.
3. Monta a receita no formato acima, em português e em linguagem própria, e escreve a `descricaoFoto`
   em inglês. Antes de publicar, confere se já existe receita parecida (título ou fonte iguais).
4. Gera 3 opções de foto com `ferramentas/gerar_foto.py`, olha cada uma e descarta as com defeito
   visível. Mostra ao dono as aprovadas, junto com um resumo da receita (título, categoria, momento,
   tempo, ingredientes).
5. O dono escolhe a foto e aprova ou corrige o texto.
6. O Claude redimensiona a foto (largura de 1200 px, JPEG de qualidade ~80, com o `sips` do macOS),
   salva em `site/fotos/`, adiciona a receita ao JSON, roda `validar.py`, confere no navegador e
   publica.
7. Faz commit no git com a mensagem "Receita: <título>".

### Publicação (Cloudflare Pages)
- Projeto Pages criado uma vez, publicando a pasta `site/` com `npx wrangler pages deploy site`.
- Usa um token do Cloudflare com permissão de Pages, guardado no `.env` (o token de Workers AI
  atual pode ganhar essa permissão, ou o dono cria um novo).
- O dono decide se quer um domínio próprio depois; até lá, o endereço é `<projeto>.pages.dev`.

### Organização e segurança
- `git init` no projeto, com `.gitignore` cobrindo `.env`, `teste-fotos/resultado/` e arquivos do
  sistema.
- O token atual do Cloudflare apareceu na conversa: o dono gera um novo antes da publicação.
- `README.md` curto: o que é o app, como rodar localmente, como adicionar receita e como publicar.

## Decisões deixadas para quem construir
- Detalhes visuais da tela da receita e da busca, dentro da identidade atual.
- Algoritmo exato da busca (ex.: palavras inteiras ou parciais).
- Quantas tentativas fazer quando o Cloudflare falhar, e as mensagens de erro das ferramentas.
- Se as fotos atuais em `.webp` ficam como estão ou são convertidas.

- Nome do projeto no Pages (`nutriflow`, ou variação se o endereço já estiver ocupado).
- Endereços antigos com `#descomplica`, `#troca` etc. simplesmente abrem a lista.

## Não incluído agora (pode virar um próximo trabalho)
- Revisar ou regerar as fotos das 129 receitas importadas. Elas continuam como estão; o
  `validar.py` só confere se existem.

## Decisões tomadas pelo Claude (para o dono conferir)
- Tirar o menu inferior e o hero longo.
- Receita abre em tela própria com link compartilhável, em vez de expandir dentro do card.
- Incluir a busca por nome e ingrediente.
- Revisão editorial das 129 receitas importadas faz parte deste trabalho.
- 3 opções de foto por receita nova.
