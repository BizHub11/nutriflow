// Funções puras da fila de posts do robô do Instagram.
const DIA_MS = 24 * 60 * 60 * 1000;
const FUSO_MS = 3 * 60 * 60 * 1000; // Brasília = UTC-3, sem horário de verão.

export function hojeBrasilia(agora) {
  return new Date(agora.getTime() - FUSO_MS).toISOString().slice(0, 10);
}

export function postDeHoje(fila, hoje) {
  return fila.find((p) => p.estado === 'esperando' && p.data === hoje) ?? null;
}

export function marcarPerdidos(fila, hoje) {
  const perdidos = [];
  const nova = fila.map((p) => {
    if (p.estado === 'esperando' && p.data < hoje) {
      const perdido = { ...p, estado: 'falhou', erro: 'o robô não rodou nesse dia' };
      perdidos.push(perdido);
      return perdido;
    }
    return { ...p };
  });
  return { fila: nova, perdidos };
}

export function diasRestantes(fila, hoje) {
  return fila.filter((p) => p.estado === 'esperando' && p.data > hoje).length;
}

export function precisaAvisar(avisos, tipo, hoje) {
  return (avisos ?? {})[tipo] !== hoje;
}

export function registrarAviso(avisos, tipo, hoje) {
  return { ...(avisos ?? {}), [tipo]: hoje };
}

export function precisaRenovar(chave, agora) {
  if (!chave?.renovadaEm) return true;
  return agora.getTime() - new Date(chave.renovadaEm).getTime() > 7 * DIA_MS;
}
