// D1 falso para testes: mesma forma da API do Cloudflare D1, sobre o SQLite embutido do Node.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

const MIGRACAO = new URL('../../migracoes/0001_inicial.sql', import.meta.url);

function instrucao(sqlite, sql, args = []) {
  return {
    bind: (...novos) => instrucao(sqlite, sql, novos),
    async first() {
      const l = sqlite.prepare(sql).get(...args);
      return l ? { ...l } : null;
    },
    async all() {
      return { results: sqlite.prepare(sql).all(...args).map((l) => ({ ...l })) };
    },
    async run() {
      const r = sqlite.prepare(sql).run(...args);
      return { success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
    },
    _executar() {
      const st = sqlite.prepare(sql);
      if (/^\s*(select|with)/i.test(sql)) return { results: st.all(...args).map((l) => ({ ...l })) };
      const r = st.run(...args);
      return { success: true, meta: { changes: Number(r.changes) } };
    },
  };
}

export function criarD1Falso() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(MIGRACAO, 'utf8'));
  return {
    prepare: (sql) => instrucao(sqlite, sql),
    async batch(lista) {
      sqlite.exec('BEGIN');
      try {
        const saida = lista.map((s) => s._executar());
        sqlite.exec('COMMIT');
        return saida;
      } catch (e) {
        sqlite.exec('ROLLBACK');
        throw e;
      }
    },
  };
}
