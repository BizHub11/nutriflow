import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { criarD1Falso } from './apoio/d1-falso.js';
import { PRODUTOS_KIWIFY } from '../servidor/produtos.js';
import { aprovarPedido, salvarCodigo, acessosDe } from '../servidor/banco.js';
import { hashCodigo, gerarToken, hashToken, gerarCodigo, cookieSessao } from '../servidor/sessao.js';
import { enviarCodigo } from '../servidor/email.js';
import * as kiwify from '../functions/api/kiwify.js';
import * as entrar from '../functions/api/entrar.js';
import * as confirmar from '../functions/api/confirmar.js';
import * as sair from '../functions/api/sair.js';
import * as eu from '../functions/api/eu.js';
import * as receitas from '../functions/api/receitas.js';

const AGORA = '2026-12-08T13:00:00.000Z';
const SEGREDO = 'segredo-de-teste';
const TOKEN_KIWIFY = 'token-kiwify-teste';
const FRASE = 'Se esse e-mail tiver acesso, o código chega em instantes.';
PRODUTOS_KIWIFY['PROD-APP'] = 'app';

function ambiente(extra = {}) {
  const chamadas = [];
  const FETCH = async (url, opcoes) => { chamadas.push({ url, opcoes }); return { ok: true }; };
  return { DB: criarD1Falso(), KIWIFY_TOKEN: TOKEN_KIWIFY, RESEND_API_KEY: 'chave-teste', SEGREDO_APP: SEGREDO,
    VENDA_LIGADA: 'sim', AGORA, FETCH, chamadas, ...extra };
}
async function assinar(texto) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(TOKEN_KIWIFY), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(texto))), (b) => b.toString(16).padStart(2, '0')).join('');
}
const post = (url, corpo, headers = {}) => new Request(`https://x.test${url}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo) });
const pedidoKiwify = (extra = {}) => ({ order_id: 'P1', order_status: 'paid', Customer: { email: ' Maria@X.com ' }, Product: { product_id: 'PROD-APP' }, ...extra });
async function kiwifyReq(env, corpo, sig) {
  const texto = typeof corpo === 'string' ? corpo : JSON.stringify(corpo);
  return kiwify.onRequestPost({ request: post(`/api/kiwify?signature=${sig ?? (await assinar(texto))}`, texto), env });
}
async function contar(env, tabela) { return (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${tabela}`).first()).n; }
async function logar(env, email = 'maria@x.com') {
  const token = gerarToken();
  await env.DB.prepare('INSERT INTO sessoes (token_hash, email, expira_em, criado_em) VALUES (?, ?, ?, ?)')
    .bind(await hashToken(token), email, '2030-01-01T00:00:00.000Z', AGORA).run();
  return new Request('https://x.test/api/x', { headers: { Cookie: `nf_sessao=${token}` } });
}
const reqEntrar = (email, ip = '1.1.1.1') => post('/api/entrar', { email }, { 'CF-Connecting-IP': ip });

test('kiwify: assinatura ruim -> 401 e nada gravado', async () => {
  const env = ambiente();
  const r = await kiwifyReq(env, pedidoKiwify(), 'a'.repeat(40));
  assert.equal(r.status, 401);
  assert.equal(await contar(env, 'eventos_kiwify'), 0);
  assert.equal(await contar(env, 'acessos'), 0);
});

test('kiwify: aprovado cria o acesso com e-mail normalizado', async () => {
  const env = ambiente();
  const r = await kiwifyReq(env, pedidoKiwify());
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true });
  const linhas = await acessosDe(env.DB, 'maria@x.com');
  assert.equal(linhas.length, 1);
  assert.equal(linhas[0].produto, 'app');
  assert.equal(await contar(env, 'eventos_kiwify'), 1);
});

test('kiwify: aprovação sem e-mail ou sem pedido só registra o evento', async () => {
  const env = ambiente();
  await kiwifyReq(env, pedidoKiwify({ Customer: { email: 'sem-arroba' } }));
  await kiwifyReq(env, pedidoKiwify({ order_id: '' }));
  assert.equal(await contar(env, 'eventos_kiwify'), 2);
  assert.equal(await contar(env, 'acessos'), 0);
});

