// Envio do código de acesso pelo Resend. Só Web APIs (fetch).
const escapar = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export async function enviarCodigo({ para, codigo, apiKey, fetch: buscar = fetch }) {
  const texto = `Seu código do FitCulinary: ${codigo}\n\nEle vale por 10 minutos.\n\nSe não foi você, ignore este e-mail.`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:16px;color:#222">
<p>Seu código do FitCulinary:</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:6px">${escapar(codigo)}</p>
<p>Ele vale por 10 minutos.</p>
<p>Se não foi você, ignore este e-mail.</p>
</div>`;
  try {
    const r = await buscar('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'FitCulinary <acesso@fitculinary.com.br>',
        to: [para],
        subject: `Seu código do FitCulinary: ${codigo}`,
        text: texto,
        html,
      }),
    });
    if (r && r.ok) return true;
    console.error(`Resend falhou ao enviar o código: status ${r?.status ?? 'desconhecido'}`);
    return false;
  } catch (erro) {
    console.error(`Resend falhou ao enviar o código: ${erro?.name ?? 'erro de rede'}`);
    return false;
  }
}
