import { test } from 'node:test';
import assert from 'node:assert/strict';
import robo, { rodar } from '../robo/index.js';

const HOJE = new Date('2026-12-16T15:00:00Z');
const ENDERECO = 'https://robo.exemplo.workers.dev';

function kvFalso(inicial = {}) {
  const dados = new Map(Object.entries(inicial).map(([k, v]) => [k, typeof v === 'string' || v instanceof Uint8Array ? v : JSON.stringify(v)]));
  return {
    dados,
    async get(k, tipo) {
      if (!dados.has(k)) return null;
      const v = dados.get(k);
      if (tipo === 'json') return JSON.parse(v);
      if (tipo === 'arrayBuffer') return v instanceof Uint8Array ? v.buffer : new TextEncoder().encode(v).buffer;
      return v;
    },
    async put(k, v) { dados.set(k, v); },
    json(k) { return dados.has(k) ? JSON.parse(dados.get(k)) : null; },
  };
}

const post = (data, extra = {}) => ({
  data, id: `r-${data}`, titulo: `Receita ${data}`, legenda: 'Legenda',
  imagens: [1, 2, 3].map((n) => `img/${data}-${n}.jpg`), estado: 'esperando', tentativas: 0, ...extra,
});

const CHAVE = { token: 'TOKEN-SECRETO', usuario: 'U1', renovadaEm: '2026-12-15T15:00:00Z' };

// Instagram + Resend falsos. `regras` decide a resposta de cada chamada.
function redeFalsa(regras = {}) {
  const chamadas = [];
  let n = 0;
  const f = async (url, opcoes = {}) => {
    url = String(url);
    const corpo = opcoes.body && typeof opcoes.body !== 'string' ? new URLSearchParams(opcoes.body) : null;
    const c = { url, corpo, opcoes };
    chamadas.push(c);
    const resp = (status, json) => new Response(JSON.stringify(json), { status });
    if (url.startsWith('https://api.resend.com')) return resp(200, { id: 'email' });
    if (url.includes('refresh_access_token')) return regras.renovar ? regras.renovar() : resp(200, { access_token: 'TOKEN-NOVO', expires_in: 5184000 });
    if (url.endsWith('/media_publish')) return regras.publicar ? regras.publicar() : resp(200, { id: 'midia1' });
    if (url.endsWith('/media')) { n += 1; return resp(200, { id: corpo.get('media_type') === 'CAROUSEL' ? 'car' : `c${n}` }); }
    if (url.includes('fields=status_code')) return resp(200, { status_code: regras.estado ? regras.estado() : 'FINISHED' });
    return resp(404, {});
  };
  f.chamadas = chamadas;
  f.emails = () => chamadas.filter((c) => c.url.startsWith('https://api.resend.com')).map((c) => JSON.parse(c.opcoes.body));
  f.criacoes = () => chamadas.filter((c) => c.url.endsWith('/media'));
  f.publicacoes = () => chamadas.filter((c) => c.url.endsWith('/media_publish'));
  return f;
}

const ambiente = (kv) => ({ ROBO: kv, ENDERECO, RESEND_API_KEY: 'K' });
const esperar = async () => {};

test('pausado: nada publicado e nenhum e-mail', async () => {
  const kv = kvFalso({ fila: [post('2026-12-16')], chave: CHAVE, pausado: 'sim' });
  const rede = redeFalsa();
  await rodar({ env: ambiente(kv), agora: HOJE, fetch: rede, esperar });
  assert.equal(rede.chamadas.length, 0);
  assert.equal(kv.json('fila')[0].estado, 'esperando');
});

test('publica o post de hoje com as imagens do próprio robô', async () => {
  const kv = kvFalso({ fila: [post('2026-12-16'), ...['17', '18', '19', '20'].map((d) => post(`2026-12-${d}`))], chave: CHAVE });
  const rede = redeFalsa();
  await rodar({ env: ambiente(kv), agora: HOJE, fetch: rede, esperar });
  const p = kv.json('fila')[0];
  assert.equal(p.estado, 'publicado');
  assert.equal(p.midia, 'midia1');
  assert.equal(p.container, 'car');
  const urls = rede.criacoes().slice(0, 3).map((c) => c.corpo.get('image_url'));
  assert.deepEqual(urls, [1, 2, 3].map((n) => `${ENDERECO}/img/2026-12-16-${n}.jpg`));
  assert.equal(rede.emails().length, 0);
});

test('nova tentativa não duplica quando o post já tinha saído', async () => {
  const kv = kvFalso({ fila: [post('2026-12-16')], chave: CHAVE });
  const r1 = redeFalsa({ publicar: () => new Response('{"error":{"message":"Erro interno"}}', { status: 500 }) });
  await rodar({ env: ambiente(kv), agora: HOJE, fetch: r1, esperar });
  let p = kv.json('fila')[0];
  assert.equal(p.estado, 'esperando');
  assert.equal(p.tentativas, 1);
  assert.equal(p.container, 'car');
  const r2 = redeFalsa({ estado: () => 'PUBLISHED' });
  await rodar({ env: ambiente(kv), agora: new Date('2026-12-16T15:30:00Z'), fetch: r2, esperar });
  p = kv.json('fila')[0];
  assert.equal(p.estado, 'publicado');
  assert.equal(r2.criacoes().length, 0);
  assert.equal(r2.publicacoes().length, 0);
});

