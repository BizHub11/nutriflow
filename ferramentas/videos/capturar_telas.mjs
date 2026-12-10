// Captura telas reais do app local (logado) em tamanho de celular, via Chrome DevTools.
import { writeFileSync } from 'node:fs';
const OUT = '/Users/macbook/Downloads/nutriflow/rascunhos/videos/dark/';
const BASE = 'http://localhost:8788/';
const alvo = await (await fetch('http://127.0.0.1:9333/json/new?about:blank', { method: 'PUT' })).json();
const ws = new WebSocket(alvo.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pend = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); }).then((m) => { if (m.error) throw new Error(method + ': ' + m.error.message); return m.result; });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const js = async (expr) => (await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value;
const W = 390, H = 844, DPR = 3;
await cmd('Page.enable'); await cmd('Network.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: true });
await cmd('Network.setCookie', { name: 'nf_sessao', value: 'tokendetestelocalcardapio123', url: BASE, path: '/' });
async function ir(hash) { await cmd('Page.navigate', { url: BASE + 'x?' + Date.now() }).catch(()=>{}); await cmd('Page.navigate', { url: BASE + hash }); await espera(2500); }
async function inteira(nome, extra = {}) {
  const altura = Math.min(4000, await js('Math.ceil(document.documentElement.scrollHeight)'));
  await js('window.scrollTo(0,0)');
  const img = await cmd('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: W, height: altura, scale: 1 } });
  writeFileSync(OUT + nome + '.png', Buffer.from(img.data, 'base64'));
  writeFileSync(OUT + nome + '.json', JSON.stringify({ largura: W, altura, dpr: DPR, ...extra }));
  console.log(nome, altura);
}
const caixa = (sel) => js(`(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+window.scrollY+r.height/2,topo:r.y+window.scrollY}})()`);
await ir('');
await inteira('1-inicio', { chip10: await caixa('#filtro-tempo .chip[data-valor="10"]'), conta: await js('document.querySelector("#contagem")?.textContent') });
await js('document.querySelector(\'#filtro-tempo .chip[data-valor="10"]\').click()'); await espera(800);
await inteira('2-filtro10', { conta: await js('document.querySelector("#contagem")?.textContent') });
await ir('#receita/omelete-de-verdes-em-10-min');
await inteira('3-receita');
await ir('#cardapio/semana-1');
await js('document.querySelectorAll("#tela-cardapio details").forEach(d=>d.open=true)'); await espera(800);
await inteira('4-cardapio', { abas: await caixa('.abas-semanas'), domingo: await caixa('#tela-cardapio details:nth-of-type(1)'), compras: await caixa('#tela-cardapio details:nth-of-type(2)'), dia: await caixa('.cardapio-dia') });
ws.close();
