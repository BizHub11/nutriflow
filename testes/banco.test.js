import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarD1Falso } from './apoio/d1-falso.js';
import {
  registrarEvento, aprovarPedido, cancelarPedido, acessosDe, salvarCodigo, conferirCodigo,
  contarEnvios, registrarEnvio, criarSessao, emailDaSessao, apagarSessao,
} from '../servidor/banco.js';

const AGORA = '2026-12-08T13:00:00.000Z';
const EMAIL = 'maria@x.com';

test('aprovar grava uma linha ativa que vence em inicio + 365', async () => {
  const db = criarD1Falso();
  await aprovarPedido(db, { pedidoId: 'P1', email: EMAIL, itens: ['app'] }, AGORA);
  const linhas = await acessosDe(db, EMAIL);
  assert.equal(linhas.length, 1);
  assert.equal(linhas[0].situacao, 'ativo');
  assert.equal(linhas[0].produto, 'app');
  assert.equal(linhas[0].inicio, '2026-12-08');
  assert.equal(linhas[0].vence_em, '2027-12-08');
});

test('aviso repetido não duplica nem renova de novo', async () => {
  const db = criarD1Falso();
  const p = { pedidoId: 'P1', email: EMAIL, itens: ['app'] };
  await aprovarPedido(db, p, AGORA);
  await aprovarPedido(db, p, '2026-12-09T10:00:00.000Z');
  const linhas = await acessosDe(db, EMAIL);
  assert.equal(linhas.length, 1);
  assert.equal(linhas[0].vence_em, '2027-12-08');
});

test('renovação começa no vencimento do pedido ativo', async () => {
  const db = criarD1Falso();
  await aprovarPedido(db, { pedidoId: 'P1', email: EMAIL, itens: ['app'] }, AGORA);
  await aprovarPedido(db, { pedidoId: 'P2', email: EMAIL, itens: ['app'] }, '2027-06-01T10:00:00.000Z');
  const p2 = (await acessosDe(db, EMAIL)).find((l) => l.pedido_id === 'P2');
  assert.equal(p2.inicio, '2027-12-08');
  assert.equal(p2.vence_em, '2028-12-07');
});

test('compra depois de vencido começa hoje', async () => {
  const db = criarD1Falso();
  await aprovarPedido(db, { pedidoId: 'P1', email: EMAIL, itens: ['app'] }, AGORA);
  await aprovarPedido(db, { pedidoId: 'P2', email: EMAIL, itens: ['app'] }, '2028-01-10T10:00:00.000Z');
  const p2 = (await acessosDe(db, EMAIL)).find((l) => l.pedido_id === 'P2');
  assert.equal(p2.inicio, '2028-01-10');
});

test('renovação de outro produto não encadeia', async () => {
  const db = criarD1Falso();
  await aprovarPedido(db, { pedidoId: 'P1', email: EMAIL, itens: ['app'] }, AGORA);
  await aprovarPedido(db, { pedidoId: 'P2', email: EMAIL, itens: ['cardapio'] }, AGORA);
  const p2 = (await acessosDe(db, EMAIL)).find((l) => l.pedido_id === 'P2');
  assert.equal(p2.inicio, '2026-12-08');
});

test('aprovação repetida depois do cancelamento não reativa', async () => {
  const db = criarD1Falso();
  const p = { pedidoId: 'P1', email: EMAIL, itens: ['app'] };
  await aprovarPedido(db, p, AGORA);
  await cancelarPedido(db, { pedidoId: 'P1', itens: null }, AGORA);
  await aprovarPedido(db, p, '2026-12-09T10:00:00.000Z');
  const linhas = await acessosDe(db, EMAIL);
  assert.equal(linhas.length, 1);
  assert.equal(linhas[0].situacao, 'cancelado');
});

