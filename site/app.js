import { filtrar, lerRota, escaparHtml as esc, montarSecoes } from './js/receitas.js?v=5';

const TITULO_PADRAO = document.title;
const estado = { categoria: 'salgadas', tempo: 'todos', momento: 'todos', busca: '' };
let receitas = [];
let rolagemDaLista = 0;

const $ = (seletor) => document.querySelector(seletor);
const fotoPadrao = (categoria) => `fotos/_padrao-${categoria === 'doces' ? 'doces' : 'salgadas'}.webp`;
const imagem = (r, classe, carregamento) =>
  `<img class="${classe}" src="${esc(r.foto)}" data-padrao="${fotoPadrao(r.categoria)}" alt="Foto ilustrativa de ${esc(r.titulo)}" loading="${carregamento}">`;

function cartao(r) {
  const nutrientes = (r.nutrientes || []).slice(0, 3).map((n) => `<li>${esc(n)}</li>`).join('');
  return `<a class="cartao" href="#receita/${encodeURIComponent(r.id)}">
      <div class="cartao-foto">${imagem(r, 'foto', 'lazy')}<span class="selo-tempo">${esc(r.tempoTotal)} min</span></div>
      <div class="cartao-corpo">
        <span class="momento">${esc(r.momento)}</span>
        <h3>${esc(r.titulo)}</h3>
        <ul class="nutrientes">${nutrientes}</ul>
      </div>
    </a>`;
}

function renderizarLista() {
  const achadas = filtrar(receitas, estado);
  $('#contagem').textContent = `${achadas.length} ${achadas.length === 1 ? 'receita' : 'receitas'}`;
  $('#lista').innerHTML = achadas.map(cartao).join('');
  $('#lista').hidden = achadas.length === 0;
  $('#vazio').hidden = achadas.length !== 0;
}

const classeSecao = (titulo) => `secao-${titulo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '')}`;

