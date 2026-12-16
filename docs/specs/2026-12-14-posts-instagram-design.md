# Posts do Instagram — desenho curto

Aprovado pelo dono em 14/12/2026 ("faz sentido assim").

> Atualização de 16/12/2026: a publicação passa a ser automática pelo robô (`2026-12-16-robo-instagram-design.md`); o agendamento manual fica como reserva.

## Por quê
Criar audiência de graça no Instagram do FitCulinary para vender o app (R$ 37, 1 ano) e o Cardápio Semanal. O app ganha receitas novas pelo menos 2 vezes por mês, então sempre há o que mostrar.

## Objetivos
- Um post por dia, sempre de uma receita do app, com a foto profissional e a identidade visual "Feira" (DESIGN.md).
- O post abre o apetite, mas o modo de preparo completo fica no app.
- Pouco trabalho para o dono: o Claude prepara um pacote de 14 dias e o dono agenda tudo de uma vez.

## O que não fazer (anti-objetivos)
- Não entregar o app de graça. Só as 6 receitas de amostra (`amostra: true`) saem completas; as outras mostram foto, ingredientes e tempo.
- Nenhuma promessa de dieta, emagrecimento ou resultado no corpo.
- Não repetir receita enquanto houver receita ainda não postada.
- Não publicar sozinho no Instagram (decisão do Claude: o agendador gratuito do Meta Business Suite evita ligar o sistema do Instagram ao nosso, o que exige conta profissional, página do Facebook e aprovação de aplicativo).

## Caminhos considerados
1. **Pacote pronto para o dono agendar no Meta Business Suite (escolhido).** O Claude gera as imagens e as legendas; o dono agenda em poucos minutos por quinzena. Simples, gratuito, sem chave nova guardada.
2. **Publicação automática pelo sistema do Instagram (Graph API) com agendamento no Cloudflare.** Zero trabalho diário, mas exige conta profissional ligada a uma página do Facebook, aplicativo aprovado na Meta e um segredo novo para guardar e renovar. Fica para depois, se o volume pedir.
3. **Ferramenta paga de agendamento (Later, mLabs etc.).** Custo mensal sem ganho real sobre o caminho 1.

## Como fica um post
Carrossel de 3 imagens em 1080 × 1350 px (formato retrato do feed):
1. **Capa:** a foto da receita grande, com o nome da receita em Bricolage 800 sobre uma faixa da cor da marca e a marca pequena no canto.
2. **Ingredientes:** lista de ingredientes, tempo total e rendimento, fundo branco, títulos tomate, texto tinta.
3. **Fechamento:** "Modo de preparo completo no app FitCulinary" + "link na bio" + a marca. Nas 6 amostras, este cartão traz o resumo do preparo ("Em resumo") e o convite para conhecer as outras receitas.

**Legenda:** uma ou duas frases próprias sobre o prato (a partir do `resumo` e dos `nutrientes`, sem promessas), o tempo, "Receita completa no app: link na bio", o crédito "Receita adaptada de <fonte>" quando houver `fonte`, e "Foto ilustrativa feita com IA". Algumas hashtags fixas e curtas.

**Marcação de IA:** além da frase na legenda, o dono liga o rótulo de IA do Instagram ao agendar, se a ferramenta oferecer essa opção (a conferir no primeiro agendamento).

## Como funciona
- Comando novo: `python3 -m ferramentas.posts_instagram pacote [--dias 14] [--inicio AAAA-MM-DD]`.
- Escolhe as receitas: primeiro as nunca postadas, alternando salgada e doce e variando o momento (café, almoço/jantar, lanche); uma amostra completa a cada 7 dias enquanto houver amostra não postada.
- Gera as imagens desenhando uma página HTML com as fontes da marca e fotografando com o Chrome sem janela (mesmo método dos avatares de 14/12/2026).
- Saída em `rascunhos/instagram/<data-inicial>/`: uma pasta por dia (`01-<id>/1.jpg, 2.jpg, 3.jpg, legenda.txt`) e um `agenda.txt` com dia, horário sugerido e receita.
- Registro do que já foi postado em `dados/instagram-postados.json` (lista de `{id, data}`), atualizado quando o dono confirma que agendou o pacote (comando `confirmar <pasta>`), para que um pacote gerado e descartado não marque receitas.

## Deixado para quem constrói
- Hashtags exatas, horário sugerido e tamanhos de fonte, dentro da identidade "Feira".
- Receitas com muitos ingredientes: a imagem 2 mostra os primeiros e "e mais N no app" quando não couber.

## Fora deste trabalho
Criar a conta do Instagram, a página do Facebook, a bio e o link da bio (dono). Vídeos e Reels.
