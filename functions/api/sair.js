import { apagarSessao } from '../../servidor/banco.js';
import { cookieApagado, hashToken, json, lerCookie, NAO_JSON, pedidoJson } from '../../servidor/sessao.js';

export async function onRequestPost({ request, env }) {
  if (!pedidoJson(request)) return NAO_JSON();
  const token = lerCookie(request, 'nf_sessao');
  if (token) await apagarSessao(env.DB, await hashToken(token));
  return json({ ok: true }, 200, { 'Set-Cookie': cookieApagado() });
}
