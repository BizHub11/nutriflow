import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizar, filtrar, lerRota, escaparHtml, montarSecoes, decidirTela, receitaTrancada, decidirCardapio, escolherSemana, botoesCardapio, acessoMudou } from '../site/js/receitas.js';

const r = (titulo, extra = {}) => ({
  id: titulo, titulo, categoria: 'salgadas', momento: 'lanche', tempoTotal: 15,
  ingredientes: [], ...extra,
});
const RECEITAS = [
  r('Pão de Aveia com Iogurte', { ingredientes: ['farelo de aveia', 'ovos'], tempoTotal: 40 }),
  r('Frango com cenoura', { ingredientes: ['peito de frango', 'cenoura'], tempoTotal: 10, momento: 'almoço/jantar' }),
  r('Frango grelhado', { ingredientes: ['frango'], tempoTotal: 20 }),
  r('Brigadeiro Fit', { categoria: 'doces', ingredientes: ['banana', 'cacau'], tempoTotal: 30 }),
];
const TODOS = { categoria: 'salgadas', tempo: 'todos', momento: 'todos', busca: '' };
const titulos = (lista) => lista.map((x) => x.titulo);

test('normalizar tira acentos, maiúsculas e espaços extras', () => {
  assert.equal(normalizar('  PÃO  de Açúcar '), 'pao de acucar');
});

test('busca ignora acento, maiúsculas e espaços', () => {
  assert.deepEqual(titulos(filtrar(RECEITAS, { ...TODOS, busca: '  PAO ' })), ['Pão de Aveia com Iogurte']);
});

test('busca com várias palavras exige todas, em título ou ingredientes', () => {
  assert.deepEqual(titulos(filtrar(RECEITAS, { ...TODOS, busca: 'frango cenoura' })), ['Frango com cenoura']);
});

test('busca vazia não filtra', () => {
  assert.equal(filtrar(RECEITAS, TODOS).length, 3);
});

test('filtro de tempo até 10 minutos', () => {
  assert.deepEqual(titulos(filtrar(RECEITAS, { ...TODOS, tempo: '10' })), ['Frango com cenoura']);
});

test('filtro de tempo acima de 30 minutos', () => {
  assert.deepEqual(titulos(filtrar(RECEITAS, { ...TODOS, tempo: 'mais-30' })), ['Pão de Aveia com Iogurte']);
});

test('categoria sempre filtra', () => {
  assert.deepEqual(titulos(filtrar(RECEITAS, { ...TODOS, categoria: 'doces' })), ['Brigadeiro Fit']);
});

test('momento filtra, e "todos" não filtra', () => {
  assert.deepEqual(titulos(filtrar(RECEITAS, { ...TODOS, momento: 'almoço/jantar' })), ['Frango com cenoura']);
});

test('lerRota reconhece a tela da receita', () => {
  assert.deepEqual(lerRota('#receita/file-de-tilapia'), { tela: 'receita', id: 'file-de-tilapia' });
});

test('lerRota manda endereços vazios, antigos ou incompletos para a lista', () => {
  for (const hash of ['', '#descomplica', '#receita/']) {
    assert.deepEqual(lerRota(hash), { tela: 'lista' }, hash);
  }
});

test('lerRota não quebra com link truncado', () => {
  assert.deepEqual(lerRota('#receita/%E0%A4%A'), { tela: 'receita', id: '%E0%A4%A' });
});

test('montarSecoes abre com o resumo da receita', () => {
  const secoes = montarSecoes({ resumo: ['Bata.', 'Asse.'], ingredientes: ['2 ovos'], passos: ['Bata tudo.'] });
  assert.deepEqual(secoes[0], { titulo: 'Em resumo', tipo: 'passos', conteudo: ['Bata.', 'Asse.'], coluna: 'topo' });
});

test('escaparHtml neutraliza HTML', () => {
  assert.equal(escaparHtml('<b>"A&B"</b>'), '&lt;b&gt;&quot;A&amp;B&quot;&lt;/b&gt;');
  assert.equal(escaparHtml(null), '');
});

test('preparo elaborado pelo FitCulinary ganha um aviso no modo de preparo', () => {
  const secoes = montarSecoes({ ingredientes: ['2 ovos'], passos: ['Bata.'], origemPreparo: 'nutriflow' });
  const preparo = secoes.find((s) => s.titulo === 'Modo de preparo');
  assert.equal(preparo.nota, 'Preparo elaborado pelo FitCulinary a partir dos ingredientes.');
  assert.equal(secoes.find((s) => s.titulo === 'Ingredientes').nota, undefined);
});

