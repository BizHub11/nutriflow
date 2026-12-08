# Porta de acesso pago do NutriFlow — desenho

Data: 08/12/2026. Situação: rascunho, esperando aprovação do dono.

## Intenção
O dono quer vender o acesso ao NutriFlow pela **Kiwify**. Quem compra ganha acesso por **1 ano**, liberado automaticamente pelo aviso de compra da Kiwify (webhook), e entra digitando o e-mail e um código de 6 dígitos recebido por e-mail. Quem não comprou vê uma **vitrine com amostra**: todas as receitas aparecem com foto e nome, mas só 6 abrem por inteiro. As outras mostram um cadeado e o botão "Liberar acesso", que leva ao checkout da Kiwify.

O motivo: hoje o app é público e não há como cobrar por ele. O dono é sensível a custos mensais e não é programador, então a solução precisa custar perto de zero e funcionar sozinha.

## Decidido pelo dono
- **Plataforma:** Kiwify (a conta já existe).
- **Plano:** pagamento único com 1 ano de acesso a partir da compra. Pode existir outro plano no futuro, como assinatura ou plano para os EUA.
- **Vitrine:** com amostra.
- **App:** continua completo, sem separar salgadas e doces.
- **Order bump:** um **Cardápio Semanal dentro do app**, com desenho próprio depois deste. Sem promessa de dieta ou emagrecimento.
- **Versão em inglês:** fica para a fase 2. A porta precisa aceitar mais produtos sem ser refeita.
- **Construção:** tudo no Cloudflare (caminho A).

## Objetivos
1. A compra aprovada na Kiwify libera o acesso em até 1 minuto, sem ação do dono.
2. Reembolso e estorno (chargeback) desligam o acesso daquele pedido.
3. Recompra ou renovação soma 365 dias a partir do maior valor entre hoje e o vencimento atual.
4. O comprador entra com e-mail e código e continua conectado por 30 dias naquele aparelho. O acesso é reconferido no banco a cada pedido de dados.
5. O texto completo das receitas (ingredientes, utensílios, passos, dicas e demais campos) só sai do servidor para quem tem acesso válido. As 6 receitas de amostra são a exceção.
6. A partir de 15 dias antes do vencimento, o app mostra um aviso com o link de renovação. Quem venceu volta a ver a vitrine com o botão de renovar.
7. A porta aceita mais de um produto: hoje `app` (1 ano) e `cardapio` (bump, mesmo prazo). Amanhã, por exemplo, `app-en`.

## Fora do escopo (agora)
- O conteúdo e as telas do Cardápio Semanal. Aqui entra só a permissão `cardapio`, pronta para uso.
- Versão em inglês, assinatura mensal, e-mails de lembrete de vencimento e painel administrativo.
- Login com senha, Google ou Apple.

## O que não pode acontecer (anti-objetivos)
- Comprador pagar e não conseguir entrar. É o pior caso: gera reembolso e reclamação.
- Arquivo completo de receitas acessível sem login, como acontece hoje com `dados/receitas.json`.
- Chaves (token da Kiwify, chave do serviço de e-mail) no repositório, no código do navegador ou em mensagens do chat.
- Custo mensal fixo sem o dono aprovar.
- Promessas de saúde ou dieta em qualquer texto novo.

## Restrições
- Hospedagem continua no Cloudflare Pages, projeto `nutriflow`, publicado por `ferramentas/publicar.sh`. O app continua HTML, CSS e JS puro, sem etapa de build.
- O servidor usa **Pages Functions** (pasta `functions/` na raiz, publicada junto pelo `wrangler pages deploy`) e **D1**, o banco SQLite do Cloudflare, no plano grátis.
- Segredos ficam como "secrets" do projeto no Cloudflare (`wrangler pages secret put`), digitados pelo dono no Terminal, nunca no chat. Localmente ficam em `.dev.vars`, que entra no `.gitignore`.
- Seguir o padrão de segurança da skill `seguranca-construcao` e as regras do `CLAUDE.md`: TDD, `?v=N`, registro em CLAUDE.md e DESIGN.md.
- Visual segue o `DESIGN.md` (identidade Feira).

## Caminhos considerados
| Caminho | A favor | Contra | Decisão |
|---|---|---|---|
| **A. Tudo no Cloudflare:** Functions + D1 + código por e-mail próprio | Um lugar só, sem mensalidade, porta sob nosso controle | Escrever o fluxo do código com cuidado | **Escolhido** |
| B. Cloudflare + login do Supabase | Login pronto | Mais uma conta e uma chave; projeto grátis "dorme" sem uso; comprador em dois lugares | Descartado |
| Área de membros da Kiwify | Zero código | Perde o app; um link ali não protege nada | Descartado |
| Cloudflare Access | Rápido | Grátis só até 50 usuários e caro depois | Descartado |

