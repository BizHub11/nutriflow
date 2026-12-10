import { test } from 'node:test';
import assert from 'node:assert/strict';

test('endereço antigo /dados/receitas.json responde 404 e não deixa guardar cópia', async () => {
  const { onRequest } = await import('../functions/dados/receitas.json.js');
  const r = await onRequest({ request: new Request('https://x.test/dados/receitas.json') });
  assert.equal(r.status, 404);
  assert.match(r.headers.get('cache-control') ?? '', /no-store/);
  assert.doesNotMatch(await r.text(), /ingredientes|passos/);
});
