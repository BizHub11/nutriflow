// Lógica pura do app: sem acesso ao DOM, para poder ser testada no Node.

export function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function passaNoTempo(receita, tempo) {
  if (tempo === 'todos') return true;
  if (tempo === 'mais-30') return receita.tempoTotal > 30;
  return receita.tempoTotal <= Number(tempo);
}

export function filtrar(receitas, { categoria, tempo, momento, busca }) {
  const palavras = normalizar(busca).split(' ').filter(Boolean);
  return receitas.filter((r) => {
    if (r.categoria !== categoria) return false;
    if (!passaNoTempo(r, tempo)) return false;
    if (momento !== 'todos' && r.momento !== momento) return false;
    if (!palavras.length) return true;
    const texto = normalizar(`${r.titulo} ${(r.ingredientes || []).join(' ')}`);
    return palavras.every((p) => texto.includes(p));
  });
}

export function lerRota(hash) {
  if (hash === '#entrar') return { tela: 'entrar' };
  if (hash === '#cardapio') return { tela: 'cardapio', semana: null };
  const semana = /^#cardapio\/(.+)$/.exec(hash || '');
  if (semana) {
    try {
      return { tela: 'cardapio', semana: decodeURIComponent(semana[1]) };
    } catch {
      return { tela: 'cardapio', semana: semana[1] };
    }
  }
  const achado = /^#receita\/(.+)$/.exec(hash || '');
  if (!achado) return { tela: 'lista' };
  try {
    return { tela: 'receita', id: decodeURIComponent(achado[1]) };
  } catch {
    return { tela: 'receita', id: achado[1] }; // link truncado: vira "Receita não encontrada"
  }
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };

export function escaparHtml(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

const temTexto = (v) => typeof v === 'string' && v.trim() !== '';
const temLista = (v) => Array.isArray(v) && v.length > 0;

const NOTA_PREPARO_NUTRIFLOW = 'Preparo elaborado pelo FitCulinary a partir dos ingredientes.';

// Onde cada seção fica na página da receita (no computador: resumo em cima, ingredientes ao lado).
const COLUNAS = { 'Em resumo': 'topo', Ingredientes: 'lado', 'Utensílios': 'lado' };

export function montarSecoes(r) {
  const secoes = [
    ['Em resumo', 'passos', r.resumo, temLista],
    ['Ingredientes', 'lista', r.ingredientes, temLista],
    ['Utensílios', 'lista', r.utensilios, temLista],
    ['Antes de começar', 'texto', r.antesDeComecar, temTexto],
    ['Forno / calor', 'texto', r.calor, temTexto],
    ['Modo de preparo', 'passos', r.passos, temLista],
    ['Substituições', 'texto', r.substituicoes, temTexto],
    ['Dica', 'texto', r.dica, temTexto],
  ];
  return secoes
    .filter(([, , conteudo, tem]) => tem(conteudo))
    .map(([titulo, tipo, conteudo]) => {
      const secao = { titulo, tipo, conteudo, coluna: COLUNAS[titulo] || 'principal' };
      if (titulo === 'Modo de preparo' && r.origemPreparo === 'nutriflow') secao.nota = NOTA_PREPARO_NUTRIFLOW;
      return secao;
    });
}

const DIAS_DO_AVISO = 15;

// Decide o que o app mostra: receitas completas ou vitrine (com cadeados), e se há aviso de renovação.
export function decidirTela(eu) {
  if (!eu) return { modo: 'vitrine', aviso: null };
  if (!eu.vendaLigada) return { modo: 'completo', aviso: null };
  const app = eu.acessos?.app;
  if (!app?.ativo) return { modo: 'vitrine', aviso: null };
  const dias = app.diasRestantes;
  if (typeof dias !== 'number' || dias > DIAS_DO_AVISO) return { modo: 'completo', aviso: null };
  const [ano, mes, dia] = String(app.vence_em).split('-');
  return { modo: 'completo', aviso: { venceEm: `${dia}/${mes}/${ano}`, dias } };
}

// Na vitrine, receita sem ingredientes é a que está atrás do cadeado.
export function receitaTrancada(r) {
  return !r.ingredientes;
}

// Decide o que a área do Cardápio Semanal mostra. O cardápio só funciona junto com o app.
export function decidirCardapio(eu) {
  if (eu && eu.vendaLigada === false) return 'aberto';
  if (!eu?.conectado) return 'entrar';
  const app = !!eu.acessos?.app?.ativo;
  const cardapio = !!eu.acessos?.cardapio?.ativo;
  if (app && cardapio) return 'aberto';
  if (cardapio) return 'renovar-app';
  if (app) return 'comprar';
  return 'sem-app';
}

// A semana pedida no endereço; se não existir (ou não foi pedida), a primeira.
// Botões da tela de apresentação do cardápio. A compra do cardápio só aparece para quem já tem
// o app ativo: sem o app, o cardápio não funciona (quem ainda não comprou vê o app, com o
// cardápio como order bump no pagamento).
export function botoesCardapio(situacao) {
  if (situacao === 'entrar') return ['app', 'entrar'];
  if (situacao === 'sem-app') return ['app'];
  if (situacao === 'renovar-app') return ['renovar'];
  if (situacao === 'comprar') return ['cardapio'];
  return [];
}

export function escolherSemana(cardapios, id) {
  if (!Array.isArray(cardapios) || !cardapios.length) return null;
  return cardapios.find((s) => s.id === id) ?? cardapios[0];
}

// Compara duas respostas de /api/eu: diz se a tela precisa ser refeita (entrou, saiu, ou algum
// acesso mudou de situação ou de prazo). Resposta nova nula (falha de rede) não muda nada.
export function acessoMudou(antes, depois) {
  if (!depois) return false;
  if (!antes) return true;
  const resumo = (eu) => JSON.stringify([
    eu.vendaLigada, eu.conectado, eu.email ?? null,
    Object.keys(eu.acessos ?? {}).sort().map((p) => [p, Boolean(eu.acessos[p]?.ativo), eu.acessos[p]?.vence_em ?? null]),
  ]);
  return resumo(antes) !== resumo(depois);
}
