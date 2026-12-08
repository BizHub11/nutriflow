import { normalizarEmail, resumirAcessos } from '../../servidor/acesso.js';
import { acessosDe, contarEnvios, registrarEnvio, salvarCodigo } from '../../servidor/banco.js';
import { enviarCodigo } from '../../servidor/email.js';
import { agora, gerarCodigo, hashCodigo, json, lerJson } from '../../servidor/sessao.js';

const FRASE = 'Se esse e-mail tiver acesso, o código chega em instantes.';
const MIN_MS = 60000;
const HORA_MS = 3600000;
const resposta = () => json({ mensagem: FRASE });
const antes = (iso, ms) => new Date(Date.parse(iso) - ms).toISOString();

export async function onRequestPost({ request, env }) {
  const { email: bruto } = await lerJson(request);
  const email = normalizarEmail(bruto);
  if (!email) return resposta();

  const agoraISO = agora(env);
  const chaveIp = `ip:${request.headers.get('CF-Connecting-IP') ?? 'desconhecido'}`;
  if ((await contarEnvios(env.DB, chaveIp, antes(agoraISO, HORA_MS))) >= 20) return resposta();
  await registrarEnvio(env.DB, chaveIp, agoraISO);

  const resumo = resumirAcessos(await acessosDe(env.DB, email), agoraISO.slice(0, 10));
  if (!resumo.app?.ativo) return resposta();

  const chaveEmail = `email:${email}`;
  if ((await contarEnvios(env.DB, chaveEmail, antes(agoraISO, MIN_MS))) >= 1) return resposta();
  if ((await contarEnvios(env.DB, chaveEmail, antes(agoraISO, HORA_MS))) >= 5) return resposta();
  await registrarEnvio(env.DB, chaveEmail, agoraISO);

  const codigo = gerarCodigo();
  await salvarCodigo(env.DB, email, await hashCodigo(email, codigo, env.SEGREDO_APP), agoraISO);
  await enviarCodigo({ para: email, codigo, apiKey: env.RESEND_API_KEY, fetch: env.FETCH ?? fetch });
  return resposta();
}