test('montarSecoes omite seções vazias', () => {
  const secoes = montarSecoes({
    ingredientes: ['2 ovos'], utensilios: [], antesDeComecar: '', calor: 'Forno a 180 °C',
    passos: ['Bata.'], substituicoes: 'Troque X.', dica: null,
  });
  const nomes = secoes.map((s) => s.titulo);
  assert.ok(!nomes.includes('Utensílios'));
  assert.ok(!nomes.includes('Antes de começar'));
  assert.ok(!nomes.includes('Dica'));
  assert.ok(nomes.includes('Substituições'));
  assert.deepEqual(nomes, ['Ingredientes', 'Forno / calor', 'Modo de preparo', 'Substituições']);
});

test('montarSecoes diz em que coluna cada seção fica', () => {
  const secoes = montarSecoes({
    resumo: ['Bata.'], ingredientes: ['2 ovos'], utensilios: ['Tigela'], antesDeComecar: 'Pré-aqueça.',
    calor: 'Forno a 180 °C', passos: ['Bata.'], substituicoes: 'Troque X.', dica: 'Sirva quente.',
  });
  const colunas = Object.fromEntries(secoes.map((s) => [s.titulo, s.coluna]));
  assert.deepEqual(colunas, {
    'Em resumo': 'topo', Ingredientes: 'lado', 'Utensílios': 'lado', 'Antes de começar': 'principal',
    'Forno / calor': 'principal', 'Modo de preparo': 'principal', 'Substituições': 'principal', Dica: 'principal',
  });
});

const HOJE = '2026-12-08';

test('decidirTela: com a venda desligada o app é completo, sem aviso', () => {
  assert.deepEqual(decidirTela({ vendaLigada: false }, HOJE), { modo: 'completo', aviso: null });
});

test('decidirTela: venda ligada e sem acesso mostra a vitrine', () => {
  assert.deepEqual(
    decidirTela({ vendaLigada: true, conectado: false, acessos: {} }, HOJE),
    { modo: 'vitrine', aviso: null });
});

test('decidirTela: acesso ativo perto de vencer ganha aviso com data', () => {
  const eu = { vendaLigada: true, conectado: true, acessos: { app: { ativo: true, vence_em: '2026-12-18', diasRestantes: 10 } } };
  assert.deepEqual(decidirTela(eu, HOJE), { modo: 'completo', aviso: { venceEm: '18/12/2026', dias: 10 } });
});

test('decidirTela: acesso ativo com mais de 15 dias não tem aviso', () => {
  const eu = { vendaLigada: true, acessos: { app: { ativo: true, vence_em: '2027-12-01', diasRestantes: 358 } } };
  assert.deepEqual(decidirTela(eu, HOJE), { modo: 'completo', aviso: null });
});

test('decidirTela: exatamente 15 dias ainda avisa', () => {
  const eu = { vendaLigada: true, acessos: { app: { ativo: true, vence_em: '2026-12-23', diasRestantes: 15 } } };
  assert.equal(decidirTela(eu, HOJE).aviso.dias, 15);
});

test('decidirTela: acesso vencido (inativo) volta para a vitrine', () => {
  const eu = { vendaLigada: true, conectado: true, acessos: { app: { ativo: false, vence_em: '2026-12-01', diasRestantes: 0 } } };
  assert.deepEqual(decidirTela(eu, HOJE), { modo: 'vitrine', aviso: null });
});

test('decidirTela: sem resposta da API cai na vitrine', () => {
  assert.deepEqual(decidirTela(null, HOJE), { modo: 'vitrine', aviso: null });
});

test('receitaTrancada: item da vitrine sem amostra é trancado, com ingredientes não', () => {
  assert.equal(receitaTrancada({ id: 'a', titulo: 'A', amostra: false }), true);
  assert.equal(receitaTrancada({ id: 'a', titulo: 'A', amostra: true, ingredientes: ['x'] }), false);
});

test('na vitrine, a busca por ingrediente não encontra receita trancada, só pelo título', () => {
  const lista = [r('Bolo de cenoura'), r('Sopa', { ingredientes: ['cenoura'] })].map((x, i) => (i === 0 ? { ...x, ingredientes: undefined } : x));
  assert.deepEqual(titulos(filtrar(lista, { ...TODOS, busca: 'cenoura' })), ['Bolo de cenoura', 'Sopa']);
  assert.deepEqual(titulos(filtrar(lista, { ...TODOS, busca: 'sopa' })), ['Sopa']);
});

