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

export function resumirAcessos(linhas, hojeISO) {
  const maior = {};
  for (const l of linhas) {
    if (l.situacao !== 'ativo') continue;
    if (!maior[l.produto] || l.vence_em > maior[l.produto]) maior[l.produto] = l.vence_em;
  }
  const saida = {};
  for (const [produto, vence_em] of Object.entries(maior)) {
    const ativo = vence_em >= hojeISO;
    const diasRestantes = ativo ? Math.round((paraMs(vence_em) - paraMs(hojeISO)) / DIA_MS) : 0;
    saida[produto] = { vence_em, ativo, diasRestantes };
  }
  return saida;
}