test('kiwify: reembolso cancela o acesso; reembolso adiantado não deixa reativar', async () => {
  const env = ambiente();
  await kiwifyReq(env, pedidoKiwify());
  await kiwifyReq(env, pedidoKiwify({ order_status: 'refunded' }));
  assert.equal((await acessosDe(env.DB, 'maria@x.com'))[0].situacao, 'cancelado');
  const env2 = ambiente();
  await kiwifyReq(env2, pedidoKiwify({ order_status: 'refunded' }));
  await kiwifyReq(env2, pedidoKiwify());
  assert.equal((await acessosDe(env2.DB, 'maria@x.com'))[0].situacao, 'cancelado');
});

test('kiwify: corpo que não é JSON -> 400 e nada gravado', async () => {
  const env = ambiente();
  const r = await kiwifyReq(env, 'isto não é json');
  assert.equal(r.status, 400);
  assert.equal(await contar(env, 'eventos_kiwify'), 0);
});

test('entrar: e-mail com acesso -> 200, frase fixa e 1 chamada ao Resend', async () => {
  const env = ambiente();
  await aprovarPedido(env.DB, { pedidoId: 'P1', email: 'maria@x.com', itens: ['app'] }, AGORA);
  const r = await entrar.onRequestPost({ request: reqEntrar(' Maria@X.com '), env });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).mensagem, FRASE);
  assert.equal(env.chamadas.length, 1);
  assert.equal(env.chamadas[0].url, 'https://api.resend.com/emails');
  const corpo = JSON.parse(env.chamadas[0].opcoes.body);
  assert.equal(corpo.from, 'FitCulinary <acesso@fitculinary.com.br>');
  assert.match(corpo.subject, /^Seu código do FitCulinary: \d{6}$/);
});

test('entrar: sem acesso ou e-mail inválido -> mesma frase e 0 chamadas', async () => {
  const env = ambiente();
  for (const e of ['ninguem@x.com', 'invalido', '', null]) {
    const r = await entrar.onRequestPost({ request: reqEntrar(e), env });
    assert.equal(r.status, 200);
    assert.equal((await r.json()).mensagem, FRASE);
  }
  assert.equal(env.chamadas.length, 0);
  assert.equal(await contar(env, 'codigos'), 0);
});

test('entrar: acesso vencido não recebe código', async () => {
  const env = ambiente();
  await aprovarPedido(env.DB, { pedidoId: 'P1', email: 'maria@x.com', itens: ['app'] }, '2025-01-01T00:00:00.000Z');
  await entrar.onRequestPost({ request: reqEntrar('maria@x.com'), env });
  assert.equal(env.chamadas.length, 0);
});

test('entrar: dois pedidos em menos de 60 s -> o segundo não envia', async () => {
  const env = ambiente();
  await aprovarPedido(env.DB, { pedidoId: 'P1', email: 'maria@x.com', itens: ['app'] }, AGORA);
  await entrar.onRequestPost({ request: reqEntrar('maria@x.com'), env });
  await entrar.onRequestPost({ request: reqEntrar('maria@x.com'), env: { ...env, AGORA: '2026-12-08T13:00:30.000Z' } });
  assert.equal(env.chamadas.length, 1);
  await entrar.onRequestPost({ request: reqEntrar('maria@x.com'), env: { ...env, AGORA: '2026-12-08T13:01:05.000Z' } });
  assert.equal(env.chamadas.length, 2);
});

test('entrar: no máximo 5 por hora por e-mail', async () => {
  const env = ambiente();
  await aprovarPedido(env.DB, { pedidoId: 'P1', email: 'maria@x.com', itens: ['app'] }, AGORA);
  for (let i = 0; i < 7; i++) {
    const t = new Date(Date.parse(AGORA) + i * 61000).toISOString();
    await entrar.onRequestPost({ request: reqEntrar('maria@x.com', `9.9.9.${i}`), env: { ...env, AGORA: t } });
  }
  assert.equal(env.chamadas.length, 5);
});

test('entrar: o 21º pedido do mesmo IP na hora não envia', async () => {
  const env = ambiente();
  await aprovarPedido(env.DB, { pedidoId: 'P1', email: 'maria@x.com', itens: ['app'] }, AGORA);
  for (let i = 0; i < 20; i++) await entrar.onRequestPost({ request: reqEntrar(`ninguem${i}@x.com`, '2.2.2.2'), env });
  const r = await entrar.onRequestPost({ request: reqEntrar('maria@x.com', '2.2.2.2'), env });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).mensagem, FRASE);
  assert.equal(env.chamadas.length, 0);
});

