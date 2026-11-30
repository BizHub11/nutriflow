const recipes = [
  {
    "title": "Mousse de 3 ingredientes",
    "category": "doces",
    "moment": "lanche",
    "time": 15,
    "emoji": "🍫",
    "media": "media-berry",
    "nutrients": [
      "Proteínas",
      "Cálcio",
      "Compostos fenólicos",
      "Gorduras boas"
    ],
    "steps": [
      "Misture o iogurte com o leite em pó até ficar liso.",
      "Derreta o chocolate, junte à mistura e mexa até homogeneizar.",
      "Distribua em potes e leve à geladeira até firmar."
    ],
    "substitutions": "Troque o chocolate 70% por chocolate 85% para reduzir o açúcar.",
    "source": "Mousse de 3 ingredientes — YouTube",
    "source_url": "https://youtu.be/WLb1VqfkrKI"
  },
  {
    "title": "Panqueca de banana e coco",
    "category": "doces",
    "moment": "café",
    "time": 10,
    "emoji": "🥞",
    "media": "media-gold",
    "nutrients": [
      "Proteínas",
      "Fibras",
      "Potássio",
      "Gorduras do coco"
    ],
    "steps": [
      "Amasse a banana e misture com coco ralado e ovos.",
      "Cozinhe porções em frigideira untada, virando para dourar.",
      "Sirva pura ou com mel opcional."
    ],
    "substitutions": "Troque o coco por farelo de aveia para aumentar as fibras.",
    "source": "Panqueca sem pão — YouTube",
    "source_url": "https://www.youtube.com/watch?v=Yv3vONoyNRo&list=PL-ktTVxBNcQZYBDGDXtx-5MRUoXR6NI5I"
  },
  {
    "title": "Balinhas de goma de chia",
    "category": "doces",
    "moment": "lanche",
    "time": 30,
    "emoji": "🍬",
    "media": "media-berry",
    "nutrients": [
      "Fibras da chia",
      "Proteínas",
      "Antioxidantes",
      "Gengibre e canela"
    ],
    "steps": [
      "Hidrate a chia no café e prepare uma infusão de gengibre, canela e chá verde.",
      "Dissolva a gelatina no chá quente e misture a chia.",
      "Distribua em formas e leve à geladeira até firmar."
    ],
    "substitutions": "Troque o café por café descafeinado para reduzir a cafeína.",
    "source": "Balinhas funcionais — YouTube",
    "source_url": "https://www.youtube.com/watch?v=Ejd_WA99xRY"
  },
  {
    "title": "Doce de leite vegano",
    "category": "doces",
    "moment": "lanche",
    "time": 15,
    "emoji": "🍯",
    "media": "media-sand",
    "nutrients": [
      "Fibras da aveia",
      "Gorduras do coco",
      "Energia",
      "Sem leite animal"
    ],
    "steps": [
      "Bata água e aveia até ficar liso e transfira para a panela sem coar.",
      "Com o fogo desligado, misture leite de coco, açúcar e baunilha.",
      "Cozinhe mexendo até engrossar e atingir ponto de fita."
    ],
    "substitutions": "Troque o açúcar de coco por demerara ou mascavo.",
    "source": "Doce de leite vegano — YouTube",
    "source_url": "https://www.youtube.com/watch?v=bf0Jh0U9trE"
  },
  {
    "title": "Mingau de aveia com banana",
    "category": "doces",
    "moment": "café",
    "time": 10,
    "emoji": "🥣",
    "media": "media-sand",
    "nutrients": [
      "Aveia",
      "Fibras",
      "Banana",
      "Energia estável"
    ],
    "steps": [
      "Cozinhe a aveia até formar um mingau cremoso.",
      "Junte a banana e misture ou finalize em rodelas.",
      "Sirva quente."
    ],
    "substitutions": "Troque parte da banana por maçã picada e canela.",
    "source": "Receitas fit — Receiteria",
    "source_url": "https://www.receiteria.com.br/receitas-fit/"
  },
  {
    "title": "Panqueca fit de whey e cacau",
    "category": "doces",
    "moment": "café",
    "time": 15,
    "emoji": "🥞",
    "media": "media-berry",
    "nutrients": [
      "Proteínas",
      "Cacau",
      "Whey protein",
      "Energia"
    ],
    "steps": [
      "Misture os ingredientes até obter uma massa.",
      "Cozinhe porções em frigideira até firmarem.",
      "Sirva no café da manhã."
    ],
    "substitutions": "Use proteína vegetal sabor chocolate no lugar do whey.",
    "source": "Receitas fit — Receiteria",
    "source_url": "https://www.receiteria.com.br/receitas-fit/"
  },
  {
    "title": "Panqueca fit de banana e ovo",
    "category": "doces",
    "moment": "café",
    "time": 10,
    "emoji": "🍌",
    "media": "media-gold",
    "nutrients": [
      "Proteínas",
      "Potássio",
      "Fibras",
      "Vitaminas"
    ],
    "steps": [
      "Bata os ovos e a banana no liquidificador ou mixer.",
      "Despeje em frigideira antiaderente em fogo baixo.",
      "Doure os dois lados e sirva."
    ],
    "substitutions": "Use frigideira antiaderente sem óleo ou unte com óleo de coco.",
    "source": "Receitas fit — G Suplementos",
    "source_url": "https://blog.gsuplementos.com.br/receitas-fit/"
  },
  {
    "title": "Brownie de whey com banana e cacau",
    "category": "doces",
    "moment": "lanche",
    "time": 35,
    "emoji": "🍫",
    "media": "media-berry",
    "nutrients": [
      "Proteínas",
      "Fibras",
      "Banana",
      "Gorduras boas"
    ],
    "steps": [
      "Misture banana, ovos, whey, farinha de coco, óleo de coco e sal.",
      "Asse a 180 °C por 20 a 25 minutos.",
      "Finalize com cobertura de whey, cacau e leite vegetal."
    ],
    "substitutions": "Use leite de amêndoas no lugar do leite de coco na cobertura.",
    "source": "Brownie proteico — G Suplementos",
    "source_url": "https://blog.gsuplementos.com.br/receitas-fit/"
  },
  {
    "title": "Massa de chia com queijo e tomate",
    "category": "salgadas",
    "moment": "café",
    "time": 15,
    "emoji": "🌯",
    "media": "media-sage",
    "nutrients": [
      "Fibras",
      "Ômega-3 vegetal",
      "Saciedade",
      "Cálcio"
    ],
    "steps": [
      "Hidrate a chia com água até formar um gel.",
      "Espalhe uma porção fina em frigideira e cozinhe até firmar.",
      "Recheie com queijo e tomate e aqueça novamente."
    ],
    "substitutions": "Troque o queijo por frango desfiado ou patê caseiro.",
    "source": "Substituto do pão com chia — YouTube",
    "source_url": "https://www.youtube.com/watch?v=-TldeWRoyyo"
  },
  {
    "title": "Caldo de grão-de-bico com ovos",
    "category": "salgadas",
    "moment": "almoço/jantar",
    "time": 35,
    "emoji": "🍲",
    "media": "media-sand",
    "nutrients": [
      "Proteínas",
      "Fibras",
      "Vegetais",
      "Cúrcuma"
    ],
    "steps": [
      "Refogue cebola, alho, tomate, cenoura e brócolis com temperos.",
      "Cubra com água, cozinhe e misture o grão-de-bico amassado.",
      "Adicione ovos batidos em fio e finalize com cebolinha."
    ],
    "substitutions": "Troque o brócolis por couve-flor.",
    "source": "Caldo de grão-de-bico — YouTube",
    "source_url": "https://www.youtube.com/watch?v=khGfKZGHgbI"
  },
  {
    "title": "Torta salgada de sardinha e legumes",
    "category": "salgadas",
    "moment": "almoço/jantar",
    "time": 25,
    "emoji": "🥧",
    "media": "media-gold",
    "nutrients": [
      "Proteínas",
      "Cálcio",
      "Fibras",
      "Gorduras insaturadas"
    ],
    "steps": [
      "Misture ovos, iogurte, azeite, temperos e farinha; incorpore o fermento.",
      "Misture sardinha, tomate, pimentão, cebola, azeitonas e milho.",
      "Monte massa e recheio e asse por 25 minutos."
    ],
    "substitutions": "Troque a farinha de grão-de-bico por farinha de aveia.",
    "source": "Torta proteica de sardinha — YouTube",
    "source_url": "https://www.youtube.com/watch?v=OeUBTzxz7XE"
  },
  {
    "title": "Pizza low carb de couve-flor",
    "category": "salgadas",
    "moment": "almoço/jantar",
    "time": 35,
    "emoji": "🍕",
    "media": "media-sage",
    "nutrients": [
      "Couve-flor",
      "Fibras",
      "Baixo carboidrato",
      "Proteínas do recheio"
    ],
    "steps": [
      "Prepare a base de couve-flor e leve ao forno para firmar.",
      "Cubra com o recheio escolhido.",
      "Asse novamente até dourar."
    ],
    "substitutions": "Varie o recheio por frango, palmito ou presunto e queijo.",
    "source": "Receitas fit — Receiteria",
    "source_url": "https://www.receiteria.com.br/receitas-fit/"
  },
  {
    "title": "Peixe na airfryer com limão",
    "category": "salgadas",
    "moment": "almoço/jantar",
    "time": 30,
    "emoji": "🐟",
    "media": "media-sage",
    "nutrients": [
      "Proteínas",
      "Peixe",
      "Limão",
      "Pouca gordura"
    ],
    "steps": [
      "Tempere o peixe e coloque-o na airfryer.",
      "Asse até cozinhar e dourar.",
      "Finalize com limão ao servir."
    ],
    "substitutions": "Use ervas secas e limão no lugar de temperos prontos.",
    "source": "Receitas fit — Receiteria",
    "source_url": "https://www.receiteria.com.br/receitas-fit/"
  },
  {
    "title": "Omelete rápido",
    "category": "salgadas",
    "moment": "café",
    "time": 4,
    "emoji": "🍳",
    "media": "media-gold",
    "nutrients": [
      "Proteínas",
      "Gorduras naturais",
      "Saciedade",
      "Baixo carboidrato"
    ],
    "steps": [
      "Bata os ovos e tempere.",
      "Cozinhe em frigideira até firmar.",
      "Dobre e sirva imediatamente."
    ],
    "substitutions": "Troque parte dos ovos por claras para variar a textura.",
    "source": "25 receitas fitness — TudoGostoso",
    "source_url": "https://www.tudogostoso.com.br/noticias/receitas-fitness-a5188.htm"
  },
  {
    "title": "Salada de quinoa com vegetais",
    "category": "salgadas",
    "moment": "almoço/jantar",
    "time": 20,
    "emoji": "🥗",
    "media": "media-sage",
    "nutrients": [
      "Proteínas vegetais",
      "Fibras",
      "Gorduras boas",
      "Micronutrientes"
    ],
    "steps": [
      "Cozinhe a quinoa e deixe esfriar.",
      "Misture com cebola, cogumelos, cenoura, azeitona, tomate e salsinha.",
      "Tempere e sirva."
    ],
    "substitutions": "Troque o shitake por champignon fresco.",
    "source": "25 receitas fitness — TudoGostoso",
    "source_url": "https://www.tudogostoso.com.br/noticias/receitas-fitness-a5188.htm"
  },
  {
    "title": "Salada de atum com feijão-fradinho",
    "category": "salgadas",
    "moment": "almoço/jantar",
    "time": 15,
    "emoji": "🐟",
    "media": "media-berry",
    "nutrients": [
      "Proteínas",
      "Fibras",
      "Carboidrato complexo",
      "Vitaminas"
    ],
    "steps": [
      "Misture o atum e o feijão-fradinho.",
      "Junte cebola roxa, tomate e milho.",
      "Tempere e sirva fria."
    ],
    "substitutions": "Troque o atum em óleo por atum em água, bem escorrido.",
    "source": "25 receitas fitness — TudoGostoso",
    "source_url": "https://www.tudogostoso.com.br/noticias/receitas-fitness-a5188.htm"
  }
,
{ id:'salada-crocante', category:'salgadas', title:'Bowl crocante de grão-de-bico', moment:'almoço/jantar', time:12, emoji:'🥗', media:'media-sage', nutrients:['Fibras prebióticas','Magnésio','Proteínas magras'], steps:['Doure o grão-de-bico com azeite e páprica por 8 min.','Junte folhas, pepino e tomate em uma tigela.','Finalize com limão, tahine e sementes.'], substitutions:'Sem tahine? Use iogurte natural com limão. Sem grão-de-bico? Feijão-branco funciona super bem.' },
  { id:'tosta-abacate', category:'salgadas', title:'Tosta verde de abacate', moment:'café', time:7, emoji:'🥑', media:'media-sage', nutrients:['Gorduras boas','Fibras','Magnésio'], steps:['Amasse o abacate com limão e uma pitada de sal.','Espalhe sobre o pão integral tostado.','Cubra com ovo, sementes e pimenta.'], substitutions:'Troque o abacate por homus ou ricota temperada. A semente de abóbora pode virar gergelim.' },
  { id:'omelete', category:'salgadas', title:'Omelete de verdes em 10 min', moment:'pré/pós-treino', time:10, emoji:'🍳', media:'media-gold', nutrients:['Proteínas magras','Ferro','Colina'], steps:['Bata os ovos e misture folhas picadas.','Cozinhe em frigideira antiaderente até firmar.','Sirva com tomate e uma fatia de pão integral.'], substitutions:'Sem espinafre? Couve, rúcula ou brócolis picadinho entram no lugar sem complicar.' },
  { id:'cuscuz', category:'salgadas', title:'Cuscuz de panela com sardinha', moment:'almoço/jantar', time:18, emoji:'🍲', media:'media-sand', nutrients:['Ômega-3','Proteínas magras','Fibras'], steps:['Hidrate o cuscuz com água quente e uma pitada de sal.','Misture sardinha, milho, tomate e cheiro-verde.','Deixe descansar 5 min e solte com garfo.'], substitutions:'Atum ou ovos cozidos substituem a sardinha. No lugar do milho, use ervilha ou cenoura.' },
  { id:'overnight', category:'doces', title:'Overnight de cacau & chia', moment:'café', time:5, emoji:'🍫', media:'media-berry', nutrients:['Fibras prebióticas','Magnésio','Proteínas'], steps:['Misture aveia, chia, leite e cacau num pote.','Leve à geladeira por pelo menos 30 min (ou de um dia para o outro).','Finalize com banana e pasta de amendoim.'], substitutions:'Não tem chia? Use linhaça ou semente de girassol. Leite pode ser iogurte diluído.' },
  { id:'iogurte', category:'doces', title:'Iogurte com frutas & crocância', moment:'lanche', time:4, emoji:'🍓', media:'media-berry', nutrients:['Antioxidantes','Proteínas','Gorduras boas'], steps:['Coloque iogurte natural em uma tigela.','Adicione frutas da estação e aveia.','Finalize com castanhas picadas e canela.'], substitutions:'Use banana congelada se não tiver frutas frescas. Castanhas podem virar sementes de abóbora.' },
  { id:'banana', category:'doces', title:'Banana quente com tahine', moment:'pré/pós-treino', time:8, emoji:'🍌', media:'media-gold', nutrients:['Magnésio','Fibras','Energia estável'], steps:['Corte a banana ao meio e aqueça na frigideira.','Regue com tahine e polvilhe canela.','Acrescente cacau nibs ou aveia para crocância.'], substitutions:'Tahine pode ser pasta de amendoim ou de castanha. Cacau nibs podem virar coco sem açúcar.' },
  { id:'mousse', category:'doces', title:'Mousse rápida de abacate', moment:'lanche', time:6, emoji:'🥑', media:'media-sage', nutrients:['Gorduras boas','Fibras','Antioxidantes'], steps:['Bata abacate, cacau e banana madura.','Ajuste a textura com um gole de leite.','Finalize com coco ralado e sirva gelado.'], substitutions:'Sem abacate? Use iogurte grego e banana congelada para manter a cremosidade.' }
];