function secaoHtml({ titulo, tipo, conteudo, nota }) {
  let corpo;
  if (tipo === 'lista') corpo = `<ul>${conteudo.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
  else if (tipo === 'passos') corpo = `<ol class="passos">${conteudo.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>`;
  else corpo = `<p>${esc(conteudo)}</p>`;
  const aviso = nota ? `<p class="nota-secao">${esc(nota)}</p>` : '';
  return `<section class="secao ${classeSecao(titulo)}"><h2>${esc(titulo)}</h2>${corpo}${aviso}</section>`;
}

function renderizarReceita(r) {
  const dados = [
    r.rendimento && ['Rendimento', r.rendimento],
    r.tempoAtivo != null && ['Preparo ativo', `${r.tempoAtivo} min`],
    ['Tempo total', `${r.tempoTotal} min`],
  ].filter(Boolean);
  const fonte = r.fonte && /^https?:\/\//.test(r.fonte.url)
    ? `<p class="fonte">Fonte: <a href="${esc(r.fonte.url)}" target="_blank" rel="noopener noreferrer">${esc(r.fonte.nome || r.fonte.url)} ↗</a></p>`
    : '';
  const secoes = montarSecoes(r);
  const grupo = (coluna, classe) => {
    const html = secoes.filter((s) => s.coluna === coluna).map(secaoHtml).join('');
    return html ? `<div class="${classe}">${html}</div>` : '';
  };
  $('#tela-receita').innerHTML = `
    <a class="voltar" href="#">← Voltar às receitas</a>
    <div class="receita-topo">
      ${imagem(r, 'receita-foto', 'eager')}
      <div class="receita-cabecalho">
        <span class="momento">${esc(r.categoria === 'doces' ? 'Doce' : 'Salgada')}, para ${esc(r.momento)}</span>
        <h1 tabindex="-1">${esc(r.titulo)}</h1>
        <dl class="ficha">${dados.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <ul class="nutrientes">${(r.nutrientes || []).map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
        ${fonte}
      </div>
    </div>
    <div class="receita-corpo">
      ${grupo('topo', 'receita-resumo')}
      ${grupo('lado', 'receita-lado')}
      ${grupo('principal', 'receita-principal')}
    </div>`;
}

// true quando a receita aberta veio da lista: aí "Voltar" usa o histórico e o botão voltar do celular sai do app.
let veioDaLista = false;
let idAberto = null;

function mostrar(rota) {
  const receita = rota.tela === 'receita' ? receitas.find((r) => r.id === rota.id) : null;
  const naReceita = Boolean(receita);
  const listaVisivel = !$('#tela-lista').hidden;
  if (naReceita && listaVisivel) rolagemDaLista = window.scrollY;
  $('#aviso').hidden = !(rota.tela === 'receita' && !receita);
  $('#aviso').textContent = 'Receita não encontrada. Veja as outras receitas abaixo.';
  $('#tela-lista').hidden = naReceita;
  $('#tela-receita').hidden = !naReceita;
  if (naReceita) {
    veioDaLista = listaVisivel;
    idAberto = receita.id;
    renderizarReceita(receita);
    document.title = `${receita.titulo} — FitCulinary`;
    window.scrollTo(0, 0);
    $('#tela-receita h1').focus({ preventScroll: true });
  } else {
    document.title = TITULO_PADRAO;
    window.scrollTo(0, rolagemDaLista);
    const cartao = idAberto && document.querySelector(`.cartao[href="#receita/${encodeURIComponent(idAberto)}"]`);
    if (cartao) cartao.focus({ preventScroll: true });
    idAberto = null;
  }
}

function esconderAviso() {
  $('#aviso').hidden = true;
}

function marcar(botoes, ativo, classe) {
  botoes.forEach((b) => {
    b.classList.toggle(classe, b === ativo);
    b.setAttribute('aria-pressed', String(b === ativo));
  });
}

function ativarChips(seletor, chave) {
  const chips = [...document.querySelectorAll(`${seletor} .chip`)];
  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      estado[chave] = chip.dataset.valor;
      marcar(chips, chip, 'ativo');
      esconderAviso();
      renderizarLista();
    });
  });
}

function ligarEventos() {
  const abas = [...document.querySelectorAll('.aba')];
  abas.forEach((aba) => {
    aba.addEventListener('click', () => {
      estado.categoria = aba.dataset.categoria;
      marcar(abas, aba, 'ativa');
      esconderAviso();
      renderizarLista();
    });
  });
  ativarChips('#filtro-tempo', 'tempo');
  ativarChips('#filtro-momento', 'momento');
  $('#busca').addEventListener('input', (e) => { estado.busca = e.target.value; esconderAviso(); renderizarLista(); });
  $('#limpar').addEventListener('click', () => {
    Object.assign(estado, { tempo: 'todos', momento: 'todos', busca: '' });
    $('#busca').value = '';
    for (const id of ['#filtro-tempo', '#filtro-momento']) {
      const chips = [...document.querySelectorAll(`${id} .chip`)];
      marcar(chips, chips.find((c) => c.dataset.valor === 'todos'), 'ativo');
    }
    esconderAviso();
    renderizarLista();
  });
  // "Voltar": se a receita foi aberta pela lista, volta no histórico (não empilha uma entrada nova).
  $('#tela-receita').addEventListener('click', (e) => {
    if (!e.target.closest('.voltar')) return;
    e.preventDefault();
    if (veioDaLista) history.back();
    else location.hash = '';
  });
  // Foto que não carrega: troca pela foto padrão da categoria.
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (img.tagName === 'IMG' && img.dataset.padrao && !img.src.endsWith(img.dataset.padrao)) img.src = img.dataset.padrao;
  }, true);
  window.addEventListener('hashchange', () => mostrar(lerRota(location.hash)));
}

async function iniciar() {
  ligarEventos();
  try {
    const resposta = await fetch('dados/receitas.json');
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    receitas = await resposta.json();
  } catch (erro) {
    console.error('Não foi possível carregar as receitas.', erro);
    $('#contagem').textContent = 'Não foi possível carregar as receitas. Recarregue a página.';
    return;
  }
  renderizarLista();
  mostrar(lerRota(location.hash));
}

iniciar();
