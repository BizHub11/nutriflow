import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  hojeBrasilia, postDeHoje, marcarPerdidos, diasRestantes,
  precisaAvisar, registrarAviso, precisaRenovar,
} from '../robo/fila.js';

const post = (data, estado = 'esperando', id = `r-${data}`) => ({ data, id, titulo: id, legenda: '', imagens: [], estado, tentativas: 0 });

test('hojeBrasilia usa o fuso de Brasília (UTC-3)', () => {
  assert.equal(hojeBrasilia(new Date('2026-12-17T02:30:00Z')), '2026-12-16');
  assert.equal(hojeBrasilia(new Date('2026-12-16T15:00:00Z')), '2026-12-16');
  assert.equal(hojeBrasilia(new Date('2026-12-17T03:00:00Z')), '2026-12-17');
});

test('postDeHoje só pega o esperando do dia', () => {
  assert.equal(postDeHoje([], '2026-12-16'), null);
  assert.equal(postDeHoje([post('2026-12-16', 'publicado')], '2026-12-16'), null);
  assert.equal(postDeHoje([post('2026-12-16', 'falhou')], '2026-12-16'), null);
  const p = post('2026-12-16');
  assert.equal(postDeHoje([post('2026-12-15'), p, post('2026-12-17')], '2026-12-16'), p);
});

test('marcarPerdidos marca só os esperando de dias passados, sem alterar a fila recebida', () => {
  const fila = [post('2026-12-15'), post('2026-12-16'), post('2026-12-14', 'publicado')];
  const copia = structuredClone(fila);
  const { fila: nova, perdidos } = marcarPerdidos(fila, '2026-12-16');
  assert.deepEqual(fila, copia);
  assert.equal(nova[0].estado, 'falhou');
  assert.equal(nova[0].erro, 'o robô não rodou nesse dia');
  assert.equal(nova[1].estado, 'esperando');
  assert.equal(nova[2].estado, 'publicado');
  assert.deepEqual(perdidos.map((p) => p.data), ['2026-12-15']);
});

test('diasRestantes conta só os esperando depois de hoje', () => {
  const fila = [post('2026-12-16'), post('2026-12-17'), post('2026-12-18'), post('2026-12-19', 'falhou')];
  assert.equal(diasRestantes(fila, '2026-12-16'), 2);
  assert.equal(diasRestantes([], '2026-12-16'), 0);
});

test('aviso de cada tipo sai no máximo uma vez por dia', () => {
  assert.equal(precisaAvisar({ falha: '2026-12-16' }, 'falha', '2026-12-16'), false);
  assert.equal(precisaAvisar({ falha: '2026-12-16' }, 'falha', '2026-12-17'), true);
  assert.equal(precisaAvisar({}, 'fila', '2026-12-16'), true);
  const original = { falha: '2026-12-15' };
  const novo = registrarAviso(original, 'falha', '2026-12-16');
  assert.deepEqual(novo, { falha: '2026-12-16' });
  assert.deepEqual(original, { falha: '2026-12-15' });
});

test('renova a chave com mais de 7 dias ou sem data', () => {
  assert.equal(precisaRenovar({ renovadaEm: '2026-12-09T15:00:00Z' }, new Date('2026-12-16T15:00:01Z')), true);
  assert.equal(precisaRenovar({ renovadaEm: '2026-12-10T15:00:00Z' }, new Date('2026-12-16T15:00:00Z')), false);
  assert.equal(precisaRenovar({}, new Date('2026-12-16T15:00:00Z')), true);
});