let recipeEnhancements = {};

async function loadAdditionalRecipes(){
  try{
    const response = await fetch('./extended-recipes.json?v=20261112a');
    if(!response.ok) throw new Error(`HTTP ${response.status}`);
    const additionalRecipes = await response.json();
    const existingTitles = new Set(recipes.map(recipe => recipe.title));
    recipes.push(...additionalRecipes.filter(recipe => !existingTitles.has(recipe.title)));
  }catch(error){
    console.warn('Não foi possível carregar o catálogo ampliado.', error);
  }
}

async function loadRecipeEnhancements(){
  try{
    const response = await fetch('./recipe-details.json');
    recipeEnhancements = await response.json();
    recipes.forEach(recipe => Object.assign(recipe, recipeEnhancements[recipe.title] || {}));
  }catch(error){
    console.warn('Não foi possível carregar as fichas técnicas.', error);
  }
}

function renderGuide(recipe){
  const guide = recipe;
  if(!guide.ingredients) return `<ol>${recipe.steps.map((step,index) => `<li><span class="step-number">${index+1}</span><span>${escapeHtml(step)}</span></li>`).join('')}</ol>`;
  return `<div class="guide-meta"><span><b>Rendimento</b>${escapeHtml(guide.yield)}</span><span><b>Preparo ativo</b>${escapeHtml(guide.activeTime ?? guide.time)} min</span><span><b>Tempo total</b>${escapeHtml(guide.time)} min</span></div>
    <div class="guide-section"><h4>Ingredientes e medidas</h4><ul>${guide.ingredients.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul></div>
    <div class="guide-section"><h4>Utensílios</h4><p>${guide.utensils.map(item => escapeHtml(item)).join(' · ')}</p></div>
    <div class="guide-section"><h4>Forno / calor / refrigeração</h4><p>${escapeHtml(guide.oven)}</p></div>
    <div class="guide-section"><h4>Antes de começar</h4><p>${escapeHtml(guide.prep)}</p></div>
    <div class="guide-section"><h4>Modo de preparo</h4><ol class="detailed-steps">${guide.detailedSteps.map((step,index) => `<li><span class="step-number">${index+1}</span><span>${escapeHtml(step)}</span></li>`).join('')}</ol></div>
    <p class="guide-note">${escapeHtml(guide.note)}</p>`;
}

