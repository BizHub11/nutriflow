# FitCulinary (ex-NutriFlow) — guia para o Claude

App estático de receitas saudáveis e fitness, em português do Brasil, publicado no Cloudflare Pages
em https://fitculinary.com.br (também https://nutriflow-c0x.pages.dev). A marca se chamava NutriFlow até 08/12/2026;
nomes internos (projeto Pages `nutriflow`, pasta, repositório, valor `origemPreparo: "nutriflow"`) continuam iguais de propósito. O dono não é programador: explique em linguagem simples, sem jargão.

## Estrutura
- `site/` — **a única pasta publicada.** HTML + CSS + JS puro em módulos ES, sem build.
  - `site/dados/vitrine.json` — **gerado** por `gerar_vitrine` (nunca editar à mão): todas as receitas só com os campos do cartão; as 6 com `amostra: true` levam o texto completo.
  - `site/fotos/<id>.jpg|.webp` — uma foto por receita; `_padrao-salgadas.webp` e `_padrao-doces.webp` são as fotos reserva.
  - `site/js/receitas.js` — lógica pura (busca, filtros, rotas, escape, seções), testada no Node.
  - `site/app.js` — DOM e eventos. Todo texto vindo de receita passa por `escaparHtml`.
- `dados/receitas.json` — **fonte única das receitas** (lista ordenada por `id`), fora de `site/` para não ser publicada. Exatamente 6 receitas têm `amostra: true` (3 salgadas, 3 doces).
- `ferramentas/` — Python só com biblioteca padrão: `validar.py`, `gerar_vitrine.py`, `gerar_foto.py`, `aplicar_revisao.py`, `migrar.py` (uso único), `publicar.sh`, `estilo-fotos.md`, `gerar_icones.py` (ícones do app), `acesso.py` (libera/cancela acessos à mão no banco).
- `testes/` (Node) e `ferramentas/testes/` (unittest).
- `DESIGN.md` — identidade visual "Feira" (cores, fontes, marca, layout). Consulte antes de mexer no visual.
- `docs/specs/` e `docs/plans/` — desenho e plano aprovados. `legado/` — versão antiga do Manus, só consulta.
- `rascunhos/` — fotos geradas e arquivos de trabalho (fora do git).

## Comandos
```bash
python3 -m ferramentas.gerar_vitrine                        # refaz site/dados/vitrine.json (rodar após mexer em dados/receitas.json)
python3 -m ferramentas.validar                              # confere receitas, fotos e as 6 amostras
python3 -m unittest discover -s ferramentas/testes -t .      # testes das ferramentas
npm test                                                     # testes do app
python3 -m ferramentas.gerar_foto gerar <id> "<descrição em inglês>" -n 3
python3 -m ferramentas.gerar_foto finalizar rascunhos/fotos/<id>-<n>.jpg <id>
python3 -m ferramentas.gerar_icones                       # refaz favicon.ico/png e ícone do iPhone
ferramentas/publicar.sh                                      # valida, testa, aplica as migrações do banco e publica em produção
ferramentas/publicar.sh previa                               # o mesmo, na prévia de testes (branch previa, banco fitculinary-previa)
python3 -m ferramentas.acesso [--previa] liberar <email> <app|cardapio> [dias=365]   # libera acesso à mão
python3 -m ferramentas.acesso [--previa] cancelar <email> <produto>                  # também: trocar-email <antigo> <novo>, ver <email>
npx wrangler d1 migrations apply DB --local                  # cria o banco local de teste (uma vez)
```
App local completo (API + banco local): `preview_start` com `fitculinary-dev` (porta 8788; precisa do `.dev.vars` com os secrets de teste). A configuração `nutriflow` (porta 8080) serve só os arquivos de `site/`, sem API.
`publicar.sh` recusa publicar enquanto o `wrangler.toml` tiver o id provisório de banco (`00000000-...`).
**Secrets** (só pelo nome; o valor o dono digita no Terminal, nunca no chat): `KIWIFY_TOKEN`, `RESEND_API_KEY`, `SEGREDO_APP`. Em produção e na prévia (`wrangler pages secret put NOME --project-name nutriflow` e, para a prévia, `--env preview`); local, no `.dev.vars` (fora do git). Variável comum `VENDA_LIGADA` ("sim" liga a porta) fica no `wrangler.toml`.
App local: `preview_start` com a configuração `nutriflow` (serve só `site/` na porta 8080).