test('duas falhas: marca falhou e manda um e-mail só', async () => {
  const kv = kvFalso({ fila: [post('2026-12-16')], chave: CHAVE });
  const ruim = () => redeFalsa({ publicar: () => new Response('{"error":{"message":"Imagem inválida"}}', { status: 400 }), estado: () => 'FINISHED' });
  await rodar({ env: ambiente(kv), agora: HOJE, fetch: ruim(), esperar });
  const r2 = ruim();
  await rodar({ env: ambiente(kv), agora: new Date('2026-12-16T15:30:00Z'), fetch: r2, esperar });
  const p = kv.json('fila')[0];
  assert.equal(p.estado, 'falhou');
  assert.match(p.erro, /Imagem inválida/);
  const falhas = r2.emails().filter((e) => /não saiu/.test(e.subject));
  assert.equal(falhas.length, 1);
  assert.match(falhas[0].text, /Receita 2026-12-16/);
  assert.ok(!falhas[0].text.includes('TOKEN-SECRETO'));
  const r3 = ruim();
  await rodar({ env: ambiente(kv), agora: new Date('2026-12-16T16:00:00Z'), fetch: r3, esperar });
  assert.equal(r3.emails().filter((e) => /não saiu/.test(e.subject)).length, 0);
});

test('falha ao renovar a chave não impede o post e gera aviso', async () => {
  const kv = kvFalso({ fila: [post('2026-12-16'), ...['17', '18', '19', '20'].map((d) => post(`2026-12-${d}`))], chave: { ...CHAVE, renovadaEm: '2026-12-01T00:00:00Z' } });
  const rede = redeFalsa({ renovar: () => new Response('{"error":{"message":"Token expirado"}}', { status: 400 }) });
  await rodar({ env: ambiente(kv), agora: HOJE, fetch: rede, esperar });
  assert.equal(kv.json('fila')[0].estado, 'publicado');
  assert.equal(rede.emails().filter((e) => /chave/i.test(e.subject)).length, 1);
  assert.equal(kv.json('chave').token, 'TOKEN-SECRETO');
});

test('renova a chave quando passa de 7 dias e usa a nova', async () => {
  const kv = kvFalso({ fila: [post('2026-12-16')], chave: { ...CHAVE, renovadaEm: '2026-12-01T00:00:00Z' } });
  const rede = redeFalsa();
  await rodar({ env: ambiente(kv), agora: HOJE, fetch: rede, esperar });
  const chave = kv.json('chave');
  assert.equal(chave.token, 'TOKEN-NOVO');
  assert.equal(chave.renovadaEm, HOJE.toISOString());
  assert.equal(rede.criacoes()[0].corpo.get('access_token'), 'TOKEN-NOVO');
});

test('post de ontem não sai atrasado: vira falhou com aviso', async () => {
  const kv = kvFalso({ fila: [post('2026-12-15'), ...['17', '18', '19', '20'].map((d) => post(`2026-12-${d}`))], chave: CHAVE });
  const rede = redeFalsa();
  await rodar({ env: ambiente(kv), agora: HOJE, fetch: rede, esperar });
  assert.equal(kv.json('fila')[0].estado, 'falhou');
  assert.equal(rede.criacoes().length, 0);
  assert.equal(rede.emails().length, 1);
});

test('fila acabando: um aviso por dia de novo pacote', async () => {
  const kv = kvFalso({ fila: [post('2026-12-16'), post('2026-12-17'), post('2026-12-18')], chave: CHAVE });
  const rede = redeFalsa();
  await rodar({ env: ambiente(kv), agora: HOJE, fetch: rede, esperar });
  assert.equal(rede.emails().filter((e) => /pacote/.test(e.subject)).length, 1);
  const r2 = redeFalsa();
  await rodar({ env: ambiente(kv), agora: new Date('2026-12-16T15:30:00Z'), fetch: r2, esperar });
  assert.equal(r2.emails().length, 0);
});

test('sem chave guardada: avisa e não tenta publicar', async () => {
  const kv = kvFalso({ fila: [post('2026-12-16')] });
  const rede = redeFalsa();
  await rodar({ env: ambiente(kv), agora: HOJE, fetch: rede, esperar });
  assert.equal(rede.criacoes().length, 0);
  assert.equal(rede.emails().length, 1);
});

test('rota pública serve só as imagens', async () => {
  const kv = kvFalso({ 'img/2026-12-16-1.jpg': new Uint8Array([0xff, 0xd8, 0xff]), chave: CHAVE, fila: [] });
  const env = ambiente(kv);
  const r = await robo.fetch(new Request(`${ENDERECO}/img/2026-12-16-1.jpg`), env);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(new Uint8Array(await r.arrayBuffer()), new Uint8Array([0xff, 0xd8, 0xff]));
  for (const caminho of ['/img/nao-existe.jpg', '/fila', '/chave', '/img/../chave', '/']) {
    assert.equal((await robo.fetch(new Request(`${ENDERECO}${caminho}`), env)).status, 404, caminho);
  }
});

test('chave do Unified login (nunca vence): usa graph.facebook.com e não tenta renovar', async () => {
  const chave = { token: 'TOKEN-SISTEMA', usuario: '17841420153352290', api: 'https://graph.facebook.com/v26.0', renovavel: false, renovadaEm: '2026-11-01T00:00:00Z' };
  const kv = kvFalso({ fila: [post('2026-12-16'), ...['17', '18', '19', '20'].map((d) => post(`2026-12-${d}`))], chave });
  const rede = redeFalsa();
  await rodar({ env: ambiente(kv), agora: HOJE, fetch: rede, esperar });
  assert.equal(kv.json('fila')[0].estado, 'publicado');
  assert.equal(rede.chamadas.filter((c) => c.url.includes('refresh_access_token')).length, 0);
  const instagram = rede.chamadas.filter((c) => !c.url.startsWith('https://api.resend.com'));
  assert.ok(instagram.length > 0);
  assert.ok(instagram.every((c) => c.url.startsWith('https://graph.facebook.com/v26.0/')), instagram.map((c) => c.url).join(' '));
  assert.equal(rede.emails().length, 0);
});