const swaps = [
  { keys:['refrigerante','refri','soda'], match:'refrigerante', title:'Água com gás, limão & hortelã', description:'Coloque gelo, água com gás, rodelas de limão e algumas folhas de hortelã. Fica pronto em 2 minutos.', benefit:'Menos picos de glicemia e mais hidratação ao longo da tarde.' },
  { keys:['biscoito recheado','bolacha recheada','biscoito'], match:'biscoito recheado', title:'Banana com pasta de amendoim', description:'Fatie uma banana e cubra com uma colher de pasta de amendoim. Se quiser, finalize com canela ou cacau.', benefit:'Mais fibras e gorduras boas para segurar a fome sem pesar.' },
  { keys:['molho pronto','molho de tomate','molho'], match:'molho pronto', title:'Molho de tomate de 3 ingredientes', description:'Amasse tomate, misture azeite e orégano. Pode usar cru ou aquecer por 3 minutos na panela.', benefit:'Menos sódio escondido e mais sabor de verdade no prato.' },
  { keys:['salgadinho','chips','batata chips'], match:'salgadinho', title:'Pipoca de panela com cúrcuma', description:'Estoure milho com pouco azeite e finalize com cúrcuma, páprica e uma pitada de sal.', benefit:'Mais fibras e crocância com ingredientes que você reconhece.' },
  { keys:['açúcar','doce','sobremesa'], match:'açúcar', title:'Iogurte, fruta & canela', description:'Misture iogurte natural com banana ou manga picada e canela. É doce, cremoso e sem receita complicada.', benefit:'Mais proteína e saciedade para o intervalo entre refeições.' }
];

