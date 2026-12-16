// Robô do Instagram: todo dia às 12:00 (Brasília) publica o post do dia que está na fila.
// Tudo fica no KV ROBO: fila, imagens (img/...), chave, pausado e avisos.
import { hojeBrasilia, postDeHoje, marcarPerdidos, diasRestantes, precisaAvisar, registrarAviso, precisaRenovar } from './fila.js';
import { API, criarCarrossel, estadoContainer, publicar, renovar, ErroInstagram } from './instagram.js';
import { enviarAviso } from './email.js';

const CONSULTAS = 5;
const ESPERA_MS = 3000;
const dataBr = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

export async function rodar({ env, agora, fetch: buscar = fetch, esperar }) {
  const kv = env.ROBO;
  if (await kv.get('pausado')) return 'pausado';
  const hoje = hojeBrasilia(agora);
  let avisos = (await kv.get('avisos', 'json')) ?? {};

  async function avisar(tipo, assunto, texto) {
    if (!precisaAvisar(avisos, tipo, hoje)) return;
    if (await enviarAviso({ assunto, texto, apiKey: env.RESEND_API_KEY, fetch: buscar })) {
      avisos = registrarAviso(avisos, tipo, hoje);
      await kv.put('avisos', JSON.stringify(avisos));
    }
  }

  let chave = await kv.get('chave', 'json');
  if (!chave?.token) {
    await avisar('chave', 'Robô do Instagram: falta a chave',
      'O robô do Instagram não tem a chave de acesso guardada, então não consegue postar.\n\nPeça ao Claude para rodar o passo "posts_instagram chave".');
    return 'sem chave';
  }

  let fila = (await kv.get('fila', 'json')) ?? [];
  const salvar = () => kv.put('fila', JSON.stringify(fila));
  const marcados = marcarPerdidos(fila, hoje);
  if (marcados.perdidos.length) {
    fila = marcados.fila;
    await salvar();
    const lista = marcados.perdidos.map((p) => `- ${dataBr(p.data)}: ${p.titulo}`).join('\n');
    await avisar('perdido', 'Robô do Instagram: posts que não saíram',
      `Estes posts não saíram no dia certo e não serão publicados atrasados:\n\n${lista}\n\nAs receitas podem voltar num próximo pacote.`);
  }

  if (chave.renovavel !== false && precisaRenovar(chave, agora)) {
    try {
      const nova = await renovar({ token: chave.token, fetch: buscar });
      chave = { ...chave, token: nova.token, expiraEm: nova.expiraEm, renovadaEm: agora.toISOString() };
      await kv.put('chave', JSON.stringify(chave));
    } catch (erro) {
      const motivo = erro instanceof ErroInstagram ? erro.message : 'erro inesperado';
      await avisar('chave', 'Robô do Instagram: não consegui renovar a chave',
        `A chave de acesso do Instagram não foi renovada (motivo: ${motivo}).\n\nEla vale 60 dias desde a última renovação. Se vencer, o robô para de postar: peça ao Claude para guardar uma chave nova.`);
    }
  }

  let resumo = 'nada para hoje';
  const post = postDeHoje(fila, hoje);
  if (post) {
    const i = fila.indexOf(post);
    const atualizar = async (mudanca) => { fila[i] = { ...fila[i], ...mudanca }; await salvar(); };
    try {
      const base = { token: chave.token, usuario: chave.usuario, api: chave.api ?? API, fetch: buscar };
      let estado = post.container ? await estadoContainer({ ...base, container: post.container }) : null;
      if (estado === 'PUBLISHED') {
        await atualizar({ estado: 'publicado', erro: null });
      } else {
        let container = post.container;
        if (estado !== 'FINISHED') {
          const urls = post.imagens.map((k) => `${env.ENDERECO}/${k}`);
          container = await criarCarrossel({ ...base, urls, legenda: post.legenda });
          await atualizar({ container });
          estado = null;
          for (let n = 0; n < CONSULTAS; n += 1) {
            estado = await estadoContainer({ ...base, container });
            if (estado === 'FINISHED' || estado === 'ERROR' || estado === 'EXPIRED') break;
            await esperar(ESPERA_MS);
          }
          if (estado !== 'FINISHED') throw new ErroInstagram('o Instagram não conseguiu preparar as imagens a tempo');
        }
        const midia = await publicar({ ...base, container });
        await atualizar({ estado: 'publicado', midia, erro: null });
      }
      resumo = `publicado: ${post.titulo}`;
    } catch (erro) {
      const motivo = erro instanceof ErroInstagram ? erro.message : 'erro inesperado';
      const tentativas = (fila[i].tentativas ?? 0) + 1;
      const falhou = tentativas >= 2;
      await atualizar({ tentativas, erro: motivo, estado: falhou ? 'falhou' : 'esperando' });
      resumo = `erro: ${motivo}`;
      if (falhou) {
        await avisar('falha', `Robô do Instagram: o post de ${dataBr(post.data)} não saiu`,
          `O post "${post.titulo}" de ${dataBr(post.data)} não foi publicado depois de 2 tentativas.\n\nMotivo informado pelo Instagram: ${motivo}\n\nOs próximos dias continuam na fila normalmente.`);
      }
    }
  }

  const restantes = diasRestantes(fila, hoje);
  if (restantes <= 3) {
    await avisar('fila', 'Robô do Instagram: hora do próximo pacote',
      restantes === 0
        ? 'A fila do robô do Instagram acabou: não há posts para os próximos dias.\n\nPeça ao Claude o próximo pacote de 14 dias.'
        : `A fila do robô do Instagram tem só mais ${restantes} dia(s) de posts.\n\nPeça ao Claude o próximo pacote de 14 dias.`);
  }
  return resumo;
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (request.method === 'GET' && /^\/img\/[A-Za-z0-9-]+\.jpg$/.test(pathname)) {
      const bytes = await env.ROBO.get(pathname.slice(1), 'arrayBuffer');
      if (bytes) return new Response(bytes, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400' } });
    }
    return new Response('Não encontrado', { status: 404 });
  },

  async scheduled(evento, env, ctx) {
    const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
    ctx.waitUntil(rodar({ env, agora: new Date(evento.scheduledTime), esperar }).then((r) => console.log(`robô: ${r}`)));
  },
};
