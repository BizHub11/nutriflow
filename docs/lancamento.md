# Lançamento da venda no FitCulinary

Passo a passo para ligar a venda no site oficial (https://fitculinary.com.br).
Tudo isto já foi testado na prévia (https://previa.nutriflow-c0x.pages.dev) em 10/12/2026:
compra, liberação automática, entrada por e-mail com código, receita completa e reembolso
cortando o acesso.

Marque cada caixa quando estiver feita. Os passos com **(dono)** só o dono pode fazer;
os com **(Claude)** o Claude faz no Terminal, sempre com o OK do dono antes de publicar.

## 1. Antes do dia

- [ ] **(dono)** CNPJ aberto e cadastrado na Kiwify ("Alterar minha conta para CNPJ", em Financeiro).
- [ ] **(Claude)** Nome do responsável pelos dados (o CNPJ) em `site/config.js`, campo `responsavel`.
      Ele aparece na página de privacidade.
- [ ] **(dono)** Consulta da marca "FitCulinary" no INPI.
- [ ] **(dono)** Na Kiwify, verificação de identidade feita (documento e selfie), para os saques.
- [ ] **(Claude)** Ramo `porta-de-acesso` juntado ao `main` (só com o OK do dono), testes passando.

## 2. Na Kiwify, no dia

- [ ] **(dono)** Em **Apps → Webhooks**, editar o webhook que já existe e trocar a URL para
      `https://fitculinary.com.br/api/kiwify`.
      **Editar, não criar outro**: o token continua o mesmo, e ele já está gravado na produção.
      Se for criado um webhook novo, o token muda e precisa ir para o `.env` de novo.
- (Conferido em 10/12/2026: o produto na Kiwify não tem campo de endereço da área de membros; não há link da prévia para trocar.
  Opcional: se a aba Configurações tiver "Página de obrigado", usar `https://fitculinary.com.br/#entrar`.)

## 3. No site, no dia

- [ ] **(Claude)** Conferir os segredos da produção (só os nomes aparecem):
      `npx wrangler pages secret list --project-name nutriflow` deve listar
      `KIWIFY_TOKEN`, `RESEND_API_KEY` e `SEGREDO_APP`.
- [ ] **(Claude)** Liberar o acesso do dono no banco da produção (a prévia tem banco separado):
      `python3 -m ferramentas.acesso liberar contato@fitculinary.com.br app`
- [ ] **(Claude)** No `wrangler.toml`, na parte de cima (produção), trocar `VENDA_LIGADA = "nao"` para `"sim"`.
      Anotar no `CLAUDE.md`, commit e push.
- [ ] **(dono)** Dar o OK para publicar.
- [ ] **(Claude)** Publicar: `ferramentas/publicar.sh`.
- [ ] **(Claude)** Conferir no ar:
  - `https://fitculinary.com.br/api/eu` responde `"vendaLigada":true`;
  - as receitas sem amostra aparecem com cadeado e o botão "Liberar acesso" leva ao pagamento;
  - as 6 receitas de amostra abrem sem entrar;
  - a página de privacidade mostra o responsável certo.

- [ ] **(dono)** Limpar o cache do domínio: painel da Cloudflare → fitculinary.com.br → Caching →
      Configuration → **Purge Everything**. Sem isso, o endereço oficial continua entregando por até 7 dias
      a cópia antiga de `/dados/receitas.json` (todas as receitas). Conferir depois:
      `https://fitculinary.com.br/dados/receitas.json` não pode mais mostrar receitas.
- [ ] **(Claude)** Apagar as publicações antigas do site. Cada publicação do Cloudflare Pages continua
      no ar para sempre num endereço próprio (`https://<código>.nutriflow-c0x.pages.dev`), e as antigas
      abrem as receitas completas sem login. Manter só a publicação atual da produção e a da prévia:
      `npx wrangler pages deployment list --project-name nutriflow` para ver a lista e
      `npx wrangler pages deployment delete <id> --project-name nutriflow` para cada antiga
      (ou pelo painel: Workers e Pages → nutriflow → Deployments → Delete).

## 4. Compra de conferência

- [ ] **(dono)** Comprar uma vez no site oficial com um e-mail que ainda não tem acesso.
- [ ] **(Claude)** Conferir o acesso liberado: `python3 -m ferramentas.acesso ver <e-mail>`.
- [ ] **(dono)** Entrar com esse e-mail, receber o código e abrir uma receita com cadeado.
- [ ] **(dono)** Pedir o reembolso na Kiwify.
- [ ] **(Claude)** Quando a venda aparecer como "Reembolsado", conferir que o acesso virou `cancelado`.

## Se algo der errado: plano de volta

1. **(Claude)** No `wrangler.toml` (produção), voltar `VENDA_LIGADA` para `"nao"`.
2. **(dono)** OK para publicar; **(Claude)** `ferramentas/publicar.sh`.

Quando a venda for religada, apagar a publicação feita com a venda desligada (ela abre tudo sem
login no próprio endereço), como no passo "Apagar as publicações antigas".

Com a venda desligada, o app volta a abrir todas as receitas para todos, como antes.
Os acessos já comprados continuam guardados no banco e voltam a valer quando a venda for religada.
Se alguém comprou e não conseguiu entrar, o Claude libera à mão:
`python3 -m ferramentas.acesso liberar <e-mail> app`.

## Depois do lançamento

- Order bump "Cardápio Semanal": só entra na Kiwify quando o Cardápio estiver pronto no app
  (decisão de 09/12/2026). Na primeira venda com o bump, conferir se ele chega no mesmo aviso
  (`order_bumps`) ou em um aviso separado; o app aceita os dois, mas o formato ainda não foi visto.
- A prévia pode continuar existindo para testes; o webhook da Kiwify, porém, aponta só para a produção.