const plans = [
  [
    {day:'01', label:'dia 1', title:'Tosta verde de abacate', note:'café · 7 min', emoji:'🥑', recipe:'tosta-abacate'},
    {day:'02', label:'dia 2', title:'Bowl crocante de grão-de-bico', note:'almoço · 12 min', emoji:'🥗', recipe:'salada-crocante'},
    {day:'03', label:'dia 3', title:'Overnight de cacau & chia', note:'café · 5 min', emoji:'🍫', recipe:'overnight'}
  ],
  [
    {day:'01', label:'dia 1', title:'Omelete de verdes', note:'café · 10 min', emoji:'🍳', recipe:'omelete'},
    {day:'02', label:'dia 2', title:'Iogurte com frutas', note:'lanche · 4 min', emoji:'🍓', recipe:'iogurte'},
    {day:'03', label:'dia 3', title:'Cuscuz com sardinha', note:'almoço · 18 min', emoji:'🍲', recipe:'cuscuz'}
  ]
];

const shoppingLists = [
  ['pão integral','abacates','ovos','folhas verdes','grão-de-bico cozido','tomate & pepino','aveia','chia','cacau','banana','pasta de amendoim'],
  ['ovos','folhas verdes','iogurte natural','frutas da estação','aveia','castanhas','cuscuz','sardinha','milho','tomate','limão']
];

