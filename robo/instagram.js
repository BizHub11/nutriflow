// Conversa com a API do Instagram (login do Instagram). Nunca põe o token em mensagens de erro.
export const API = 'https://graph.instagram.com/v26.0';
// Token do "Unified login" (usuário do sistema, nunca vence) usa o endereço do Facebook.
export const API_FACEBOOK = 'https://graph.facebook.com/v26.0';

export class ErroInstagram extends Error {
  constructor(mensagem, status = 0) {
    super(mensagem);
    this.name = 'ErroInstagram';
    this.status = status;
  }
}

async function chamar(buscar, url, opcoes) {
  let r;
  try {
    r = await buscar(url, opcoes);
  } catch {
    throw new ErroInstagram('sem conexão com o Instagram');
  }
  let dados = {};
  try { dados = await r.json(); } catch { /* resposta sem JSON */ }
  if (!r.ok || dados.error) {
    const msg = dados?.error?.message ?? `o Instagram respondeu com erro ${r.status}`;
    throw new ErroInstagram(msg, r.status);
  }
  return dados;
}

const postar = (buscar, url, campos) => chamar(buscar, url, { method: 'POST', body: new URLSearchParams(campos) });

export async function criarCarrossel({ token, usuario, urls, legenda, api = API, fetch: buscar = fetch }) {
  const filhos = [];
  for (const url of urls) {
    const d = await postar(buscar, `${api}/${usuario}/media`, { image_url: url, is_carousel_item: 'true', access_token: token });
    filhos.push(d.id);
  }
  const d = await postar(buscar, `${api}/${usuario}/media`, {
    media_type: 'CAROUSEL', children: filhos.join(','), caption: legenda, is_ai_generated: 'true', access_token: token,
  });
  return d.id;
}

export async function estadoContainer({ token, container, api = API, fetch: buscar = fetch }) {
  const q = new URLSearchParams({ fields: 'status_code', access_token: token });
  const d = await chamar(buscar, `${api}/${container}?${q}`, { method: 'GET' });
  return d.status_code;
}

export async function publicar({ token, usuario, container, api = API, fetch: buscar = fetch }) {
  const d = await postar(buscar, `${api}/${usuario}/media_publish`, { creation_id: container, access_token: token });
  return d.id;
}

export async function renovar({ token, fetch: buscar = fetch }) {
  const q = new URLSearchParams({ grant_type: 'ig_refresh_token', access_token: token });
  const d = await chamar(buscar, `https://graph.instagram.com/refresh_access_token?${q}`, { method: 'GET' });
  return { token: d.access_token, expiraEm: new Date(Date.now() + Number(d.expires_in) * 1000).toISOString() };
}