test('confirmar: código certo -> Set-Cookie com HttpOnly e Max-Age=2592000', async () => {
  const env = ambiente();
  await salvarCodigo(env.DB, 'maria@x.com', await hashCodigo('maria@x.com', '123456', SEGREDO), AGORA);
  const r = await confirmar.onRequestPost({ request: post('/api/confirmar', { email: 'Maria@x.com ', codigo: '123456' }), env });
  assert.equal(r.status, 200);
  const cookie = r.headers.get('Set-Cookie');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Max-Age=2592000/);
  assert.match(cookie, /Secure/);
  // o cookie abre /api/eu
  const token = cookie.split(';')[0].split('=')[1];
  const eu1 = await eu.onRequestGet({ request: new Request('https://x.test/api/eu', { headers: { Cookie: `nf_sessao=${token}` } }), env });
  assert.equal((await eu1.json()).email, 'maria@x.com');
});

test('confirmar: errado -> 400 com a mensagem exata; 5 erros bloqueiam (429)', async () => {
  const env = ambiente();
  await salvarCodigo(env.DB, 'maria@x.com', await hashCodigo('maria@x.com', '123456', SEGREDO), AGORA);
  const r = await confirmar.onRequestPost({ request: post('/api/confirmar', { email: 'maria@x.com', codigo: '000000' }), env });
  assert.equal(r.status, 400);
  assert.deepEqual(await r.json(), { erro: 'Código incorreto. Confira o último e-mail que enviamos.' });
  for (let i = 0; i < 4; i++) await confirmar.onRequestPost({ request: post('/api/confirmar', { email: 'maria@x.com', codigo: '000000' }), env });
  const b = await confirmar.onRequestPost({ request: post('/api/confirmar', { email: 'maria@x.com', codigo: '123456' }), env });
  assert.equal(b.status, 429);
  assert.deepEqual(await b.json(), { erro: 'Muitas tentativas. Peça um novo código.' });
});

test('confirmar: expirado -> 400; e-mail inválido -> 400 incorreto', async () => {
  const env = ambiente();
  await salvarCodigo(env.DB, 'maria@x.com', await hashCodigo('maria@x.com', '123456', SEGREDO), AGORA);
  const tarde = { ...env, AGORA: '2026-12-08T13:11:00.000Z' };
  const r = await confirmar.onRequestPost({ request: post('/api/confirmar', { email: 'maria@x.com', codigo: '123456' }), env: tarde });
  assert.equal(r.status, 400);
  assert.deepEqual(await r.json(), { erro: 'Código expirado. Peça um novo.' });
  const i = await confirmar.onRequestPost({ request: post('/api/confirmar', { email: 'xx', codigo: '123456' }), env });
  assert.equal(i.status, 400);
  assert.match((await i.json()).erro, /^Código incorreto/);
});

test('sair: apaga a sessão e o cookie', async () => {
  const env = ambiente();
  const req = await logar(env);
  const r = await sair.onRequestPost({ request: new Request('https://x.test/api/sair', { method: 'POST', headers: { Cookie: req.headers.get('Cookie'), 'Content-Type': 'application/json' }, body: '{}' }), env });
  assert.equal(r.status, 200);
  assert.match(r.headers.get('Set-Cookie'), /Max-Age=0/);
  assert.equal(await contar(env, 'sessoes'), 0);
});

test('receitas: venda desligada e sem cookie -> 200 com todas as receitas', async () => {
  const env = ambiente({ VENDA_LIGADA: 'nao' });
  const r = await receitas.onRequestGet({ request: new Request('https://x.test/api/receitas'), env });
  assert.equal(r.status, 200);
  const total = JSON.parse(readFileSync(new URL('../dados/receitas.json', import.meta.url), 'utf8')).length;
  assert.equal((await r.json()).length, total);
  assert.equal(r.headers.get('Cache-Control'), 'private, no-store');
});

test('receitas: venda ligada e sem cookie -> 401', async () => {
  const env = ambiente();
  const r = await receitas.onRequestGet({ request: new Request('https://x.test/api/receitas'), env });
  assert.equal(r.status, 401);
});

