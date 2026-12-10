// Operações no banco D1. Sem imports de Node: roda no Cloudflare Workers.
// Todo valor entra por bind (nunca colado no texto do SQL).
import { DIAS_ACESSO, inicioDoNovoPedido, normalizarEmail, somarDias } from './acesso.js';

// Contrato: todo agoraISO é um valor de new Date().toISOString() (UTC, termina em Z).
// Os e-mails recebidos são normalizados aqui dentro (minúsculas, sem espaços).

const MIN_MS = 60000;
const DIA_MS = 86400000;
const VALIDADE_CODIGO_MS = 10 * MIN_MS;
const MAX_TENTATIVAS = 5;
const VALIDADE_SESSAO_MS = 30 * DIA_MS;
const RETENCAO_EVENTOS_MS = 90 * DIA_MS;

function somarMs(agoraISO, ms) {
  return new Date(Date.parse(agoraISO) + ms).toISOString();
}

export async function registrarEvento(db, { tipo, pedidoId, corpo }, agoraISO = new Date().toISOString()) {
  await db.batch([
    db.prepare('DELETE FROM eventos_kiwify WHERE recebido_em < ?').bind(somarMs(agoraISO, -RETENCAO_EVENTOS_MS)),
    db
      .prepare('INSERT INTO eventos_kiwify (recebido_em, tipo, pedido_id, corpo) VALUES (?, ?, ?, ?)')
      .bind(agoraISO, tipo ?? null, pedidoId ?? null, corpo ?? null),
  ]);
}

export async function aprovarPedido(db, { pedidoId, email: emailBruto, itens }, agoraISO) {
  const email = normalizarEmail(emailBruto);
  const hoje = agoraISO.slice(0, 10);
  const comandos = [];
  for (const produto of itens) {
    const existente = await db
      .prepare('SELECT situacao, email FROM acessos WHERE pedido_id = ? AND produto = ?')
      .bind(pedidoId, produto)
      .first();
    if (existente) {
      // Aviso repetido (ou cancelamento que chegou antes): não duplica nem reativa.
      // Só completa o e-mail se o cancelamento adiantado não o conhecia.
      if (!existente.email) {
        comandos.push(
          db
            .prepare('UPDATE acessos SET email = ?, atualizado_em = ? WHERE pedido_id = ? AND produto = ?')
            .bind(email, agoraISO, pedidoId, produto),
        );
      }
      continue;
    }
    const atual = await db
      .prepare("SELECT MAX(vence_em) AS vence FROM acessos WHERE email = ? AND produto = ? AND situacao = 'ativo'")
      .bind(email, produto)
      .first();
    const inicio = inicioDoNovoPedido(hoje, atual?.vence ?? null);
    const venceEm = somarDias(inicio, DIAS_ACESSO);
    comandos.push(
      db
        .prepare(
          `INSERT INTO acessos (pedido_id, produto, email, inicio, vence_em, situacao, criado_em, atualizado_em)
           VALUES (?, ?, ?, ?, ?, 'ativo', ?, ?)
           ON CONFLICT (pedido_id, produto) DO NOTHING`,
        )
        .bind(pedidoId, produto, email, inicio, venceEm, agoraISO, agoraISO),
    );
  }
  if (comandos.length) await db.batch(comandos);
}

// Quem chama deve passar `itens` e `email` sempre que souber (assim um reembolso que chega
// antes da aprovação já grava a linha cancelada). `itens: null` só mexe em linhas que já existem.
export async function cancelarPedido(db, { pedidoId, itens, email: emailBruto }, agoraISO) {
  const email = normalizarEmail(emailBruto);
  if (!itens) {
    await db
      .prepare("UPDATE acessos SET situacao = 'cancelado', atualizado_em = ? WHERE pedido_id = ?")
      .bind(agoraISO, pedidoId)
      .run();
    return;
  }
  const hoje = agoraISO.slice(0, 10);
  if (!itens.length) return;
  await db.batch(
    itens.map((produto) =>
      db
        .prepare(
          `INSERT INTO acessos (pedido_id, produto, email, inicio, vence_em, situacao, criado_em, atualizado_em)
           VALUES (?, ?, ?, ?, ?, 'cancelado', ?, ?)
           ON CONFLICT (pedido_id, produto) DO UPDATE SET situacao = 'cancelado', atualizado_em = excluded.atualizado_em`,
        )
        .bind(pedidoId, produto, email ?? '', hoje, hoje, agoraISO, agoraISO),
    ),
  );
}

