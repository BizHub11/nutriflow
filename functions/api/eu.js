import { resumirAcessos } from '../../servidor/acesso.js';
import { acessosDe } from '../../servidor/banco.js';
import { agora, emailLogado, json } from '../../servidor/sessao.js';

export async function onRequestGet({ request, env }) {
  const vendaLigada = env.VENDA_LIGADA === 'sim';
  const agoraISO = agora(env);
  const email = await emailLogado(request, env, agoraISO);
  if (!email) return json({ vendaLigada, conectado: false, email: null, acessos: {} });
  const acessos = resumirAcessos(await acessosDe(env.DB, email), agoraISO.slice(0, 10));
  return json({ vendaLigada, conectado: true, email, acessos });
}
