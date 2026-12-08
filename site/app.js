import { filtrar, lerRota, escaparHtml as esc, montarSecoes, decidirTela, receitaTrancada } from './js/receitas.js?v=7';
import { CONFIG } from './config.js?v=7';

const TITULO_PADRAO = document.title;
const estado = { categoria: 'salgadas', tempo: 'todos', momento: 'todos', busca: '' };
let receitas = [];
let eu = null; // resposta de /api/eu (ou null se a API não respondeu)
const linkCompra = /^https?:\/\//.test(CONFIG.checkoutApp) ? CONFIG.checkoutApp : '';
let rolagemDaLista = 0;

const $ = (seletor) => document.querySelector(seletor);
const fotoPadrao = (categoria) => `fotos/_padrao-${categoria === 'doces' ? 'doces' : 'salgadas'}.webp`;
const imagem = (r, classe, carregamento) =>
  `<img class="${classe}" src="${esc(r.foto)}" data-padrao="${fotoPadrao(r.categoria)}" alt="Foto ilustrativa de ${esc(r.titulo)}" loading="${carregamento}">`;

function cartao(r) {
  const trancada = receitaTrancada(r);
  const selo = trancada ? '<span class="selo-cadeado"><span aria-hidden="true">🔒</span> Completo</span>' : '';
  const nutrientes = (r.nutrientes || []).slice(0, 3).map((n) => `<li>${esc(n)}</li>`).join('');
  return `<a class="cartao${trancada ? ' cartao-trancado' : ''}" href="#receita/${encodeURIComponent(r.id)}">
      <div class="cartao-foto">${imagem(r, 'foto', 'lazy')}<span class="selo-tempo">${esc(r.tempoTotal)} min</span>${selo}</div>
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

function renderizarTrancada(r) {
  const resumo = montarSecoes(r).filter((x) => x.titulo === 'Em resumo').map(secaoHtml).join('');
  const comprar = linkCompra
    ? `<a class="botao botao-link-azul" href="${esc(linkCompra)}" target="_blank" rel="noopener noreferrer">Liberar acesso</a>`
    : '';
  $('#tela-receita').innerHTML = `
    <a class="voltar" href="#">← Voltar às receitas</a>
    <div class="receita-topo">
      ${imagem(r, 'receita-foto', 'eager')}
      <div class="receita-cabecalho">
        <span class="momento">${esc(r.categoria === 'doces' ? 'Doce' : 'Salgada')}, para ${esc(r.momento)}</span>
        <h1 tabindex="-1">${esc(r.titulo)}</h1>
        <dl class="ficha"><div><dt>Tempo total</dt><dd>${esc(r.tempoTotal)} min</dd></div></dl>
        <ul class="nutrientes">${(r.nutrientes || []).map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
      </div>
    </div>
    <div class="trancada">
      <h2><span aria-hidden="true">🔒</span> Receita completa no FitCulinary</h2>
      <p>Ingredientes, utensílios e modo de preparo passo a passo ficam liberados para quem tem acesso.</p>
      <div class="trancada-acoes">${comprar}<a class="botao botao-contorno" href="#entrar">Já comprei, entrar</a></div>
    </div>
    <div class="receita-corpo">${resumo ? `<div class="receita-resumo">${resumo}</div>` : ''}</div>`;
}

function renderizarReceita(r) {
  if (receitaTrancada(r)) return renderizarTrancada(r);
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
  const naEntrada = rota.tela === 'entrar';
  const listaVisivel = !$('#tela-lista').hidden;
  if ((naReceita || naEntrada) && listaVisivel) rolagemDaLista = window.scrollY;
  $('#aviso').hidden = !(rota.tela === 'receita' && !receita);
  $('#aviso').textContent = 'Receita não encontrada. Veja as outras receitas abaixo.';
  $('#tela-lista').hidden = naReceita || naEntrada;
  $('#tela-receita').hidden = !naReceita;
  $('#tela-entrar').hidden = !naEntrada;
  if (naReceita) {
    veioDaLista = listaVisivel;
    idAberto = receita.id;
    renderizarReceita(receita);
    document.title = `${receita.titulo} — FitCulinary`;
    window.scrollTo(0, 0);
    $('#tela-receita h1').focus({ preventScroll: true });
  } else if (naEntrada) {
    document.title = 'Entrar — FitCulinary';
    window.scrollTo(0, 0);
    abrirEntrada();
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

// ---- Entrar com e-mail e código ----
const FRASE_ENTRAR = 'Se esse e-mail tiver acesso, o código chega em instantes.';
const ESPERA_REENVIO = 60;
let emailDigitado = '';
let relogio = null;

async function chamar(url, corpo) {
  const resposta = await fetch(url, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo || {}),
  });
  let dados = {};
  try { dados = await resposta.json(); } catch { /* resposta sem JSON */ }
  return { ok: resposta.ok, dados };
}

function mostrarErroEntrar(texto) {
  $('#entrar-erro').textContent = texto || '';
  $('#entrar-erro').hidden = !texto;
}

function contarReenvio(segundos) {
  clearInterval(relogio);
  const botao = $('#reenviar');
  const atualizar = () => {
    botao.disabled = segundos > 0;
    botao.textContent = segundos > 0 ? `Enviar o código de novo (${segundos} s)` : 'Enviar o código de novo';
    if (segundos <= 0) clearInterval(relogio);
    segundos -= 1;
  };
  atualizar();
  relogio = setInterval(atualizar, 1000);
}

function abrirEntrada() {
  clearInterval(relogio);
  mostrarErroEntrar('');
  $('#form-email').hidden = false;
  $('#form-codigo').hidden = true;
  $('#campo-codigo').value = '';
  $('#tela-entrar h1').focus({ preventScroll: true });
}

async function enviarCodigo() {
  mostrarErroEntrar('');
  try {
    const { ok, dados } = await chamar('/api/entrar', { email: emailDigitado });
    if (!ok) { mostrarErroEntrar(dados.erro || 'Não foi possível enviar agora. Tente de novo em instantes.'); return; }
    $('#msg-codigo').textContent = dados.mensagem || FRASE_ENTRAR;
    $('#form-email').hidden = true;
    $('#form-codigo').hidden = false;
    contarReenvio(ESPERA_REENVIO);
    $('#campo-codigo').focus();
  } catch {
    mostrarErroEntrar('Não foi possível enviar agora. Tente de novo em instantes.');
  }
}

async function confirmarCodigo(e) {
  e.preventDefault();
  mostrarErroEntrar('');
  try {
    const { ok, dados } = await chamar('/api/confirmar', { email: emailDigitado, codigo: $('#campo-codigo').value.trim() });
    if (!ok) { mostrarErroEntrar(dados.erro || 'Não foi possível entrar agora. Tente de novo.'); return; }
  } catch {
    mostrarErroEntrar('Não foi possível entrar agora. Tente de novo.');
    return;
  }
  try {
    await carregar();
  } catch {
    mostrarErroEntrar('Você entrou, mas não conseguimos carregar as receitas agora. Recarregue a página.');
    return;
  }
  location.hash = '';
}

// ---- Topo: "Entrar" ou menu da conta; faixa de renovação ----
function desenharConta(tela) {
  const nav = $('#conta');
  const faixa = $('#faixa');
  nav.hidden = !eu?.vendaLigada;
  if (eu?.vendaLigada && eu.conectado) {
    nav.innerHTML = '<details class="menu-conta"><summary></summary><div class="menu-conta-lista"><button type="button" id="sair">Sair</button></div></details>';
    nav.querySelector('summary').textContent = eu.email;
  } else if (eu?.vendaLigada) {
    nav.innerHTML = '<a class="botao-entrar" href="#entrar">Entrar</a>';
  } else {
    nav.innerHTML = '';
  }
  faixa.hidden = !tela.aviso;
  if (tela.aviso) {
    const renovar = linkCompra ? ` <a href="${esc(linkCompra)}" target="_blank" rel="noopener noreferrer">Renovar</a>` : '';
    faixa.innerHTML = `Seu acesso vence em ${esc(tela.aviso.venceEm.slice(0, 5))}.${renovar}`;
  }
}

async function lerJson(url) {
  const resposta = await fetch(url, { credentials: 'same-origin' });
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
  return resposta.json();
}

// Escolhe a lista certa. Se /api/eu falhar, tenta as receitas completas antes de cair na vitrine.
async function carregar() {
  try { eu = await lerJson('/api/eu'); } catch { eu = null; }
  const tela = decidirTela(eu);
  let completo = tela.modo === 'completo' || eu === null;
  try {
    receitas = completo ? await lerJson('/api/receitas') : await lerJson('dados/vitrine.json');
  } catch (erro) {
    if (!completo) throw erro;
    completo = false;
    receitas = await lerJson('dados/vitrine.json');
  }
  desenharConta(completo ? tela : { ...tela, aviso: null });
  renderizarLista();
}

function ligarEntrada() {
  $('#form-email').addEventListener('submit', (e) => {
    e.preventDefault();
    emailDigitado = $('#campo-email').value.trim();
    if (!emailDigitado) { mostrarErroEntrar('Digite o e-mail da sua compra.'); return; }
    enviarCodigo();
  });
  $('#form-codigo').addEventListener('submit', confirmarCodigo);
  $('#reenviar').addEventListener('click', enviarCodigo);
  $('#trocar-email').addEventListener('click', abrirEntrada);
  $('#conta').addEventListener('click', async (e) => {
    if (!e.target.closest('#sair')) return;
    try { await chamar('/api/sair'); } catch { /* o cookie vence sozinho */ }
    await carregar().catch(() => {});
    location.hash = '';
    mostrar(lerRota(location.hash));
  });
  document.addEventListener('click', (e) => {
    const menu = document.querySelector('.menu-conta');
    if (menu && !menu.contains(e.target)) menu.open = false;
  });
}

async function iniciar() {
  ligarEventos();
  ligarEntrada();
  try {
    await carregar();
  } catch (erro) {
    console.error('Não foi possível carregar as receitas.', erro);
    $('#contagem').textContent = 'Não foi possível carregar as receitas. Recarregue a página.';
    return;
  }
  mostrar(lerRota(location.hash));
}

iniciar();
