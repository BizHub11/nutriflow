import { assinaturaValida, lerAviso, resumirAviso } from '../../servidor/kiwify.js';
import { PRODUTOS_KIWIFY } from '../../servidor/produtos.js';
import { registrarEvento, aprovarPedido, cancelarPedido } from '../../servidor/banco.js';
import { agora, json } from '../../servidor/sessao.js';

export async function onRequestPost({ request, env }) {
  const texto = await request.text();
  if (texto.length > 200000) return json({ erro: 'Pedido grande demais.' }, 413);
  const assinatura = new URL(request.url).searchParams.get('signature');
  if (!(await assinaturaValida(texto, assinatura, env.KIWIFY_TOKEN))) return json({ erro: 'Assinatura inválida.' }, 401);
  let corpo;
  try { corpo = JSON.parse(texto); } catch { return json({ erro: 'Corpo inválido.' }, 400); }

  const agoraISO = agora(env);
  const aviso = lerAviso(corpo, PRODUTOS_KIWIFY);
  await registrarEvento(env.DB, { tipo: aviso.tipo, pedidoId: aviso.pedidoId, corpo: resumirAviso(corpo) }, agoraISO);

  if (aviso.tipo === 'aprovado' && aviso.pedidoId && aviso.email && aviso.itens.length) {
    await aprovarPedido(env.DB, { pedidoId: aviso.pedidoId, email: aviso.email, itens: aviso.itens }, agoraISO);
  } else if (aviso.tipo === 'cancelado' && aviso.pedidoId) {
    await cancelarPedido(env.DB, { pedidoId: aviso.pedidoId, itens: aviso.itens, email: aviso.email }, agoraISO);
  }
  return json({ ok: true });
}
