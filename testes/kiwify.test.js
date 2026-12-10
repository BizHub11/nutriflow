import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assinaturaValida, lerAviso } from '../servidor/kiwify.js';

const MAPA = { 'ID-APP': 'app', 'ID-BUMP': 'cardapio' };
const ler = (nome) => JSON.parse(readFileSync(new URL(`./fixtures/${nome}.json`, import.meta.url), 'utf8'));

// Vetor de teste publicado na documentação da Kiwify.
const CORPO = '{"order_id":"9b1c2d3e-0000-4000-8000-000000000001","order_status":"paid","webhook_event_type":"order_approved"}';
const TOKEN = 'kiwify-token-de-teste';
const ASSINATURA = 'bf18f352a4f981b91dfa3f6d8742a81080ab8c86';

test('assinatura certa é aceita', async () => {
  assert.equal(await assinaturaValida(CORPO, ASSINATURA, TOKEN), true);
  assert.equal(await assinaturaValida(CORPO, ASSINATURA.toUpperCase(), TOKEN), true);
});

test('corpo alterado em 1 caractere é recusado', async () => {
  assert.equal(await assinaturaValida(CORPO.replace('paid', 'pais'), ASSINATURA, TOKEN), false);
});

test('assinatura vazia, errada ou token vazio é recusado', async () => {
  assert.equal(await assinaturaValida(CORPO, '', TOKEN), false);
  assert.equal(await assinaturaValida(CORPO, 'abc', TOKEN), false);
  assert.equal(await assinaturaValida(CORPO, undefined, TOKEN), false);
  assert.equal(await assinaturaValida(CORPO, ASSINATURA, ''), false);
  assert.equal(await assinaturaValida(CORPO, ASSINATURA, 'outro-token'), false);
});

test('aprovado com bump libera app e cardápio, e-mail normalizado', () => {
  const r = lerAviso(ler('kiwify-aprovado-com-bump-01'), MAPA);
  assert.deepEqual(r, {
    tipo: 'aprovado',
    pedidoId: '9b1c2d3e-0000-4000-8000-000000000001',
    email: 'maria@exemplo.com',
    itens: ['app', 'cardapio'],
    desconhecidos: [],
  });
});

test('aprovado sem bump libera só o app', () => {
  const r = lerAviso(ler('kiwify-aprovado-sem-bump-02'), MAPA);
  assert.equal(r.tipo, 'aprovado');
  assert.deepEqual(r.itens, ['app']);
});

test('reembolso e chargeback são cancelamentos', () => {
  assert.equal(lerAviso(ler('kiwify-reembolso-03'), MAPA).tipo, 'cancelado');
  assert.equal(lerAviso(ler('kiwify-chargeback-04'), MAPA).tipo, 'cancelado');
});

test('boleto gerado é ignorado', () => {
  assert.equal(lerAviso(ler('kiwify-boleto-gerado-05'), MAPA).tipo, 'ignorado');
});

test('produto fora do mapa vai para desconhecidos', () => {
  const r = lerAviso(ler('kiwify-aprovado-com-bump-01'), { 'ID-APP': 'app' });
  assert.deepEqual(r.itens, ['app']);
  assert.deepEqual(r.desconhecidos, ['ID-BUMP']);
});

test('corpo vazio ou estranho não quebra', () => {
  for (const c of [null, undefined, {}, 'x']) {
    const r = lerAviso(c, MAPA);
    assert.equal(r.tipo, 'ignorado');
    assert.deepEqual(r.itens, []);
  }
});

test('bump que vem como aviso separado funciona (só o produto dele)', () => {
  const c = ler('kiwify-aprovado-sem-bump-02');
  c.Product.product_id = 'ID-BUMP';
  assert.deepEqual(lerAviso(c, MAPA).itens, ['cardapio']);
});

test('produto real da Kiwify (FitCulinary: 1 ano de acesso) libera o app', async () => {
  const { PRODUTOS_KIWIFY } = await import('../servidor/produtos.js');
  const aviso = lerAviso({
    order_id: 'pedido-real', order_status: 'paid', webhook_event_type: 'order_approved',
    Product: { product_id: 'ca9750b0-f419-11f1-8713-53773e5e5868', product_name: 'FitCulinary' },
    Customer: { email: 'Cliente@Exemplo.com' },
  }, PRODUTOS_KIWIFY);
  assert.deepEqual(aviso.itens, ['app']);
  assert.deepEqual(aviso.desconhecidos, []);
});

test('produto real Cardápio Semanal libera o cardápio, sozinho ou como order bump do app', async () => {
  const { PRODUTOS_KIWIFY } = await import('../servidor/produtos.js');
  const CARDAPIO = '8ec37440-f4e8-11f1-b46e-69bbf133d15a';
  const APP = 'ca9750b0-f419-11f1-8713-53773e5e5868';
  const separado = lerAviso({
    order_id: 'p1', order_status: 'paid', Product: { product_id: CARDAPIO }, Customer: { email: 'a@b.com' },
  }, PRODUTOS_KIWIFY);
  assert.deepEqual(separado.itens, ['cardapio']);
  const comBump = lerAviso({
    order_id: 'p2', order_status: 'paid', Product: { product_id: APP },
    order_bumps: [{ product_id: CARDAPIO }], Customer: { email: 'a@b.com' },
  }, PRODUTOS_KIWIFY);
  assert.deepEqual(comBump.itens, ['app', 'cardapio']);
  assert.deepEqual(comBump.desconhecidos, []);
});
