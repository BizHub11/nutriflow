import { normalizarEmail } from '../../servidor/acesso.js';
import { conferirCodigo, criarSessao } from '../../servidor/banco.js';
import { agora, cookieSessao, gerarToken, hashCodigo, hashToken, json, lerJson, NAO_JSON, pedidoJson } from '../../servidor/sessao.js';

const INCORRETO = { erro: 'Código incorreto. Confira o último e-mail que enviamos.' };

export async function onRequestPost({ request, env }) {
  if (!pedidoJson(request)) return NAO_JSON();
  const { email: bruto, codigo } = await lerJson(request);
  const email = normalizarEmail(bruto);
  const cod = String(codigo ?? '').trim();
  if (!email || !/^\d{6}$/.test(cod)) return json(INCORRETO, 400);

  const agoraISO = agora(env);
  const r = await conferirCodigo(env.DB, email, await hashCodigo(email, cod, env.SEGREDO_APP), agoraISO);
  if (r === 'expirado') return json({ erro: 'Código expirado. Peça um novo.' }, 400);
  if (r === 'bloqueado') return json({ erro: 'Muitas tentativas. Peça um novo código.' }, 429);
  if (r !== 'ok') return json(INCORRETO, 400);

  const token = gerarToken();
  await criarSessao(env.DB, await hashToken(token), email, agoraISO);
  return json({ ok: true }, 200, { 'Set-Cookie': cookieSessao(token) });
}
