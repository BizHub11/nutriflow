import { test } from 'node:test';
import assert from 'node:assert/strict';
import { API, criarCarrossel, estadoContainer, publicar, renovar, ErroInstagram } from '../robo/instagram.js';
import { enviarAviso } from '../robo/email.js';

const TOKEN = 'TOKEN-SECRETO';

function falso(respostas) {
  const chamadas = [];
  let i = 0;
  const f = async (url, opcoes = {}) => {
    chamadas.push({ url: String(url), metodo: opcoes.method ?? 'GET', corpo: opcoes.body ? new URLSearchParams(opcoes.body) : null, opcoes });
    const r = typeof respostas === 'function' ? respostas(url, opcoes, i) : respostas[i];
    i += 1;
    return new Response(JSON.stringify(r.json ?? {}), { status: r.status ?? 200 });
  };
  f.chamadas = chamadas;
  return f;
}

test('criarCarrossel cria um contêiner por imagem e o carrossel com selo de IA', async () => {
  const f = falso([{ json: { id: 'c1' } }, { json: { id: 'c2' } }, { json: { id: 'c3' } }, { json: { id: 'car' } }]);
  const id = await criarCarrossel({ token: TOKEN, usuario: 'U1', urls: ['https://x/1.jpg', 'https://x/2.jpg', 'https://x/3.jpg'], legenda: 'Oi', fetch: f });
  assert.equal(id, 'car');
  assert.equal(f.chamadas.length, 4);
  for (const [n, c] of f.chamadas.slice(0, 3).entries()) {
    assert.equal(c.url, `${API}/U1/media`);
    assert.equal(c.metodo, 'POST');
    assert.equal(c.corpo.get('image_url'), `https://x/${n + 1}.jpg`);
    assert.equal(c.corpo.get('is_carousel_item'), 'true');
    assert.equal(c.corpo.get('is_ai_generated'), null);
    assert.equal(c.corpo.get('access_token'), TOKEN);
  }
  const ult = f.chamadas[3].corpo;
  assert.equal(ult.get('media_type'), 'CAROUSEL');
  assert.equal(ult.get('children'), 'c1,c2,c3');
  assert.equal(ult.get('caption'), 'Oi');
  assert.equal(ult.get('is_ai_generated'), 'true');
});

test('erro da API vira ErroInstagram sem o token', async () => {
  const f = falso([{ status: 400, json: { error: { message: 'Invalid image' } } }]);
  await assert.rejects(
    criarCarrossel({ token: TOKEN, usuario: 'U1', urls: ['https://x/1.jpg'], legenda: '', fetch: f }),
    (e) => e instanceof ErroInstagram && e.message.includes('Invalid image') && !e.message.includes(TOKEN) && e.status === 400,
  );
});

test('falha de rede vira ErroInstagram sem o token', async () => {
  const f = async () => { throw new TypeError(`fetch failed ${TOKEN}`); };
  await assert.rejects(estadoContainer({ token: TOKEN, container: 'car', fetch: f }),
    (e) => e instanceof ErroInstagram && !e.message.includes(TOKEN));
});

test('estadoContainer e publicar', async () => {
  const f = falso([{ json: { status_code: 'FINISHED' } }, { json: { id: 'midia1' } }]);
  assert.equal(await estadoContainer({ token: TOKEN, container: 'car', fetch: f }), 'FINISHED');
  assert.ok(f.chamadas[0].url.startsWith(`${API}/car?fields=status_code`));
  assert.equal(await publicar({ token: TOKEN, usuario: 'U1', container: 'car', fetch: f }), 'midia1');
  assert.equal(f.chamadas[1].url, `${API}/U1/media_publish`);
  assert.equal(f.chamadas[1].corpo.get('creation_id'), 'car');
});

test('renovar devolve o token novo e quando vence', async () => {
  const f = falso([{ json: { access_token: 'NOVO', token_type: 'bearer', expires_in: 5184000 } }]);
  const antes = Date.now();
  const r = await renovar({ token: TOKEN, fetch: f });
  assert.equal(r.token, 'NOVO');
  assert.ok(new Date(r.expiraEm).getTime() >= antes + 5184000 * 1000 - 1000);
  assert.ok(f.chamadas[0].url.startsWith('https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token'));
});

test('enviarAviso manda para o contato e não lança se o envio falha', async () => {
  const f = falso([{ json: { id: 'e1' } }]);
  assert.equal(await enviarAviso({ assunto: 'Teste', texto: 'Olá', apiKey: 'K', fetch: f }), true);
  const corpo = JSON.parse(f.chamadas[0].opcoes.body);
  assert.equal(corpo.from, 'FitCulinary Robô <robo@fitculinary.com.br>');
  assert.deepEqual(corpo.to, ['contato@fitculinary.com.br']);
  assert.equal(corpo.subject, 'Teste');
  assert.equal(corpo.text, 'Olá');
  const quebra = async () => { throw new Error('rede'); };
  assert.equal(await enviarAviso({ assunto: 'a', texto: 'b', apiKey: 'K', fetch: quebra }), false);
  assert.equal(await enviarAviso({ assunto: 'a', texto: 'b', apiKey: 'K', fetch: falso([{ status: 500 }]) }), false);
});