export async function acessosDe(db, emailBruto) {
  const email = normalizarEmail(emailBruto);
  const { results } = await db
    .prepare('SELECT * FROM acessos WHERE email = ? ORDER BY inicio, pedido_id, produto')
    .bind(email)
    .all();
  return results;
}

export async function salvarCodigo(db, emailBruto, codigoHash, agoraISO) {
  const email = normalizarEmail(emailBruto);
  await db
    .prepare(
      `INSERT INTO codigos (email, codigo_hash, expira_em, tentativas, criado_em)
       VALUES (?, ?, ?, 0, ?)
       ON CONFLICT (email) DO UPDATE SET codigo_hash = excluded.codigo_hash, expira_em = excluded.expira_em,
         tentativas = 0, criado_em = excluded.criado_em`,
    )
    .bind(email, codigoHash, somarMs(agoraISO, VALIDADE_CODIGO_MS), agoraISO)
    .run();
}

export async function conferirCodigo(db, emailBruto, codigoHash, agoraISO) {
  const email = normalizarEmail(emailBruto);
  // Gastar a tentativa é um único comando atômico: palpites em paralelo não furam o limite.
  const gasta = await db
    .prepare(
      `UPDATE codigos SET tentativas = tentativas + 1
       WHERE email = ? AND tentativas < ? AND expira_em >= ?
       RETURNING codigo_hash`,
    )
    .bind(email, MAX_TENTATIVAS, agoraISO)
    .first();
  if (!gasta) {
    const linha = await db.prepare('SELECT tentativas FROM codigos WHERE email = ?').bind(email).first();
    if (!linha) return 'errado';
    return linha.tentativas >= MAX_TENTATIVAS ? 'bloqueado' : 'expirado';
  }
  if (gasta.codigo_hash !== codigoHash) return 'errado';
  // Só um dos envios certos simultâneos consegue apagar a linha.
  const r = await db
    .prepare('DELETE FROM codigos WHERE email = ? AND codigo_hash = ?')
    .bind(email, codigoHash)
    .run();
  return r.meta.changes === 1 ? 'ok' : 'errado';
}

export async function contarEnvios(db, chave, desdeISO) {
  const r = await db
    .prepare('SELECT COUNT(*) AS n FROM envios WHERE chave = ? AND criado_em > ?')
    .bind(chave, desdeISO)
    .first();
  return Number(r?.n ?? 0);
}

export async function registrarEnvio(db, chave, agoraISO) {
  await db.prepare('INSERT INTO envios (chave, criado_em) VALUES (?, ?)').bind(chave, agoraISO).run();
}

export async function criarSessao(db, tokenHash, emailBruto, agoraISO) {
  const email = normalizarEmail(emailBruto);
  await db
    .prepare('INSERT INTO sessoes (token_hash, email, expira_em, criado_em) VALUES (?, ?, ?, ?)')
    .bind(tokenHash, email, somarMs(agoraISO, VALIDADE_SESSAO_MS), agoraISO)
    .run();
}

export async function emailDaSessao(db, tokenHash, agoraISO) {
  const r = await db
    .prepare('SELECT email FROM sessoes WHERE token_hash = ? AND expira_em > ?')
    .bind(tokenHash, agoraISO)
    .first();
  return r?.email ?? null;
}

export async function apagarSessao(db, tokenHash) {
  await db.prepare('DELETE FROM sessoes WHERE token_hash = ?').bind(tokenHash).run();
}

// Apaga o que já não serve: sessões vencidas, códigos vencidos há mais de 1 dia (até lá a pessoa ainda
// vê "Código expirado") e registros de envio com mais de 1 dia (os limites olham no máximo 1 dia para trás).
export async function limparAntigos(db, agoraISO) {
  await db.batch([
    db.prepare('DELETE FROM sessoes WHERE expira_em <= ?').bind(agoraISO),
    db.prepare('DELETE FROM codigos WHERE expira_em < ?').bind(somarMs(agoraISO, -DIA_MS)),
    db.prepare('DELETE FROM envios WHERE criado_em < ?').bind(somarMs(agoraISO, -DIA_MS)),
  ]);
}
