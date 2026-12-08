import receitas from '../../dados/receitas.json' with { type: 'json' };
import { resumirAcessos } from '../../servidor/acesso.js';
import { acessosDe } from '../../servidor/banco.js';
import { agora, emailLogado, json } from '../../servidor/sessao.js';

export async function onRequestGet({ request, env }) {
  if (env.VENDA_LIGADA !== 'sim') return json(receitas);
  const agoraISO = agora(env);
  const email = await emailLogado(request, env, agoraISO);
  if (!email) return json({ erro: 'Entre para ver as receitas.' }, 401);
  const resumo = resumirAcessos(await acessosDe(env.DB, email), agoraISO.slice(0, 10));
  if (!resumo.app?.ativo) return json({ erro: 'Seu acesso não está ativo.' }, 403);
  return json(receitas);
}
