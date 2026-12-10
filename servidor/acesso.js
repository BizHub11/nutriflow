// Regras de acesso (lógica pura). Sem imports: roda no Node e no Cloudflare Workers.
// Datas são sempre 'AAAA-MM-DD' em UTC.

export const DIAS_ACESSO = 365;
const DIA_MS = 86400000;

function paraMs(dataISO) {
  const [a, m, d] = dataISO.split('-').map(Number);
  return Date.UTC(a, m - 1, d);
}

export function normalizarEmail(texto) {
  const e = String(texto ?? '').trim().toLowerCase();
  if (!e.includes('@') || /\s/.test(e)) return '';
  return e;
}

export function somarDias(dataISO, dias) {
  return new Date(paraMs(dataISO) + dias * DIA_MS).toISOString().slice(0, 10);
}

export function inicioDoNovoPedido(hojeISO, venceAtualISO) {
  return venceAtualISO && venceAtualISO > hojeISO ? venceAtualISO : hojeISO;
}

// Um pedido só vale dentro do próprio período (inicio..vence_em). Uma renovação começa no fim
// do período anterior; se o pedido anterior for reembolsado, a renovação só vale a partir do início dela.
export function resumirAcessos(linhas, hojeISO) {
  const porProduto = {};
  for (const l of linhas) {
    if (l.situacao !== 'ativo') continue;
    (porProduto[l.produto] ??= []).push(l);
  }
  const saida = {};
  for (const [produto, ativas] of Object.entries(porProduto)) {
    const cobrindo = ativas.filter((l) => (l.inicio ?? '') <= hojeISO && l.vence_em >= hojeISO);
    if (!cobrindo.length) {
      const vence_em = ativas.reduce((m, l) => (l.vence_em > m ? l.vence_em : m), '');
      saida[produto] = { vence_em, ativo: false, diasRestantes: 0 };
      continue;
    }
    // Segue a corrente de renovações emendadas a partir de hoje.
    let fim = cobrindo.reduce((m, l) => (l.vence_em > m ? l.vence_em : m), '');
    for (let mudou = true; mudou;) {
      mudou = false;
      for (const l of ativas) if ((l.inicio ?? '') <= fim && l.vence_em > fim) { fim = l.vence_em; mudou = true; }
    }
    saida[produto] = { vence_em: fim, ativo: true, diasRestantes: Math.round((paraMs(fim) - paraMs(hojeISO)) / DIA_MS) };
  }
  return saida;
}