const state = { section:'descomplica', category:'salgadas', time:'todos', moment:'todos', planIndex:0, selectedColors:new Set() };
const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const escapeHtml = (value) => String(value).replace(/[&<>'"]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#039;','"':'&quot;'}[char]));

function renderRecipes(){
  const filtered = recipes.filter(recipe => {
    const categoryMatch = recipe.category === state.category;
    const timeMatch = state.time === 'todos' || (state.time === 'mais-30' ? recipe.time > 30 : recipe.time <= Number(state.time));
    const momentMatch = state.moment === 'todos' || recipe.moment === state.moment;
    return categoryMatch && timeMatch && momentMatch;
  });
  $('#result-count').textContent = `${filtered.length} ${filtered.length === 1 ? 'ideia' : 'ideias'}`;
  $('#recipe-list').innerHTML = filtered.map(recipe => `
    <article class="recipe-card" data-recipe="${recipe.id || escapeHtml(recipe.title)}">
      <div class="recipe-media ${recipe.media} has-photo"><img src="${getStableRecipeImage(recipe)}" data-fallback="${recipe.category === 'doces' ? './recipes/fallback-doce.webp' : './recipes/fallback-salgada.webp'}" alt="Foto de ${escapeHtml(recipe.title)}" loading="lazy" onerror="this.onerror=null;this.src=this.dataset.fallback;"><span class="time-badge">◷ ${recipe.time} min total</span></div>
      <div class="recipe-content">
        <div class="recipe-topline"><div><h3 class="recipe-title">${escapeHtml(recipe.title)}</h3>${recipe.source ? `<a class="recipe-source" href="${recipe.source_url}" target="_blank" rel="noreferrer">fonte: ${escapeHtml(recipe.source)} ↗</a>` : ''}</div><span class="recipe-moment">${escapeHtml(recipe.moment)}</span></div>
        <div class="nutrient-row">${recipe.nutrients.map(item => `<span class="nutrient-tag">${escapeHtml(item)}</span>`).join('')}</div>
        <div class="recipe-actions"><button class="steps-toggle" type="button" data-action="steps">Como fazer <span>＋</span></button><button class="sub-button" type="button" data-action="subs">Trocas <span>✦</span></button></div>
        <div class="steps-panel">${renderGuide(recipe)}</div>
        <div class="subs-panel"><b>Substituições inteligentes:</b> ${escapeHtml(recipe.substitutions)}</div>
      </div>
    </article>`).join('');
  $('#empty-state').classList.toggle('hidden', filtered.length !== 0);
  $('#recipe-list').classList.toggle('hidden', filtered.length === 0);
}