## Regras
- **Segredos:** `.env` (raiz) tem `CLOUDFLARE_ACCOUNT_ID` e `CLOUDFLARE_API_TOKEN`. Nunca ler, imprimir, mover ou commitar. Scripts leem as chaves via `ler_env` / `exportar-env`.
- **Receitas:** nunca inventar dados. Campo que a fonte não informa fica vazio. Preparo escrito pelo Claude leva `origemPreparo: "nutriflow"` (o app mostra um aviso). Texto sempre em linguagem própria, com `fonte` quando houver.
- **Adicionar receita:** use o comando `/nova-receita` (`.claude/skills/nova-receita/SKILL.md`).
- **Fotos:** Cloudflare Workers AI, FLUX Schnell (gratuito). Gere 3 opções, olhe cada uma e descarte as com defeito (letras, objetos deformados, ingrediente errado). Fotos novas: JPEG 1200 px, qualidade 80.
- **Publicar** só com o OK do dono. Antes, `validar` e os dois conjuntos de testes precisam passar (o `publicar.sh` já confere).
- **TDD:** mudança de comportamento começa com teste que falha.
- **Registro (pedido do dono):** toda mudança importante (visual, estrutura, regras, comandos) e toda **decisão de negócio** deve ser gravada neste `CLAUDE.md` (seção "Situação atual") e, se for de visual, no `DESIGN.md`, no mesmo commit, seguido de `git push`. Objetivo: nunca perder contexto entre conversas.
- **Cache:** ao mudar CSS/JS, suba o `?v=N` em `site/index.html` e no import de `site/app.js`.
- **Commits** em português, terminando com a linha de coautoria do Claude.
- **GitHub:** repositório privado `BizHub11/nutriflow` (remoto `origin`, via SSH com a chave `~/.ssh/id_ed25519` do Mac). Depois de commitar, `git push` para manter a cópia salva.
- `wrangler pages deploy` publica no Pages clássico; não usar `--force` (só foi preciso para criar o projeto).

## Situação atual (atualize a cada decisão)
_Última atualização: 10/12/2026 (venda ligada em fitculinary.com.br)._

**Tarefa 7 (infraestrutura) — código pronto, falta o dono:** `wrangler.toml` definitivo (produção com `VENDA_LIGADA="nao"` e banco `fitculinary`; prévia com `"sim"` e `fitculinary-previa`), `publicar.sh previa` e `ferramentas/acesso.py` prontos e testados. Bancos D1 `fitculinary` e `fitculinary-previa` criados em 09/12/2026 (token ganhou "D1 Edit"), ids no `wrangler.toml` e migração 0001 aplicada nos dois (`--env preview` funciona nos comandos d1 da prévia). Resend pronto em 09/12 (ver "E-mail"). Secrets `RESEND_API_KEY` (o dono guardou no `.env` como `RESEND_API_KEY=`; enviado por script sem exibir) e `SEGREDO_APP` (gerado aleatório, ninguém viu) gravados na prévia e na produção em 09/12. `KIWIFY_TOKEN` (token do webhook da Kiwify, guardado pelo dono no `.env`) gravado na prévia e na produção em 09/12; webhook cadastrado na Kiwify apontando para `https://previa.nutriflow-c0x.pages.dev/api/kiwify` (compra aprovada, reembolso, chargeback) — no lançamento, trocar para fitculinary.com.br. Prévia republicada em 09/12 com o botão de compra e o token ativo (aviso sem assinatura é recusado, conferido). Próximo: compra de teste e reembolso. **Prévia publicada em 09/12** (com OK do dono): https://previa.nutriflow-c0x.pages.dev, venda ligada, banco `fitculinary-previa`; acesso de teste liberado lá para `contato@fitculinary.com.br`. A produção continua a versão antiga, aberta. Histórico do que faltava: criar a conta no Resend e os registros de DNS (`send` e `resend._domainkey`, sem mexer no SPF da Hostinger), digitar os secrets e só então publicar a prévia.

