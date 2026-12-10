import { normalizarEmail, resumirAcessos } from '../../servidor/acesso.js';
import { acessosDe, contarEnvios, limparAntigos, registrarEnvio, salvarCodigo } from '../../servidor/banco.js';
import { enviarCodigo } from '../../servidor/email.js';
import { agora, gerarCodigo, hashCodigo, json, lerJson, NAO_JSON, pedidoJson } from '../../servidor/sessao.js';

const FRASE = 'Se esse e-mail tiver acesso, o código chega em instantes.';
const MIN_MS = 60000;
const HORA_MS = 3600000;
const DIA_MS = 86400000;
const resposta = () => json({ mensagem: FRASE });
const antes = (iso, ms) => new Date(Date.parse(iso) - ms).toISOString();

// Responde sempre na hora e com a mesma frase; o resto (limites, código, e-mail) roda depois,
// em `waitUntil`, para o tempo de resposta não revelar quem é cliente.
export async function onRequestPost({ request, env, waitUntil }) {
  if (!pedidoJson(request)) return NAO_JSON();
  const { email: bruto } = await lerJson(request);
  const email = normalizarEmail(bruto);
  if (!email) return resposta();
  const ip = request.headers.get('CF-Connecting-IP') ?? 'desconhecido';
  const trabalho = enviarSePuder(env, email, ip).catch((erro) => console.error('Falha ao preparar o código:', erro?.message ?? erro));
  if (waitUntil) waitUntil(trabalho); else await trabalho;
  return resposta();
}

async function enviarSePuder(env, email, ip) {
  const agoraISO = agora(env);
  await limparAntigos(env.DB, agoraISO);
  const chaveIp = `ip:${ip}`;
  if ((await contarEnvios(env.DB, chaveIp, antes(agoraISO, HORA_MS))) >= 20) return;
  await registrarEnvio(env.DB, chaveIp, agoraISO);

  const resumo = resumirAcessos(await acessosDe(env.DB, email), agoraISO.slice(0, 10));
  if (!resumo.app?.ativo) return;

  const chaveEmail = `email:${email}`;
  if ((await contarEnvios(env.DB, chaveEmail, antes(agoraISO, MIN_MS))) >= 1) return;
  if ((await contarEnvios(env.DB, chaveEmail, antes(agoraISO, HORA_MS))) >= 5) return;
  if ((await contarEnvios(env.DB, chaveEmail, antes(agoraISO, DIA_MS))) >= 10) return;
  await registrarEnvio(env.DB, chaveEmail, agoraISO);

  const codigo = gerarCodigo();
  await salvarCodigo(env.DB, email, await hashCodigo(email, codigo, env.SEGREDO_APP), agoraISO);
  await enviarCodigo({ para: email, codigo, apiKey: env.RESEND_API_KEY, fetch: env.FETCH ?? fetch });
}