## Como funciona

### 1. Dados (D1)
- **`acessos`**: `pedido_id` + `produto` (únicos juntos, porque o order bump pode vir no mesmo pedido), `email` (minúsculo, sem espaços), `produto` (`app` | `cardapio`), `inicio`, `vence_em`, `situacao` (`ativo` | `cancelado`), `criado_em`, `atualizado_em`.
- **`codigos`**: `email`, `codigo_hash`, `expira_em` (10 minutos), `tentativas` (no máximo 5), `criado_em`.
- **`sessoes`**: `token_hash`, `email`, `expira_em` (30 dias), `criado_em`.
- **`eventos_kiwify`**: id do evento ou do pedido mais o tipo, e o corpo recebido. Serve para ignorar avisos repetidos e para investigar problemas. Apagar depois de 90 dias.

O acesso válido a um produto é o maior `vence_em` entre as linhas `ativo` daquele e-mail e produto. A renovação cria uma nova linha (novo pedido) com `inicio = max(hoje, vence_em atual)`, o que faz a soma de 365 dias acontecer sozinha. O reembolso marca `cancelado` só a linha do pedido reembolsado.

### 2. Aviso de compra da Kiwify — `POST /api/kiwify`
- Confere a assinatura ou o token que a Kiwify envia. O formato exato deve ser confirmado na documentação e num pedido de teste antes de escrever o código. Aviso sem assinatura válida recebe 401 e não grava nada.
- Uma tabela no código liga o **id do produto Kiwify** ao produto interno (`app`, `cardapio`). Produto desconhecido é registrado em `eventos_kiwify` e responde 200, sem liberar nada.
- **Compra aprovada** cria ou mantém o acesso. **Reembolso ou chargeback** cancela o acesso. Os demais eventos (boleto gerado, recusado, abandonado) são só registrados.
- Repetir o mesmo aviso não duplica nada, porque o par `pedido_id` + `produto` é único.
- **Confirmar num pedido de teste:** se o order bump chega no mesmo aviso que o produto principal (com uma lista de itens) ou em um aviso separado. O código precisa tratar os dois casos.

### 3. Entrar com código
- `POST /api/entrar {email}`: gera um código de 6 dígitos, guarda só o hash e manda por e-mail **apenas se** o e-mail tiver algum acesso ativo. A resposta é sempre a mesma ("Se esse e-mail tiver acesso, o código chega em instantes"), para não revelar quem comprou. Limites: 1 código por minuto e 5 por hora por e-mail, e 20 por hora por IP.
- `POST /api/confirmar {email, codigo}`: confere o código, com no máximo 5 tentativas, e cria a sessão. Devolve um cookie `nf_sessao` com `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=30 dias`. O código é apagado depois de usado.
- `POST /api/sair`: apaga a sessão.
- `GET /api/eu`: devolve `{conectado, email, produtos: {app: {vence_em}, cardapio: {...}}}`. O app usa isso para decidir o que mostrar.

### 4. Receitas protegidas
- `site/dados/receitas.json` deixa de ser publicado completo. O `publicar.sh`, ou um passo do `validar`, gera **`site/dados/vitrine.json`** com `id`, `titulo`, `categoria`, `momento`, `tempoTotal`, `nutrientes`, `resumo`, `foto` e `amostra` de todas as receitas, e com o texto completo só das 6 marcadas `"amostra": true`.
- O arquivo completo passa a ficar fora de `site/`, numa nova pasta `dados-protegidos/receitas.json`. A Function `GET /api/receitas` o entrega só com sessão válida e acesso `app` dentro do prazo. Se não, responde 401 ou 403. A forma de embutir o arquivo na Function, como import de JSON ou cópia em `functions/`, fica com quem construir.
- **As fotos continuam públicas.** A vitrine mostra todas, então trancá-las não protege nada e só complicaria.
- Cabeçalho `Cache-Control: private, no-store` em `/api/receitas`.

### 5. E-mail
- O Cloudflare Email Service só manda para qualquer destinatário no plano pago dos Workers (US$ 5 por mês). Por isso a proposta é o **Resend**, cujo plano grátis tem cerca de 3.000 e-mails por mês e 100 por dia (conferir no dia). A chave fica num secret.
- O envio exige **um domínio próprio** com registros de verificação. Um endereço `*.pages.dev` não serve. Ver as perguntas em aberto.
- Texto do e-mail: assunto "Seu código do NutriFlow: 123456", o código em destaque, aviso de validade de 10 minutos e a frase "se não foi você, ignore". Sem link mágico.

