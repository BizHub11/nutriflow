// Avisos do robô para o dono, pelo Resend. Só Web APIs (fetch).
export async function enviarAviso({ assunto, texto, apiKey, fetch: buscar = fetch }) {
  try {
    const r = await buscar('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'FitCulinary Robô <robo@fitculinary.com.br>',
        to: ['contato@fitculinary.com.br'],
        subject: assunto,
        text: texto,
      }),
    });
    if (r && r.ok) return true;
    console.error(`Resend falhou ao enviar o aviso: status ${r?.status ?? 'desconhecido'}`);
    return false;
  } catch (erro) {
    console.error(`Resend falhou ao enviar o aviso: ${erro?.name ?? 'erro de rede'}`);
    return false;
  }
}