function setChipState(selector, attribute, value){
  $$(selector).forEach(button => button.classList.toggle('active', button.dataset[attribute] === value));
}

function getStableRecipeImage(recipe){
  const image = typeof recipe.image === 'string' ? recipe.image : '';
  if(image.startsWith('/recipes/')) return `.${image}`;
  if(image.startsWith('./recipes/')) return image;
  return recipe.category === 'doces' ? './recipes/fallback-doce.webp' : './recipes/fallback-salgada.webp';
}

function navigate(section){
  state.section = section;
  $$('.page-section').forEach(item => item.classList.toggle('active', item.dataset.section === section));
  $$('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.nav === section));
  window.location.hash = section;
  window.scrollTo({top:0, behavior:'smooth'});
}

function renderSwap(query=''){
  const value = query.trim().toLowerCase();
  if(!value){
    $('#swap-result').innerHTML = '<div class="swap-placeholder"><strong>Digite um hábito para começar</strong><span>A resposta aparece aqui, sem julgamento e sem complicar.</span></div>';
    return;
  }
  const found = swaps.find(item => item.keys.some(key => value.includes(key))) || {match:'do seu hábito', title:'Um prato com mais cor', description:'Comece adicionando uma fruta, uma folha ou uma semente ao que você já come. Não precisa mudar tudo de uma vez.', benefit:'Mais fibras e nutrientes com uma troca que cabe na sua rotina.'};
  const copyText = `${found.title}. ${found.description} Benefício: ${found.benefit}`;
  $('#swap-result').innerHTML = `<div class="swap-output"><span class="swap-match">seu caminho a partir de ${escapeHtml(found.match)}</span><h3>${escapeHtml(found.title)}</h3><p>${escapeHtml(found.description)}</p><p class="benefit-line"><span>✓</span>${escapeHtml(found.benefit)}</p><div class="swap-result-actions"><button type="button" class="swap-action primary" data-copy-swap="${escapeHtml(copyText)}">Copiar troca <span>↗</span></button><button type="button" class="swap-action" data-nav="descomplica">Ver receitas <span>→</span></button></div></div>`;
}

function updateMeter(){
  const count = state.selectedColors.size;
  const score = count * 25;
  $('#score-value').textContent = score;
  $('#meter-fill').style.width = `${score}%`;
  let label = 'Comece por uma cor';
  let feedback = 'Selecione o que apareceu no seu prato hoje.';
  if(count === 1){ label='Um bom começo'; feedback='Uma cor já conta. Seu prato começou a ganhar mais variedade.'; }
  if(count === 2){ label='Já ficou mais completo'; feedback='Seu prato tem uma boa dupla: mais saciedade e nutrientes trabalhando juntos.'; }
  if(count === 3){ label='Rico e equilibrado'; feedback='Seu prato está rico em variedade, fibras e combustível para o dia.'; }
  if(count === 4){ label='Prato cheio de possibilidades'; feedback='Seu prato hoje está rico em antioxidantes e saciedade!'; }
  $('#score-label').textContent = label;
  $('#meter-feedback').textContent = feedback;
  $('#meter-count').textContent = `${count} de 4 grupos selecionados`;
  $$('.color-option').forEach(item => item.classList.toggle('selected', state.selectedColors.has(item.dataset.color)));
}

function renderPlanner(){
  const currentPlan = plans[state.planIndex];
  $('#plan-list').innerHTML = currentPlan.map(item => `<button type="button" class="plan-item" data-plan-recipe="${item.recipe}"><div class="day-mark"><strong>${item.day}</strong><span>${item.label}</span></div><span class="plan-emoji">${item.emoji}</span><div><h3>${item.title}</h3><p>${item.note}</p></div><time>${item.recipe.includes('overnight') || item.recipe.includes('iogurte') ? 'doce' : 'salgada'}</time><span class="plan-open">→</span></button>`).join('');
  $('#shopping-list').innerHTML = shoppingLists[state.planIndex].map((item,index) => `<label class="shopping-item"><input type="checkbox" data-shopping-index="${index}"><span>${item}</span></label>`).join('');
}

let toastTimer;
function showToast(message){
  const toast = $('#toast'); toast.textContent = message; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

async function init(){
  await loadAdditionalRecipes();
  await loadRecipeEnhancements();
  renderRecipes(); renderSwap(); updateMeter(); renderPlanner();
  if(window.location.hash && document.getElementById(window.location.hash.slice(1))) navigate(window.location.hash.slice(1));

  $$('.nav-item, [data-nav]').forEach(button => button.addEventListener('click', () => navigate(button.dataset.nav)));
  $$('.category-tab').forEach(button => button.addEventListener('click', () => { state.category=button.dataset.category; $$('.category-tab').forEach(item => { const active=item===button; item.classList.toggle('active',active); item.setAttribute('aria-selected',active); }); renderRecipes(); }));
  $$('#time-filters .filter-chip').forEach(button => button.addEventListener('click', () => { state.time=button.dataset.time; setChipState('#time-filters .filter-chip','time',state.time); renderRecipes(); }));
  $$('#moment-filters .filter-chip').forEach(button => button.addEventListener('click', () => { state.moment=button.dataset.moment; setChipState('#moment-filters .filter-chip','moment',state.moment); renderRecipes(); }));
  $('#recipe-list').addEventListener('click', event => { const actionButton=event.target.closest('[data-action]'); if(!actionButton) return; const panel=actionButton.dataset.action==='steps' ? $('.steps-panel',actionButton.closest('.recipe-card')) : $('.subs-panel',actionButton.closest('.recipe-card')); panel.classList.toggle('open'); actionButton.querySelector('span').textContent = panel.classList.contains('open') ? '−' : actionButton.dataset.action==='steps' ? '＋' : '✦'; });
  $('#clear-filters').addEventListener('click', () => { state.time='todos'; state.moment='todos'; setChipState('#time-filters .filter-chip','time','todos'); setChipState('#moment-filters .filter-chip','moment','todos'); renderRecipes(); });
  $('#swap-input').addEventListener('input', event => renderSwap(event.target.value));
  $('#swap-clear').addEventListener('click', () => { $('#swap-input').value=''; renderSwap(); $('#swap-input').focus(); });
  $$('.quick-chip').forEach(button => button.addEventListener('click', () => { $('#swap-input').value=button.dataset.swap; renderSwap(button.dataset.swap); }));
  $('#swap-result').addEventListener('click', async event => { const copy=event.target.closest('[data-copy-swap]'); if(copy){ try{ await navigator.clipboard.writeText(copy.dataset.copySwap); }catch(error){} showToast('Troca copiada — leve para a próxima refeição.'); } const go=event.target.closest('[data-nav]'); if(go) navigate(go.dataset.nav); });
  $$('.color-option').forEach(button => button.addEventListener('click', () => { const color=button.dataset.color; state.selectedColors.has(color) ? state.selectedColors.delete(color) : state.selectedColors.add(color); updateMeter(); }));
  $('#meter-reset').addEventListener('click', () => { state.selectedColors.clear(); updateMeter(); showToast('Medidor limpo — pronto para outra refeição.'); });
  $('#shuffle-plan').addEventListener('click', () => { state.planIndex = state.planIndex === 0 ? 1 : 0; renderPlanner(); showToast('Plano atualizado — veja o que combina com seu ritmo.'); });
  $('#plan-list').addEventListener('click', event => { const item=event.target.closest('[data-plan-recipe]'); if(!item) return; const recipe=recipes.find(entry => entry.id===item.dataset.planRecipe); if(!recipe) return; state.category=recipe.category; $$('.category-tab').forEach(tab => { const active=tab.dataset.category===state.category; tab.classList.toggle('active',active); tab.setAttribute('aria-selected',active); }); renderRecipes(); navigate('descomplica'); setTimeout(() => { const card=$(`[data-recipe="${recipe.id}"]`); card?.scrollIntoView({behavior:'smooth',block:'center'}); }, 120); });
  $('#copy-list').addEventListener('click', async () => { const text=shoppingLists[state.planIndex].map(item => `☐ ${item}`).join('\n'); try{ await navigator.clipboard.writeText(text); }catch(error){} $('#copy-confirm').classList.add('show'); setTimeout(() => $('#copy-confirm').classList.remove('show'), 3500); });
  $$('[data-toast]').forEach(button => button.addEventListener('click', () => showToast(button.dataset.toast)));
}

document.addEventListener('DOMContentLoaded', init);
