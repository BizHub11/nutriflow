// O arquivo com todas as receitas saiu do site na porta de acesso (as receitas completas só saem
// por /api/receitas, para quem tem acesso). Esta rota existe para que nenhuma cópia antiga dele,
// guardada pela Cloudflare, continue sendo entregue neste endereço.
export function onRequest() {
  return new Response('Não encontrado.', {
    status: 404,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
