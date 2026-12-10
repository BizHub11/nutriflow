// Código de login, token de sessão e cookie. Só Web APIs: roda no Node e no Cloudflare Workers.
import { emailDaSessao } from './banco.js';

const encoder = new TextEncoder();
const NOME_COOKIE = 'nf_sessao';
const SESSAO_SEGUNDOS = 2592000; // 30 dias

function paraHex(bytes) {
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function gerarCodigo() {
  // Rejeita valores que enviesariam o sorteio (módulo de 1 milhão).
  const limite = 4294000000; // maior múltiplo de 1e6 abaixo de 2^32
  const v = new Uint32Array(1);
  do { crypto.getRandomValues(v); } while (v[0] >= limite);
  return String(v[0] % 1000000).padStart(6, '0');
}

export async function hashCodigo(email, codigo, segredo) {
  const chave = await crypto.subtle.importKey(
    'raw', encoder.encode(String(segredo ?? '')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', chave, encoder.encode(`${email}:${codigo}`));
  return paraHex(sig);
}

export function gerarToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function hashToken(token) {
  return paraHex(await crypto.subtle.digest('SHA-256', encoder.encode(String(token ?? ''))));
}

export function lerCookie(request, nome) {
  const cabecalho = request.headers.get('Cookie') ?? '';
  for (const parte of cabecalho.split(';')) {
    const i = parte.indexOf('=');
    if (i > 0 && parte.slice(0, i).trim() === nome) return parte.slice(i + 1).trim();
  }
  return null;
}

export function cookieSessao(token) {
  return `${NOME_COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSAO_SEGUNDOS}`;
}

export function cookieApagado() {
  return `${NOME_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

export async function emailLogado(request, env, agoraISO) {
  const token = lerCookie(request, NOME_COOKIE);
  if (!token) return null;
  return emailDaSessao(env.DB, await hashToken(token), agoraISO);
}

export function agora(env) {
  return env.AGORA || new Date().toISOString();
}

export function json(corpo, status = 200, extras = {}) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store', ...extras },
  });
}

// Só aceita pedidos JSON: um formulário comum de outro site não consegue mandar esse tipo
// sem a permissão do navegador (proteção contra login ou saída forçados).
export function pedidoJson(request) {
  return /^application\/json\b/i.test(request.headers.get('Content-Type') ?? '');
}

export const NAO_JSON = () => json({ erro: 'Pedido inválido.' }, 415);

export async function lerJson(request) {
  try {
    const texto = await request.text();
    if (texto.length > 4096) return {};
    const v = JSON.parse(texto);
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}
