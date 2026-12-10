import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizarEmail, DIAS_ACESSO, inicioDoNovoPedido, somarDias, resumirAcessos } from '../servidor/acesso.js';

test('normalizarEmail corta espaços e passa para minúsculas', () => {
  assert.equal(normalizarEmail(' Maria@Gmail.com '), 'maria@gmail.com');
});

test('normalizarEmail devolve vazio se não parecer e-mail', () => {
  assert.equal(normalizarEmail('sem-arroba'), '');
  assert.equal(normalizarEmail('maria @gmail.com'), '');
  assert.equal(normalizarEmail(undefined), '');
});

test('DIAS_ACESSO é 365', () => {
  assert.equal(DIAS_ACESSO, 365);
});

test('inicioDoNovoPedido usa o maior entre hoje e o vencimento atual', () => {
  assert.equal(inicioDoNovoPedido('2026-12-08', null), '2026-12-08');
  assert.equal(inicioDoNovoPedido('2026-12-08', '2027-03-01'), '2027-03-01');
  assert.equal(inicioDoNovoPedido('2026-12-08', '2026-01-01'), '2026-12-08');
});

test('somarDias soma em UTC', () => {
  assert.equal(somarDias('2026-12-08', 365), '2027-12-08');
  assert.equal(somarDias('2027-12-31', 1), '2028-01-01');
});

test('resumirAcessos considera só linhas ativas e pega o maior vencimento', () => {
  const r = resumirAcessos([
    { produto: 'fit', vence_em: '2030-01-01', situacao: 'cancelado' },
    { produto: 'fit', vence_em: '2027-01-10', situacao: 'ativo' },
    { produto: 'fit', vence_em: '2026-12-20', situacao: 'ativo' },
  ], '2026-12-08');
  assert.deepEqual(r, { fit: { vence_em: '2027-01-10', ativo: true, diasRestantes: 33 } });
});

test('resumirAcessos: vencendo hoje ainda vale; vencida ontem não', () => {
  const hoje = resumirAcessos([{ produto: 'a', vence_em: '2026-12-08', situacao: 'ativo' }], '2026-12-08');
  assert.deepEqual(hoje.a, { vence_em: '2026-12-08', ativo: true, diasRestantes: 0 });
  const ontem = resumirAcessos([{ produto: 'a', vence_em: '2026-12-07', situacao: 'ativo' }], '2026-12-08');
  assert.equal(ontem.a.ativo, false);
  assert.equal(ontem.a.diasRestantes, 0);
});

test('resumirAcessos: renovação conta só a partir do próprio início', () => {
  const linhas = [
    { produto: 'app', inicio: '2026-12-08', vence_em: '2027-12-08', situacao: 'cancelado' },
    { produto: 'app', inicio: '2027-12-08', vence_em: '2028-12-07', situacao: 'ativo' },
  ];
  assert.equal(resumirAcessos(linhas, '2027-01-01').app.ativo, false);
  assert.equal(resumirAcessos(linhas, '2027-12-08').app.ativo, true);
});

test('resumirAcessos: ano atual + renovação seguida somam o vencimento', () => {
  const r = resumirAcessos([
    { produto: 'app', inicio: '2026-12-08', vence_em: '2027-12-08', situacao: 'ativo' },
    { produto: 'app', inicio: '2027-12-08', vence_em: '2028-12-07', situacao: 'ativo' },
  ], '2027-01-01');
  assert.equal(r.app.ativo, true);
  assert.equal(r.app.vence_em, '2028-12-07');
});