test('receitas: sessão válida com acesso vencido ontem -> 403', async () => {
  const env = ambiente();
  await aprovarPedido(env.DB, { pedidoId: 'P1', email: 'maria@x.com', itens: ['app'] }, AGORA);
  const req = await logar(env);
  const amanhaDoVencimento = { ...env, AGORA: '2027-12-09T10:00:00.000Z' };
  // a sessão do teste vale até 2030, então só o acesso venceu
  const r = await receitas.onRequestGet({ request: req, env: amanhaDoVencimento });
  assert.equal(r.status, 403);
  const noDia = await receitas.onRequestGet({ request: req, env: { ...env, AGORA: '2027-12-08T10:00:00.000Z' } });
  assert.equal(noDia.status, 200);
});

test('receitas: acesso ativo -> 200 e no-store; sessão sem app -> 403', async () => {
  const env = ambiente();
  await aprovarPedido(env.DB, { pedidoId: 'P1', email: 'maria@x.com', itens: ['app'] }, AGORA);
  const r = await receitas.onRequestGet({ request: await logar(env), env });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('Cache-Control'), 'private, no-store');
  const sem = await receitas.onRequestGet({ request: await logar(env, 'joao@x.com'), env });
  assert.equal(sem.status, 403);
});

test('eu: conectado mostra acessos.app.diasRestantes; desconectado não', async () => {
  const env = ambiente();
  await aprovarPedido(env.DB, { pedidoId: 'P1', email: 'maria@x.com', itens: ['app'] }, AGORA);
  const r = await eu.onRequestGet({ request: await logar(env), env });
  const j = await r.json();
  assert.equal(j.conectado, true);
  assert.equal(j.vendaLigada, true);
  assert.equal(j.acessos.app.diasRestantes, 365);
  const anon = await (await eu.onRequestGet({ request: new Request('https://x.test/api/eu'), env })).json();
  assert.deepEqual(anon, { vendaLigada: true, conectado: false, email: null, acessos: {} });
});

test('sessao: código de 6 dígitos, token base64url e cookie', async () => {
  assert.match(gerarCodigo(), /^\d{6}$/);
  assert.match(gerarToken(), /^[A-Za-z0-9_-]{43}$/);
  assert.match(await hashToken('x'), /^[0-9a-f]{64}$/);
  assert.notEqual(await hashCodigo('a@x.com', '111111', 'a'), await hashCodigo('a@x.com', '111111', 'b'));
  assert.equal(cookieSessao('T'), 'nf_sessao=T; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000');
});

test('email: enviarCodigo devolve false se o Resend recusa ou falha', async () => {
  assert.equal(await enviarCodigo({ para: 'a@x.com', codigo: '123456', apiKey: 'k', fetch: async () => ({ ok: false }) }), false);
  assert.equal(await enviarCodigo({ para: 'a@x.com', codigo: '123456', apiKey: 'k', fetch: async () => { throw new Error('x'); } }), false);
});

test('entrar: responde sem esperar o envio do código (não revela quem é cliente pelo tempo)', async () => {
  let liberar;
  const travado = new Promise((r) => { liberar = r; });
  const chamadas = [];
  const env = ambiente({ FETCH: async (url, opcoes) => { chamadas.push(url); await travado; return { ok: true }; } });
  await aprovarPedido(env.DB, { pedidoId: 'P1', email: 'maria@x.com', itens: ['app'] }, AGORA);
  const pendentes = [];
  const r = await Promise.race([
    entrar.onRequestPost({ request: reqEntrar('maria@x.com'), env, waitUntil: (p) => pendentes.push(p) }),
    new Promise((ok) => setTimeout(() => ok('esperou o envio'), 300)),
  ]);
  assert.notEqual(r, 'esperou o envio');
  assert.equal((await r.json()).mensagem, FRASE);
  liberar();
  await Promise.all(pendentes);
  assert.equal(chamadas.length, 1);
});

test('entrar: falha do Resend aparece no registro, sem o e-mail nem o código', async () => {
  const env = ambiente({ FETCH: async () => ({ ok: false, status: 422 }) });
  await aprovarPedido(env.DB, { pedidoId: 'P1', email: 'maria@x.com', itens: ['app'] }, AGORA);
  const registros = [];
  const original = console.error;
  console.error = (...a) => registros.push(a.join(' '));
  try {
    const pendentes = [];
    await entrar.onRequestPost({ request: reqEntrar('maria@x.com'), env, waitUntil: (p) => pendentes.push(p) });
    await Promise.all(pendentes);
  } finally { console.error = original; }
  assert.equal(registros.length, 1);
  assert.match(registros[0], /Resend/);
  assert.match(registros[0], /422/);
  assert.doesNotMatch(registros[0], /maria|\d{6}/);
});