test('cancelar só um item do pedido mantém o outro ativo', async () => {
  const db = criarD1Falso();
  await aprovarPedido(db, { pedidoId: 'P1', email: EMAIL, itens: ['app', 'cardapio'] }, AGORA);
  await cancelarPedido(db, { pedidoId: 'P1', itens: ['cardapio'] }, AGORA);
  const linhas = await acessosDe(db, EMAIL);
  assert.equal(linhas.find((l) => l.produto === 'app').situacao, 'ativo');
  assert.equal(linhas.find((l) => l.produto === 'cardapio').situacao, 'cancelado');
});

test('reembolso que chega antes da aprovação grava cancelado e a aprovação não reativa', async () => {
  const db = criarD1Falso();
  await cancelarPedido(db, { pedidoId: 'P9', itens: ['app'], email: EMAIL }, AGORA);
  let linhas = await acessosDe(db, EMAIL);
  assert.equal(linhas.length, 1);
  assert.equal(linhas[0].situacao, 'cancelado');
  await aprovarPedido(db, { pedidoId: 'P9', email: EMAIL, itens: ['app'] }, '2026-12-09T10:00:00.000Z');
  linhas = await acessosDe(db, EMAIL);
  assert.equal(linhas.length, 1);
  assert.equal(linhas[0].situacao, 'cancelado');
});

test('cancelar sem itens e sem linhas não grava nada', async () => {
  const db = criarD1Falso();
  await cancelarPedido(db, { pedidoId: 'PX', itens: null }, AGORA);
  const r = await db.prepare('SELECT COUNT(*) AS n FROM acessos').first();
  assert.equal(r.n, 0);
});

test('pedido cancelado não conta para encadear renovação', async () => {
  const db = criarD1Falso();
  await aprovarPedido(db, { pedidoId: 'P1', email: EMAIL, itens: ['app'] }, AGORA);
  await cancelarPedido(db, { pedidoId: 'P1', itens: null }, AGORA);
  await aprovarPedido(db, { pedidoId: 'P2', email: EMAIL, itens: ['app'] }, AGORA);
  const p2 = (await acessosDe(db, EMAIL)).find((l) => l.pedido_id === 'P2');
  assert.equal(p2.inicio, '2026-12-08');
});

test('código certo dá ok e é apagado', async () => {
  const db = criarD1Falso();
  await salvarCodigo(db, EMAIL, 'h1', AGORA);
  assert.equal(await conferirCodigo(db, EMAIL, 'h1', AGORA), 'ok');
  assert.equal(await conferirCodigo(db, EMAIL, 'h1', AGORA), 'errado');
});

test('código inexistente dá errado', async () => {
  const db = criarD1Falso();
  assert.equal(await conferirCodigo(db, EMAIL, 'h1', AGORA), 'errado');
});

test('5 erros bloqueiam, até com o código certo', async () => {
  const db = criarD1Falso();
  await salvarCodigo(db, EMAIL, 'h1', AGORA);
  for (let i = 0; i < 5; i++) assert.equal(await conferirCodigo(db, EMAIL, 'ruim', AGORA), 'errado');
  assert.equal(await conferirCodigo(db, EMAIL, 'ruim', AGORA), 'bloqueado');
  assert.equal(await conferirCodigo(db, EMAIL, 'h1', AGORA), 'bloqueado');
});

test('código expira em 10 minutos', async () => {
  const db = criarD1Falso();
  await salvarCodigo(db, EMAIL, 'h1', AGORA);
  assert.equal(await conferirCodigo(db, EMAIL, 'h1', '2026-12-08T13:10:01.000Z'), 'expirado');
});

test('salvar novo código troca o anterior e zera as tentativas', async () => {
  const db = criarD1Falso();
  await salvarCodigo(db, EMAIL, 'h1', AGORA);
  await conferirCodigo(db, EMAIL, 'ruim', AGORA);
  await salvarCodigo(db, EMAIL, 'h2', AGORA);
  assert.equal(await conferirCodigo(db, EMAIL, 'h1', AGORA), 'errado');
  assert.equal(await conferirCodigo(db, EMAIL, 'h2', AGORA), 'ok');
});