**Venda do app (em desenho)** — `docs/specs/2026-12-08-porta-de-acesso-design.md` (**aprovado pelo dono em 08/12/2026**). Plano: `docs/plans/2026-12-08-porta-de-acesso.md` (8 tarefas), esperando o dono revisar e escolher como executar:
- Plataforma Kiwify (conta criada). Pagamento único, 1 ano de acesso; renovação = comprar de novo (soma 1 ano).
- Vitrine com amostra: todas as receitas visíveis, 6 abertas; demais com cadeado e botão "Liberar acesso".
- App continua completo (não separar salgadas/doces). Order bump: **Cardápio Semanal dentro do app** (desenhar depois). **Decisão de 09/12:** na Kiwify cria-se só o produto principal agora; o order bump entra quando o Cardápio estiver pronto no app (para ninguém pagar por algo que não existe). Sem promessas de dieta/emagrecimento. **Produto criado na Kiwify em 09/12/2026:** "FitCulinary: 1 ano de acesso", pagamento único, entrega "Área de membros externa" (a Kiwify não pediu nem guarda endereço de área de membros: conferido pelo dono em 10/12), página de vendas cadastrada como https://fitculinary.com.br; página da Kiwify https://kiwify.app/if2Bucy; link de pagamento https://pay.kiwify.com.br/nm66tn0 (já em `site/config.js`). **Compra de teste em 10/12/2026** (e-mail do dono `bceo76@gmail.com`): o aviso chegou na prévia, assinatura aceita, formato igual ao previsto (`Customer.email`, `Product.product_id`). Id do produto `ca9750b0-f419-11f1-8713-53773e5e5868` registrado em `servidor/produtos.js`; prévia republicada e o aviso guardado reenviado (assinado com o token): acesso `app` ativo para esse e-mail até 10/12/2027, ligado ao pedido `637829fa-…`. O dono entrou com esse e-mail e abriu receita trancada (10/12, deu certo). Reembolso feito pelo dono no mesmo dia: aviso `order_refunded` (status `refunded`) chegou e o acesso virou `cancelado` sozinho; o dono confirmou o cadeado de volta. **Ciclo completo de venda testado na prévia em 10/12/2026.** Lista do lançamento pronta em `docs/lancamento.md` (10/12/2026): seguir ela no dia de ligar a venda no site oficial. **Revisão final do ramo feita em 10/12** (nada crítico; veredito "com correções"). Corrigido com testes: `/api/entrar` responde na hora e faz o resto em `waitUntil` (o tempo não revela quem é cliente); falha do Resend vai para o registro da função (sem e-mail nem código); o aviso da Kiwify é guardado reduzido (pedido, situação, produto, e-mail — sem nome, CPF, celular, IP). Na lista do lançamento entrou apagar as publicações antigas do Pages (cada uma fica no ar no próprio endereço e as antigas abrem tudo sem login). Ajustes pequenos de segurança feitos em 10/12 (ramo `ajustes-seguranca`, com testes): `/api/entrar` apaga sessões vencidas, códigos vencidos há mais de 1 dia e envios com mais de 1 dia; limite de 10 códigos por dia por e-mail (além de 1/min e 5/h); `entrar`, `confirmar` e `sair` só aceitam pedidos JSON (415 para formulário de outro site); renovação só vale a partir do próprio início (reembolso do 1º ano não dá o ano de graça); `SEGREDO_APP` vazio já falhava fechado (a criptografia recusa chave vazia), agora com teste. Ficou de fora de propósito: limites conferidos antes de gravar (pedidos simultâneos podem mandar 1 ou 2 e-mails a mais; não dá mais palpites). Regra: `acesso.py liberar` repetido SOMA mais um período (desfazer com `cancelar`). Correções publicadas na prévia em 10/12 (com OK do dono) e conferidas no ar (venda ligada, receitas 401 sem login, aviso sem assinatura 401, entrar responde normal). Próximo passo: lançamento pela `docs/lancamento.md` (juntar o ramo `porta-de-acesso` ao `main` só com OK do dono).
- Construção: tudo no Cloudflare (Pages Functions + D1), login por e-mail com código de 6 dígitos, e-mail via Resend (exige domínio próprio). Interruptor `vendaLigada`; testes numa publicação de prévia.
- Fase 2: versão em inglês para os EUA, adaptada (ingredientes, medidas), com preço em USD.

**Porta de acesso, Tarefa 5 (08/12/2026):** API em `functions/api/` (kiwify, entrar, confirmar, sair, eu, receitas) e `servidor/email.js` + `servidor/sessao.js`; limites de envio: 1/min e 5/h por e-mail, 20/h por IP. Ainda nada publicado.

