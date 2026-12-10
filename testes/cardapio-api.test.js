import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarD1Falso } from './apoio/d1-falso.js';
import { aprovarPedido, cancelarPedido } from '../servidor/banco.js';
import { gerarToken, hashToken } from '../servidor/sessao.js';
import * as cardapio from '../functions/api/cardapio.js';

const AGORA = '2026-12-10T13:00:00.000Z';
const ANO_PASSADO = '2025-11-01T13:00:00.000Z';
const ambiente = (extra = {}) => ({ DB: criarD1Falso(), VENDA_LIGADA: 'sim', AGORA, ...extra });

async function pedido(env, email = 'maria@x.com') {
  const token = gerarToken();
  await env.DB.prepare('INSERT INTO sessoes (token_hash, email, expira_em, criado_em) VALUES (?, ?, ?, ?)')
    .bind(await hashToken(token), email, '2030-01-01T00:00:00.000Z', AGORA).run();
  return new Request('https://x.test/api/cardapio', { headers: { Cookie: `nf_sessao=${token}` } });
}

test('cardapio: venda desligada entrega sem login', async () => {
  const r = await cardapio.onRequestGet({ request: new Request('https://x.test/api/cardapio'), env: ambiente({ VENDA_LIGADA: 'nao' }) });
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(await r.json()));
});

test('cardapio: sem login -> 401', async () => {
  const r = await cardapio.onRequestGet({ request: new Request('https://x.test/api/cardapio'), env: ambiente() });
  assert.equal(r.status, 401);
});

test('cardapio: só o app -> 403 motivo cardapio', async () => {
  const env = ambiente();
  await aprovarPedido(env.DB, { pedidoId: 'P1', email: 'maria@x.com', itens: ['app'] }, AGORA);
  const r = await cardapio.onRequestGet({ request: await pedido(env), env });
  assert.equal(r.status, 403);
  assert.equal((await r.json()).motivo, 'cardapio');
});

test('cardapio: só o cardápio (app vencido) -> 403 motivo app', async () => {
  const env = ambiente();
  await aprovarPedido(env.DB, { pedidoId: 'P1', email: 'maria@x.com', itens: ['app'] }, ANO_PASSADO);
  await aprovarPedido(env.DB, { pedidoId: 'P2', email: 'maria@x.com', itens: ['cardapio'] }, AGORA);
  const r = await cardapio.onRequestGet({ request: await pedido(env), env });
  assert.equal(r.status, 403);
  assert.equal((await r.json()).motivo, 'app');
});

test('cardapio: app e cardápio ativos -> 200 sem cópia guardada', async () => {
  const env = ambiente();
  await aprovarPedido(env.DB, { pedidoId: 'P1', email: 'maria@x.com', itens: ['app', 'cardapio'] }, AGORA);
  const r = await cardapio.onRequestGet({ request: await pedido(env), env });
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(await r.json()));
  assert.match(r.headers.get('cache-control'), /no-store/);
});

test('cardapio: cardápio reembolsado -> 403 motivo cardapio', async () => {
  const env = ambiente();
  await aprovarPedido(env.DB, { pedidoId: 'P1', email: 'maria@x.com', itens: ['app'] }, AGORA);
  await aprovarPedido(env.DB, { pedidoId: 'P2', email: 'maria@x.com', itens: ['cardapio'] }, AGORA);
  await cancelarPedido(env.DB, { pedidoId: 'P2', itens: ['cardapio'], email: 'maria@x.com' }, AGORA);
  const r = await cardapio.onRequestGet({ request: await pedido(env), env });
  assert.equal(r.status, 403);
  assert.equal((await r.json()).motivo, 'cardapio');
});
