# Robô do Instagram — desenho

Aprovado pelo dono em 16/12/2026 ("Aprovo, pode seguir"). Muda uma decisão do desenho de 14/12
(`2026-12-14-posts-instagram-design.md`): lá a publicação automática tinha ficado para depois.

## Por quê
O dono quer que os posts diários do @fitculinary.app saiam sozinhos, sem agendar à mão no
Meta Business Suite a cada 14 dias. O conteúdo continua o mesmo: o pacote de 14 dias feito por
`ferramentas/posts_instagram.py` e aprovado pelo dono.

## Objetivos
- Todo dia às 12:00 (Brasília) o post do dia sai sozinho: carrossel de 3 imagens, legenda e o
  selo oficial "Informações de IA" do Instagram.
- O dono só aprova o pacote. Nada de agendar nem de rodar `confirmar`.
- Se algo der errado, o dono fica sabendo por e-mail, com o motivo em português simples.
- Funciona com o Mac desligado e sem custo.

## Anti-objetivos
- Nada é publicado sem passar pelo OK do dono no pacote.
- Nunca postar duas vezes o mesmo dia (melhor perder um dia do que repetir).
- A chave do Instagram nunca aparece no chat, no git ou na tela.
- Não mexer no site nem no banco das vendas: o robô é separado.

## Caminhos considerados
1. **Robô no Cloudflare, com horário marcado (escolhido pelo dono).** Gratuito, roda com o Mac
   desligado, na conta onde o site já está; o aviso por e-mail usa o Resend que já existe.
2. **Robô no Mac.** Só posta se o Mac estiver ligado ao meio-dia. Frágil.
3. **Ferramenta paga (Buffer, mLabs).** Custo mensal e o dono continua subindo posts à mão.

## Como funciona (o que o dono vê)
1. A cada 14 dias o Claude roda `posts_instagram pacote`, o dono confere e aprova.
2. O Claude roda `posts_instagram enviar rascunhos/instagram/<data>`: as imagens e as legendas
   vão para a fila do robô e as receitas entram em `dados/instagram-postados.json` (o mesmo que o
   `confirmar` fazia). Dias de hoje para trás são pulados, com aviso.
3. Todo dia às 12:00 o robô publica o post daquele dia. Se falhar, tenta de novo às 12:30.
   Se falhar de novo, manda e-mail para contato@fitculinary.com.br com o motivo.
4. Quando a fila tiver só 3 dias pela frente, o robô manda um e-mail: "hora do próximo pacote".
5. `posts_instagram situacao` mostra a fila (o que saiu, o que falta, erros).
   `posts_instagram pausar` / `retomar` param e voltam a postar.

## Uma vez só, pelo dono
1. Conferir que o Instagram é conta profissional (Comercial ou Criador de conteúdo).
2. Criar um app no painel de desenvolvedores da Meta (developers.facebook.com), com o produto
   "Instagram" → "Configuração da API com login do Instagram", adicionar a conta @fitculinary.app e
   gerar a chave (token). O app fica em modo de desenvolvimento: para postar só na própria conta
   não precisa de aprovação da Meta.
3. Rodar no Terminal `python3 -m ferramentas.posts_instagram chave` e colar a chave quando pedir
   (não aparece na tela). O Claude guia clique a clique.
4. Se o token do Cloudflare não tiver permissão de Workers e KV, adicionar no painel (o Claude avisa).

## Decisões técnicas (do Claude)
- **Um Worker separado** (`fitculinary-robo-instagram`), na pasta `robo/` com o próprio
  `wrangler.toml`, sem tocar no projeto Pages. Horários em UTC: `0 15 * * *` (12:00) e
  `30 15 * * *` (12:30). O Brasil não tem horário de verão desde 2019.
- **Tudo guardado num KV** (`ROBO`), sem banco novo:
  - `fila`: lista JSON de posts `{data, id, titulo, legenda, imagens: [chaves], estado, tentativas,
    container, midia, erro}`; `estado` é `esperando`, `publicado` ou `falhou`.
  - `img/<data>-<n>.jpg`: as imagens (menos de 500 KB cada), com validade de 30 dias depois do dia do
    post, para o KV se limpar sozinho.
  - `chave`: `{token, usuario, renovadaEm}`; `pausado`; `avisos` (para não repetir e-mails).
- **Imagens públicas**: o Worker serve `GET /img/<chave>.jpg` direto do KV; o Instagram busca de lá.
  Qualquer outro endereço dá 404. As imagens são as que vão ao ar de qualquer jeito.
- **Publicação** (API do Instagram com login do Instagram, `graph.instagram.com`): um contêiner por
  imagem (`is_carousel_item`), um contêiner de carrossel (`media_type=CAROUSEL`, `children`,
  `caption`, `is_ai_generated=true`), espera ficar `FINISHED` e chama `media_publish`.
- **Sem post duplicado**: o id do contêiner do carrossel é gravado na fila antes do `media_publish`.
  Na nova tentativa, se o contêiner já estiver `PUBLISHED`, só marca `publicado`.
- **Só o dia de hoje**: o robô publica apenas o post com a data de hoje (Brasília). Dia que passou
  sem sair fica `falhou` e entra no e-mail; não é publicado atrasado.
- **Renovação da chave**: no horário das 12:00, se a última renovação tiver mais de 7 dias, chama
  `refresh_access_token` e grava a nova. Se falhar, e-mail. A chave dura 60 dias a cada renovação.
- **E-mail**: Resend, de `robo@fitculinary.com.br` para `contato@fitculinary.com.br`. Secret
  `RESEND_API_KEY` no Worker (enviado por script, sem exibir). Cada aviso sai uma vez por dia no máximo.
- **Do Mac para o robô**: `enviar`, `situacao`, `pausar`, `retomar` e `chave` usam o
  `wrangler kv key put/get --remote` com as chaves do `.env` lidas por `exportar-env`. Não há
  endereço de administração aberto na internet.
- **Testes**: o Worker em JS puro, testado no Node (`npm test`) com fetch e KV falsos; as partes
  novas do Python com unittest e um executor falso no lugar do wrangler.

## Fica para o construtor
- A versão da API (`v2x.0`) em uso no dia; os nomes exatos dos campos conferidos na documentação.
- Quanto esperar pelo `FINISHED` (algumas tentativas de poucos segundos).
- O texto dos e-mails, curto e sem jargão.

## Depois (fora deste trabalho)
- Postar também na página do Facebook, se o "compartilhar no Facebook" não valer para posts do robô
  (conferir no primeiro post).
- Responder comentários, Reels, horário variável.
