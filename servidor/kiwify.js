// Aviso (webhook) de vendas da Kiwify: assinatura e leitura. Só Web APIs: roda no Node e no Cloudflare Workers.
//
// CONFIRMADO na documentação oficial (https://docs.kiwify.com.br/api-reference/webhooks/receiving.md):
//  - Assinatura: vem na query da URL, `?signature=<hex>` (ou `&signature=` se a URL já tiver query).
//    Algoritmo HMAC-SHA1, em hexadecimal minúsculo, sobre o corpo CRU (antes de virar JSON),
//    com o token do webhook como chave. O token não viaja no pedido.
//    A documentação traz um vetor de teste (usado em testes/kiwify.test.js).
//  - Campos de vendas: `order_id`, `order_status` (waiting_payment, paid, refused, refunded,
//    chargedback, trial, canceled) e `webhook_event_type` (billet_created, pix_created,
//    order_approved, order_rejected, order_refunded, chargeback, subscription_*).
//
// CONFIRMADO no aviso real de 10/12/2026 (compra de teste aprovada): e-mail do cliente em
// `Customer.email` e produto em `Product.product_id`.
// AINDA SUPOSTO (conferir quando o Cardápio for vendido como order bump): bump como lista
// `order_bumps: [{ product_id }]` no mesmo aviso. Se a Kiwify mandar o bump como aviso separado,
// o leitor também funciona: cada aviso tem o seu próprio produto.

import { normalizarEmail } from './acesso.js';

const encoder = new TextEncoder();

function hexParaBytes(hex) {
  if (typeof hex !== 'string' || !/^[0-9a-f]{40}$/i.test(hex)) return null;
  return Uint8Array.from(hex.match(/../g), (h) => parseInt(h, 16));
}

export async function assinaturaValida(corpoTexto, assinatura, token) {
  const recebida = hexParaBytes(assinatura);
  if (!recebida || !token) return false;
  const chave = await crypto.subtle.importKey(
    'raw', encoder.encode(token), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const esperada = new Uint8Array(await crypto.subtle.sign('HMAC', chave, encoder.encode(String(corpoTexto ?? ''))));
  // Comparação em tempo constante.
  let diferenca = esperada.length ^ recebida.length;
  for (let i = 0; i < esperada.length; i++) diferenca |= esperada[i] ^ (recebida[i] ?? 0);
  return diferenca === 0;
}

const CANCELAMENTOS = new Set(['refunded', 'chargedback']);

export function lerAviso(corpo, produtos) {
  const c = corpo && typeof corpo === 'object' ? corpo : {};
  const status = String(c.order_status ?? '');
  const tipo = status === 'paid' ? 'aprovado' : CANCELAMENTOS.has(status) ? 'cancelado' : 'ignorado';

  const ids = [c.Product?.product_id, ...(Array.isArray(c.order_bumps) ? c.order_bumps.map((b) => b?.product_id) : [])]
    .filter((id) => id !== undefined && id !== null && id !== '')
    .map(String);

  const itens = [];
  const desconhecidos = [];
  for (const id of new Set(ids)) {
    const item = Object.hasOwn(produtos ?? {}, id) ? produtos[id] : undefined;
    if (item) { if (!itens.includes(item)) itens.push(item); } else desconhecidos.push(id);
  }

  return {
    tipo,
    pedidoId: String(c.order_id ?? ''),
    email: normalizarEmail(c.Customer?.email),
    itens,
    desconhecidos,
  };
}

// Versão reduzida do aviso para guardar no banco: só o que serve para conferir pedidos.
// Nome, CPF, celular, IP e endereço do comprador não são guardados.
export function resumirAviso(corpo) {
  const c = corpo && typeof corpo === 'object' ? corpo : {};
  const resumo = {
    order_id: c.order_id,
    order_status: c.order_status,
    webhook_event_type: c.webhook_event_type,
    Product: { product_id: c.Product?.product_id },
    order_bumps: Array.isArray(c.order_bumps) ? c.order_bumps.map((b) => ({ product_id: b?.product_id })) : undefined,
    Customer: { email: c.Customer?.email },
  };
  return JSON.stringify(resumo);
}
