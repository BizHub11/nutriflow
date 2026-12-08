-- Esquema inicial da porta de acesso (D1 / SQLite). Datas com hora em ISO UTC completo.

CREATE TABLE acessos (
  pedido_id TEXT NOT NULL,
  produto TEXT NOT NULL,
  email TEXT NOT NULL,
  inicio TEXT NOT NULL,
  vence_em TEXT NOT NULL,
  situacao TEXT NOT NULL CHECK (situacao IN ('ativo', 'cancelado')),
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  PRIMARY KEY (pedido_id, produto)
);
CREATE INDEX idx_acessos_email ON acessos (email);

CREATE TABLE codigos (
  email TEXT PRIMARY KEY,
  codigo_hash TEXT NOT NULL,
  expira_em TEXT NOT NULL,
  tentativas INTEGER NOT NULL DEFAULT 0,
  criado_em TEXT NOT NULL
);

CREATE TABLE sessoes (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  expira_em TEXT NOT NULL,
  criado_em TEXT NOT NULL
);

CREATE TABLE envios (
  chave TEXT NOT NULL,
  criado_em TEXT NOT NULL
);
CREATE INDEX idx_envios_chave ON envios (chave, criado_em);

CREATE TABLE eventos_kiwify (
  id INTEGER PRIMARY KEY,
  recebido_em TEXT NOT NULL,
  tipo TEXT,
  pedido_id TEXT,
  corpo TEXT
);
