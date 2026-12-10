"""Libera, cancela e consulta acessos do FitCulinary direto no banco (D1), sem passar pela Kiwify.

Uso:
  python3 -m ferramentas.acesso [--previa] liberar <email> <produto> [dias=365]
  python3 -m ferramentas.acesso [--previa] cancelar <email> <produto>
  python3 -m ferramentas.acesso [--previa] trocar-email <email-antigo> <email-novo>
  python3 -m ferramentas.acesso [--previa] ver <email>

Produtos: app, cardapio. Sem --previa usa o banco de produção (fitculinary).
As chaves do Cloudflare vêm do .env e nunca são exibidas.
"""
import hashlib
import os
import re
import subprocess
import sys
from datetime import datetime, timezone

from ferramentas.gerar_foto import CHAVES_CLOUDFLARE, ler_env

PRODUTOS = ("app", "cardapio")
DIAS_PADRAO = 365
DIAS_MAXIMO = 3650
BANCO = "fitculinary"
BANCO_PREVIA = "fitculinary-previa"

# Estrita de propósito: sem aspas, espaços internos, ponto e vírgula, barras etc.
RE_EMAIL = re.compile(r"^[a-z0-9._%+\-]+@[a-z0-9\-]+(\.[a-z0-9\-]+)+$")
RE_DIAS = re.compile(r"^[0-9]{1,5}$")

AGORA_SQL = "strftime('%Y-%m-%dT%H:%M:%fZ','now')"


def validar_email(bruto):
    email = str(bruto).strip().lower()
    if len(email) > 254 or not RE_EMAIL.match(email):
        raise ValueError(f"E-mail inválido: {bruto!r}")
    return email


def validar_produto(produto):
    if produto not in PRODUTOS:
        raise ValueError(f"Produto inválido: {produto!r} (use {' ou '.join(PRODUTOS)})")
    return produto


def validar_dias(bruto):
    texto = str(bruto).strip()
    if not RE_DIAS.match(texto) or not 1 <= int(texto) <= DIAS_MAXIMO:
        raise ValueError(f"Dias inválidos: {bruto!r} (número inteiro de 1 a {DIAS_MAXIMO})")
    return int(texto)


def _exigir(args, minimo, maximo, sub):
    if not minimo <= len(args) <= maximo:
        raise ValueError(f"Número de argumentos errado para '{sub}'.")


def montar_sql(subcomando, args, hoje=None, hora=None):
    """Valida tudo e devolve o SQL. Só entram no texto valores que passaram pela lista/regex."""
    args = list(args)
    agora = datetime.now(timezone.utc)
    hoje = hoje or agora.strftime("%Y-%m-%d")
    hora = hora or agora.strftime("%H%M%S")
    if subcomando == "liberar":
        _exigir(args, 2, 3, subcomando)
        email = validar_email(args[0])
        produto = validar_produto(args[1])
        dias = validar_dias(args[2]) if len(args) == 3 else DIAS_PADRAO
        # Único por chamada (hora + parte do hash do e-mail): dois clientes no mesmo dia não se chocam.
        marca = hashlib.sha256(email.encode()).hexdigest()[:6]
        pedido_id = f"manual-{hoje.replace('-', '')}-liberar-{hora}-{marca}"
        # Mesma regra do app (inicioDoNovoPedido): renovação soma a partir do que for mais tarde,
        # hoje ou o vencimento atual. Cada chamada cria uma linha nova: repetir por engano SOMA mais
        # um período (para desfazer, use `cancelar`).
        return (
            "INSERT INTO acessos (pedido_id, produto, email, inicio, vence_em, situacao, criado_em, atualizado_em) "
            f"SELECT '{pedido_id}', '{produto}', '{email}', i, date(i, '+{dias} days'), 'ativo', {AGORA_SQL}, {AGORA_SQL} "
            "FROM (SELECT MAX(date('now'), COALESCE((SELECT MAX(vence_em) FROM acessos "
            f"WHERE email = '{email}' AND produto = '{produto}' AND situacao = 'ativo'), date('now'))) AS i) "
            "WHERE true ON CONFLICT (pedido_id, produto) DO NOTHING;"
        )
    if subcomando == "cancelar":
        _exigir(args, 2, 2, subcomando)
        email = validar_email(args[0])
        produto = validar_produto(args[1])
        return (
            f"UPDATE acessos SET situacao = 'cancelado', atualizado_em = {AGORA_SQL} "
            f"WHERE email = '{email}' AND produto = '{produto}' AND situacao = 'ativo';"
        )
    if subcomando == "trocar-email":
        _exigir(args, 2, 2, subcomando)
        antigo = validar_email(args[0])
        novo = validar_email(args[1])
        return (
            f"UPDATE acessos SET email = '{novo}', atualizado_em = {AGORA_SQL} WHERE email = '{antigo}'; "
            f"DELETE FROM sessoes WHERE email = '{antigo}'; "
            f"DELETE FROM codigos WHERE email = '{antigo}';"
        )
    if subcomando == "ver":
        _exigir(args, 1, 1, subcomando)
        email = validar_email(args[0])
        return (
            "SELECT pedido_id, produto, email, inicio, vence_em, situacao FROM acessos "
            f"WHERE email = '{email}' ORDER BY inicio, pedido_id, produto;"
        )
    raise ValueError("Subcomando desconhecido. Use: liberar, cancelar, trocar-email ou ver.")


def executar(sql, previa=False):
    env = dict(os.environ)
    env.update({c: v for c, v in ler_env().items() if c in CHAVES_CLOUDFLARE})
    comando = ["npx", "--yes", "wrangler", "d1", "execute", BANCO_PREVIA if previa else BANCO, "--remote"]
    if previa:
        comando += ["--env", "preview"]
    comando += ["--command", sql]
    return subprocess.run(comando, env=env).returncode


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    previa = "--previa" in argv
    argv = [a for a in argv if a != "--previa"]
    if not argv:
        print(__doc__)
        return 1
    try:
        sql = montar_sql(argv[0], argv[1:])
    except ValueError as erro:
        print(f"Erro: {erro}")
        return 1
    codigo = executar(sql, previa)
    if codigo == 0 and argv[0] in ("liberar", "cancelar", "trocar-email"):
        # Mostra como o e-mail ficou, para um comando que não fez nada não passar despercebido.
        afetado = argv[2] if argv[0] == "trocar-email" else argv[1]
        print("Situação atual:")
        codigo = executar(montar_sql("ver", [afetado]), previa)
    return codigo


if __name__ == "__main__":
    sys.exit(main())