### 6. Telas (seguindo o DESIGN.md)
- **Topo:** botão "Entrar" quando a pessoa está desconectada. Quando está conectada, um menu com o e-mail e a opção "Sair".
- **Cartões:** os que não são amostra mostram um selo de cadeado. Abrir um deles leva a uma tela "Esta receita faz parte do NutriFlow completo", com foto, título, resumo e os botões **"Liberar acesso"** (checkout da Kiwify) e "Já comprei, entrar".
- **Tela de entrar:** campo de e-mail, depois campo de código e reenvio após 60 segundos. As mensagens de erro dizem o que fazer, por exemplo: "Código incorreto. Confira o último e-mail que enviamos."
- **Aviso de vencimento:** a partir de 15 dias antes, uma faixa creme de manga com "Seu acesso vence em DD/MM. Renovar".
- **Rodapé:** link para uma página curta de privacidade (o que guardamos: e-mail e dados do pedido; para quê; como pedir exclusão) e o e-mail de contato.
- O link do checkout e o link de renovação ficam num único arquivo de configuração no site.

### 7. Testes
- **Lógica pura em módulos testados no Node:** cálculo de vencimento e renovação, leitura do aviso da Kiwify (com exemplos reais salvos como fixtures, sem dados pessoais), conferência da assinatura, regras de limite e geração da vitrine.
- **Functions** testadas localmente com `wrangler pages dev` e D1 local.
- **Antes de abrir a venda**, um teste de ponta a ponta com pedido de teste da Kiwify: comprar, receber o código, entrar, ler uma receita trancada, reembolsar e confirmar que o acesso caiu.

## Decisões tomadas na revisão (chamadas do Claude; o dono pode mudar)
- **Renovação** é comprar o mesmo produto de novo na Kiwify (mesmo link). Não existe produto separado de renovação. O Cardápio só é vendido como order bump, por enquanto, e tem o próprio vencimento, contado a partir do pedido em que foi comprado. O aviso de vencimento do app leva ao checkout do app.
- **Lançamento sem trancar ninguém antes da hora:** a porta é construída com um interruptor (`vendaLigada` na configuração do site). Com ele desligado, o app continua aberto como hoje. Os testes de ponta a ponta acontecem numa publicação de prévia (`wrangler pages deploy --branch previa`), que tem endereço próprio, banco D1 de teste e secrets de prévia. O dono escolhe o dia de ligar a venda no site principal.
- **Acesso manual:** um script `ferramentas/acesso.py` (`liberar <email> <produto> [dias]`, `trocar-email <antigo> <novo>`, `ver <email>`, `cancelar <email> <produto>`), que roda `wrangler d1 execute` no banco de produção. Quem roda é o Claude, a pedido do dono. Cobre aviso que não chegou, comprador que errou o e-mail, cortesias e o acesso do próprio dono. Cada uso fica registrado com `pedido_id` = `manual-<data>-<motivo>`.
- **Ninguém tem acesso pago hoje.** No lançamento, só o dono recebe acesso manual, por cortesia. Se o dono souber de alguém que pagou na versão antiga (Manus), entra pelo mesmo script.

## O que fica para quem construir
- O formato exato das tabelas e índices, os nomes dos arquivos em `functions/` e como compartilhar a lógica entre `site/js` e `functions/`.
- A escolha das 6 receitas de amostra: 3 salgadas e 3 doces, de momentos diferentes, entre as com `origemPreparo: "fonte"` ou com as fotos mais bonitas. O dono pode trocar depois.
- A busca para quem não comprou funciona só pelo título. A busca por ingrediente fica para quem tem acesso.

## Respostas do dono (08/12/2026)
- **Marca e domínio:** FitCulinary, em `fitculinary.com.br`, já ligado ao Cloudflare e ao projeto Pages. Os e-mails de código saem de um endereço como `acesso@fitculinary.com.br`.
- **E-mail de suporte:** `contato@fitculinary.com.br`, criado pelo dono. Ele precisa receber mensagens: conferir os registros MX no DNS do Cloudflare.
- **Responsável pelos dados:** pessoa física durante a construção e os testes; troca para CNPJ antes de ligar a venda. O nome e o documento ficam no arquivo de configuração do site, e o lançamento só acontece com o CNPJ preenchido (item da lista de lançamento).