**Telas da porta de acesso (Tarefa 6, 08/12/2026):** o app já tem vitrine com cadeados, tela trancada, entrar por e-mail e código, menu da conta, faixa de renovação (15 dias) e `site/privacidade.html`. O dono preenche `site/config.js` (`checkoutApp` com o link da Kiwify; `responsavel` quando houver CNPJ). Teste local: `npx wrangler pages dev site` (usa `wrangler.toml` mínimo, `.dev.vars` e D1 local; a Tarefa 7 faz o arquivo definitivo). Com a venda desligada o app abre tudo como antes.

**Nome da marca: FitCulinary** (escolha do dono em 08/12/2026; substitui "NutriFlow", cujo domínio já era de outros). Domínio **fitculinary.com.br** registrado pelo dono na Hostinger em 08/12/2026. Situação dos outros endereços em 08/12: fitculinary.com tem dono desde 2009 (uso desconhecido, risco a avaliar na fase EUA); fitculinary.app, getfitculinary.com e fitculinaryapp.com livres. Domínio no Cloudflare (plano Free, nameservers bruce/ziggy.ns.cloudflare.com) e **ligado ao projeto Pages `nutriflow` em 08/12** (fitculinary.com.br e www; registros antigos da Hostinger apagados). Nome trocado no app (topo, título, rodapé, aviso de preparo) e no `DESIGN.md` em 08/12. Ícones são só desenho, sem texto: não mudaram. Pasta e repositório: só se o dono pedir.

**E-mail:** caixa `contato@fitculinary.com.br` na Hostinger; DNS no Cloudflare com MX mx1/mx2.hostinger.com, SPF `include:_spf.mail.hostinger.com` e DKIM `hostingermail1._domainkey` (TXT), conferidos em 08/12. **Resend** (e-mail dos códigos; conta criada pelo dono em 09/12/2026, região São Paulo, sem rastreio de cliques/aberturas, recebimento desligado): registros criados pelo "Auto configure" em 09/12 — TXT `resend._domainkey`, CNAME `rsend` e CNAME `send` (→ rmta.net). O SPF e o MX da raiz continuam só da Hostinger (conferido com `dig`).

**Decisão de 10/12/2026 (dono):** lançar a venda já, com o **CPF** (pessoa física) na Kiwify e como responsável pelos dados; trocar para o CNPJ assim que ele sair (Kiwify "Alterar minha conta para CNPJ" + `CONFIG.responsavel`).

**Lançamento (10/12/2026):** ramo `porta-de-acesso` juntado ao `main`; acesso do dono (`contato@fitculinary.com.br`) liberado no banco da produção até 10/12/2027; `VENDA_LIGADA = "sim"` na produção (`wrangler.toml`). Responsável pelos dados na privacidade: Bruno Cia Elias Ortolan (pessoa física, sem número de CPF publicado; trocar pelo CNPJ depois). **Produção publicada com a venda ligada em 10/12/2026** (com OK do dono; publicação dfdeb0c1), conferida: `/api/eu` vendaLigada true, `/api/receitas` 401 sem login, aviso sem assinatura 401, checkout e responsável certos, vitrine com 154 receitas e 6 amostras. **Achado:** o domínio fitculinary.com.br (e www) ainda entrega do cache da Cloudflare a cópia antiga de `/dados/receitas.json` (todas as receitas; `s-maxage` de 7 dias) — o token do Claude não tem permissão de limpar cache da zona; o dono fez "Purge Everything" e "Custom Purge" das duas URLs em 10/12 e a cópia continuou (camada interna do Pages, fora do cache da zona). Resolvido com a rota `functions/dados/receitas.json.js` (404 com `no-store`, com teste), publicada na prévia e na produção em 10/12 com OK do dono: fitculinary.com.br e www respondem 404 nesse endereço. 11 publicações antigas do Pages apagadas em 10/12 com OK do dono (ficaram dfdeb0c1 produção e a5974cc6 prévia; endereços antigos dão 404). Webhook da Kiwify trocado pelo dono para `https://fitculinary.com.br/api/kiwify`. **Venda no ar desde 10/12/2026.** Compra de conferência no site oficial feita pelo dono (bceo76@gmail.com): acesso liberado pelo aviso da Kiwify, código chegou, receitas abertas; reembolso recebido e acesso cancelado sozinho; aviso guardado sem dados pessoais (conferido no banco). Lista `docs/lancamento.md` concluída, exceto o CNPJ (troca depois).

**Pendências do dono:** CNPJ (troca depois do lançamento); conferir a marca no INPI; verificação de identidade na Kiwify para os saques.