test('kiwify: guarda só o necessário do aviso (sem nome, CPF, celular ou IP)', async () => {
  const env = ambiente();
  await kiwifyReq(env, pedidoKiwify({
    webhook_event_type: 'order_approved',
    Customer: { email: 'maria@x.com', full_name: 'Maria Silva', CPF: '12345678900', mobile: '+5511999999999', ip: '9.9.9.9' },
    order_bumps: [{ product_id: 'BUMP-1', product_name: 'Extra' }],
  }));
  const { corpo } = await env.DB.prepare('SELECT corpo FROM eventos_kiwify').first();
  assert.deepEqual(JSON.parse(corpo), {
    order_id: 'P1', order_status: 'paid', webhook_event_type: 'order_approved',
    Product: { product_id: 'PROD-APP' }, order_bumps: [{ product_id: 'BUMP-1' }], Customer: { email: 'maria@x.com' },
  });
});

test('entrar: no máximo 10 códigos por dia por e-mail', async () => {
  const env = ambiente();
  await aprovarPedido(env.DB, { pedidoId: 'P1', email: 'maria@x.com', itens: ['app'] }, AGORA);
  for (let h = 0; h < 11; h++) {
    const t = new Date(Date.parse(AGORA) + h * 3700000).toISOString();
    await entrar.onRequestPost({ request: reqEntrar('maria@x.com', `8.8.8.${h}`), env: { ...env, AGORA: t } });
  }
  assert.equal(env.chamadas.length, 10);
});

test('entrar: limpa sessões e códigos vencidos e envios com mais de 1 dia', async () => {
  const env = ambiente();
  const velho = '2026-12-01T00:00:00.000Z';
  await env.DB.prepare('INSERT INTO sessoes (token_hash, email, expira_em, criado_em) VALUES (?, ?, ?, ?)').bind('h1', 'a@x.com', velho, velho).run();
  await env.DB.prepare('INSERT INTO sessoes (token_hash, email, expira_em, criado_em) VALUES (?, ?, ?, ?)').bind('h2', 'a@x.com', '2030-01-01T00:00:00.000Z', velho).run();
  await env.DB.prepare('INSERT INTO codigos (email, codigo_hash, expira_em, tentativas, criado_em) VALUES (?, ?, ?, 0, ?)').bind('b@x.com', 'x', velho, velho).run();
  await env.DB.prepare('INSERT INTO envios (chave, criado_em) VALUES (?, ?)').bind('ip:1', velho).run();
  await entrar.onRequestPost({ request: reqEntrar('ninguem@x.com'), env });
  assert.equal(await contar(env, 'sessoes'), 1);
  assert.equal(await contar(env, 'codigos'), 0);
  assert.equal((await env.DB.prepare("SELECT COUNT(*) AS n FROM envios WHERE chave = 'ip:1'").first()).n, 0);
});

test('pedidos que não são JSON (formulário de outro site) são recusados', async () => {
  const env = ambiente();
  await aprovarPedido(env.DB, { pedidoId: 'P1', email: 'maria@x.com', itens: ['app'] }, AGORA);
  await salvarCodigo(env.DB, 'maria@x.com', await hashCodigo('maria@x.com', '123456', SEGREDO), AGORA);
  const texto = { 'Content-Type': 'text/plain' };
  const c = await confirmar.onRequestPost({ request: post('/api/confirmar', { email: 'maria@x.com', codigo: '123456' }, texto), env });
  assert.equal(c.status, 415);
  assert.equal(c.headers.get('Set-Cookie'), null);
  const e = await entrar.onRequestPost({ request: post('/api/entrar', { email: 'maria@x.com' }, texto), env });
  assert.equal(e.status, 415);
  assert.equal(env.chamadas.length, 0);
  const req = await logar(env);
  const s = await sair.onRequestPost({ request: new Request('https://x.test/api/sair', { method: 'POST', headers: { Cookie: req.headers.get('Cookie'), 'Content-Type': 'text/plain' }, body: '{}' }), env });
  assert.equal(s.status, 415);
  assert.equal(await contar(env, 'sessoes'), 1);
});

test('sem SEGREDO_APP o código não é gerado nem conferido (falha fechada)', async () => {
  await assert.rejects(() => hashCodigo('a@x.com', '111111', ''));
  await assert.rejects(() => hashCodigo('a@x.com', '111111', undefined));
});