test('lerRota reconhece a tela de entrar', () => {
  assert.deepEqual(lerRota('#entrar'), { tela: 'entrar' });
});

test('lerRota reconhece o cardápio, com e sem semana', () => {
  assert.deepEqual(lerRota('#cardapio'), { tela: 'cardapio', semana: null });
  assert.deepEqual(lerRota('#cardapio/semana-2'), { tela: 'cardapio', semana: 'semana-2' });
  assert.deepEqual(lerRota('#cardapio/semana%201'), { tela: 'cardapio', semana: 'semana 1' });
});

test('decidirCardapio: cada situação', () => {
  const ativo = { ativo: true };
  const vencido = { ativo: false };
  assert.equal(decidirCardapio({ vendaLigada: false, conectado: false, acessos: {} }), 'aberto');
  assert.equal(decidirCardapio(null), 'entrar');
  assert.equal(decidirCardapio({ vendaLigada: true, conectado: false, acessos: {} }), 'entrar');
  assert.equal(decidirCardapio({ vendaLigada: true, conectado: true, acessos: { app: ativo, cardapio: ativo } }), 'aberto');
  assert.equal(decidirCardapio({ vendaLigada: true, conectado: true, acessos: { app: vencido, cardapio: ativo } }), 'renovar-app');
  assert.equal(decidirCardapio({ vendaLigada: true, conectado: true, acessos: { cardapio: ativo } }), 'renovar-app');
  assert.equal(decidirCardapio({ vendaLigada: true, conectado: true, acessos: { app: ativo } }), 'comprar');
  assert.equal(decidirCardapio({ vendaLigada: true, conectado: true, acessos: { app: ativo, cardapio: vencido } }), 'comprar');
  assert.equal(decidirCardapio({ vendaLigada: true, conectado: true, acessos: {} }), 'sem-app');
});

test('escolherSemana: a pedida, senão a primeira; nada com lista vazia', () => {
  const lista = [{ id: 'semana-1' }, { id: 'semana-2' }];
  assert.equal(escolherSemana(lista, 'semana-2').id, 'semana-2');
  assert.equal(escolherSemana(lista, 'semana-9').id, 'semana-1');
  assert.equal(escolherSemana(lista, null).id, 'semana-1');
  assert.equal(escolherSemana([], 'semana-1'), null);
  assert.equal(escolherSemana(null, null), null);
});

test('botoesCardapio: só quem tem o app ativo vê a compra do cardápio', () => {
  assert.deepEqual(botoesCardapio('entrar'), ['app', 'entrar']);
  assert.deepEqual(botoesCardapio('sem-app'), ['app']);
  assert.deepEqual(botoesCardapio('renovar-app'), ['renovar']);
  assert.deepEqual(botoesCardapio('comprar'), ['cardapio']);
  assert.deepEqual(botoesCardapio('aberto'), []);
});

test('acessoMudou: só quando entrar, sair ou um acesso muda de situação ou de prazo', () => {
  const base = { vendaLigada: true, conectado: true, email: 'a@b.com',
    acessos: { app: { ativo: true, vence_em: '2027-12-10', diasRestantes: 365 } } };
  const igual = JSON.parse(JSON.stringify(base));
  igual.acessos.app.diasRestantes = 364; // o dia virou: não precisa redesenhar
  assert.equal(acessoMudou(base, igual), false);
  const comCardapio = { ...base, acessos: { ...base.acessos, cardapio: { ativo: true, vence_em: '2027-12-10' } } };
  assert.equal(acessoMudou(base, comCardapio), true);
  const vencido = { ...base, acessos: { app: { ativo: false, vence_em: '2027-12-10' } } };
  assert.equal(acessoMudou(base, vencido), true);
  const renovado = { ...base, acessos: { app: { ativo: true, vence_em: '2028-12-10' } } };
  assert.equal(acessoMudou(base, renovado), true);
  assert.equal(acessoMudou(base, { ...base, conectado: false, email: null, acessos: {} }), true);
  assert.equal(acessoMudou(null, base), true);
  assert.equal(acessoMudou(base, null), false); // falha de rede: mantém a tela como está
});
