// Entrega as semanas do Cardápio Semanal. Só para quem tem o cardápio E o app ativos
// (o cardápio não funciona sem o app); com a venda desligada, abre para todos.
import cardapios from '../../dados/cardapios.json' with { type: 'json' };
import { resumirAcessos } from '../../servidor/acesso.js';
import { acessosDe } from '../../servidor/banco.js';
import { agora, emailLogado, json } from '../../servidor/sessao.js';

export async function onRequestGet({ request, env }) {
  if (env.VENDA_LIGADA !== 'sim') return json(cardapios);
  const agoraISO = agora(env);
  const email = await emailLogado(request, env, agoraISO);
  if (!email) return json({ erro: 'Entre para ver o cardápio.' }, 401);
  const resumo = resumirAcessos(await acessosDe(env.DB, email), agoraISO.slice(0, 10));
  if (!resumo.app?.ativo) return json({ erro: 'O cardápio funciona junto com o app. Renove o app para usar.', motivo: 'app' }, 403);
  if (!resumo.cardapio?.ativo) return json({ erro: 'Seu acesso ao cardápio não está ativo.', motivo: 'cardapio' }, 403);
  return json(cardapios);
}