test('contarEnvios conta só depois de desdeISO', async () => {
  const db = criarD1Falso();
  await registrarEnvio(db, 'email:a@x.com', '2026-12-08T10:00:00.000Z');
  await registrarEnvio(db, 'email:a@x.com', '2026-12-08T12:30:00.000Z');
  await registrarEnvio(db, 'ip:1.1.1.1', '2026-12-08T12:30:00.000Z');
  assert.equal(await contarEnvios(db, 'email:a@x.com', '2026-12-08T12:00:00.000Z'), 1);
  assert.equal(await contarEnvios(db, 'email:a@x.com', '2026-12-08T09:00:00.000Z'), 2);
});

test('sessão criada vale, expira em 30 dias e pode ser apagada', async () => {
  const db = criarD1Falso();
  await criarSessao(db, 't1', EMAIL, AGORA);
  assert.equal(await emailDaSessao(db, 't1', '2027-01-06T13:00:00.000Z'), EMAIL);
  assert.equal(await emailDaSessao(db, 't1', '2027-01-08T13:00:01.000Z'), null);
  await apagarSessao(db, 't1');
  assert.equal(await emailDaSessao(db, 't1', AGORA), null);
  assert.equal(await emailDaSessao(db, 'inexistente', AGORA), null);
});

test('registrarEvento grava e apaga eventos com mais de 90 dias', async () => {
  const db = criarD1Falso();
  await db.prepare('INSERT INTO eventos_kiwify (recebido_em, tipo, pedido_id, corpo) VALUES (?, ?, ?, ?)')
    .bind('2026-08-01T00:00:00.000Z', 'velho', 'P0', '{}').run();
  await registrarEvento(db, { tipo: 'order_approved', pedidoId: 'P1', corpo: '{"a":1}' }, AGORA);
  const { results } = await db.prepare('SELECT tipo, pedido_id, corpo FROM eventos_kiwify').all();
  assert.deepEqual(results, [{ tipo: 'order_approved', pedido_id: 'P1', corpo: '{"a":1}' }]);
});

test('texto malicioso vai como dado, não como SQL', async () => {
  const db = criarD1Falso();
  const feio = "x'); DROP TABLE acessos; --";
  await aprovarPedido(db, { pedidoId: feio, email: EMAIL, itens: ['app'] }, AGORA);
  assert.equal((await acessosDe(db, EMAIL)).length, 1);
});

test('palpites em paralelo não furam o limite e só um código certo dá ok', async () => {
  const db = criarD1Falso();
  await salvarCodigo(db, EMAIL, 'h1', AGORA);
  const palpites = ['h1', 'h1', 'h1', 'x1', 'x2', 'x3', 'x4', 'x5', 'x6', 'x7'];
  const r = await Promise.all(palpites.map((h) => conferirCodigo(db, EMAIL, h, AGORA)));
  assert.ok(r.filter((x) => x === 'ok').length <= 1);
  const linha = await db.prepare('SELECT tentativas FROM codigos WHERE email = ?').bind(EMAIL).first();
  assert.ok(!linha || linha.tentativas <= 5);
});

test('e-mail é normalizado em todas as operações', async () => {
  const db = criarD1Falso();
  await aprovarPedido(db, { pedidoId: 'P1', email: ' Maria@X.com ', itens: ['app'] }, AGORA);
  const linhas = await acessosDe(db, 'maria@x.com');
  assert.equal(linhas.length, 1);
  assert.equal(linhas[0].email, 'maria@x.com');
  assert.equal((await acessosDe(db, ' MARIA@x.com')).length, 1);
  await salvarCodigo(db, ' Maria@X.com', 'h', AGORA);
  assert.equal(await conferirCodigo(db, 'MARIA@x.com ', 'h', AGORA), 'ok');
  await criarSessao(db, 't', ' Maria@X.com', AGORA);
  assert.equal(await emailDaSessao(db, 't', AGORA), 'maria@x.com');
  await cancelarPedido(db, { pedidoId: 'P7', itens: ['app'], email: ' Ana@X.com' }, AGORA);
  assert.equal((await acessosDe(db, 'ana@x.com')).length, 1);
});
