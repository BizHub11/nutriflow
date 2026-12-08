---
name: nova-receita
description: Adiciona uma receita ao NutriFlow a partir de um link (YouTube ou blog) — extrai os dados, gera a foto no Cloudflare, mostra ao dono para aprovar e publica. Use quando o dono mandar um link de receita ou digitar /nova-receita.
---

# /nova-receita

O dono manda um ou mais links. Para cada um, siga os passos em ordem. Fale com o dono em português, de forma simples.

## Regras que nunca mudam
- **Não invente dados.** Quantidade, tempo, temperatura ou ingrediente que a fonte não informa fica vazio (`""`, `[]` ou `null`). Se faltar algo essencial (ingredientes ou modo de preparo), diga ao dono e **não cadastre**.
- **Escreva em linguagem própria.** Resuma e reescreva; nunca copie parágrafos da fonte. Sempre guarde o link em `fonte`.
- **Nada vai ao ar sem o OK do dono** (texto e foto).
- Nunca leia, imprima ou mova o `.env`.

## 1. Ler a fonte
- **Blog:** leia a página (agente `web-fetch`). Prefira os dados estruturados de receita (JSON-LD `Recipe`) quando existirem.
- **YouTube:** leia a descrição do vídeo. Se ela não trouxer ingredientes e preparo, explique ao dono que precisa da legenda e peça permissão para instalar o `yt-dlp` (`python3 -m pip install --user yt-dlp`) e baixar **só a legenda** (`yt-dlp --skip-download --write-auto-subs --sub-langs pt.* -o "rascunhos/legenda" <link>`). Nunca baixe o vídeo.

## 2. Conferir duplicada
Abra `dados/receitas.json` e procure receita com o mesmo `fonte.url` ou com título parecido (sem acentos e maiúsculas). Se existir, pergunte ao dono se quer substituir ou pular.

## 3. Montar a receita
Formato exato (veja `docs/specs/2026-11-29-nutriflow-receitas-design.md`, seção "Formato de uma receita"):
- `id`: título em minúsculas, sem acentos, palavras separadas por hífen.
- `categoria`: `salgadas` ou `doces`. `momento`: `café`, `almoço/jantar`, `lanche` ou `pré/pós-treino`.
- `tempoTotal` e `tempoAtivo` em minutos (números). Se a receita vai à geladeira por horas, conte no `tempoTotal` e explique em `calor`.
- `passos`: modo de preparo completo. `resumo`: até 3 frases curtas para o card.
- `nutrientes`: 2 a 4 itens reais, tirados dos ingredientes (ex.: "Proteína do frango", "Fibras da aveia").
- `calor`: curto (até 160 caracteres), ex.: "Forno a 200 °C por 20 minutos" ou "Não vai ao fogo".
- `origemPreparo`: `"fonte"`. `adicionadaEm`: data de hoje (AAAA-MM-DD).
- `descricaoFoto`: em inglês, descreve só o prato pronto e 2 ou 3 ingredientes em volta (sem estilo: o estilo é acrescentado pela ferramenta).

## 4. Gerar as fotos
```bash
python3 -m ferramentas.gerar_foto gerar <id> "<descricaoFoto>" -n 3
```
Abra as 3 imagens em `rascunhos/fotos/` e descarte as com defeito: letras ou logotipos, objetos deformados, comida irreal, ingrediente errado. Se nenhuma servir, ajuste a `descricaoFoto` e gere de novo.

## 5. Mostrar ao dono
Envie as fotos aprovadas (SendUserFile) e um resumo: título, categoria, momento, tempo, ingredientes e passos. Pergunte qual foto e se o texto está certo. Aplique as correções.

## 6. Gravar e conferir
```bash
python3 -m ferramentas.gerar_foto finalizar rascunhos/fotos/<id>-<n>.jpg <id>
```
Adicione a receita a `dados/receitas.json` (mantenha a lista em ordem alfabética do `id`) e rode:
```bash
python3 -m ferramentas.gerar_vitrine
python3 -m ferramentas.validar
npm test
```
Os dois precisam passar. Abra o app local (`preview_start` com a configuração `nutriflow`) em `#receita/<id>` e confira a tela.

## 7. Salvar e publicar
```bash
git add dados/ site/
git commit -m "Receita: <título>"
ferramentas/publicar.sh
```
Diga ao dono o link da receita: `https://nutriflow-c0x.pages.dev/#receita/<id>`.
