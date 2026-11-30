"""Teste comparativo de geração de fotos: Cloudflare (FLUX Schnell, gratuito) x Google Gemini (Flash Lite Image).

Uso:
    python3 teste-fotos/gerar_teste.py            # gera nos dois serviços (os que tiverem chave)
    python3 teste-fotos/gerar_teste.py cloudflare # só um serviço

As chaves ficam em teste-fotos/.env (veja .env.example). O script nunca imprime as chaves.
Só usa a biblioteca padrão do Python: nada para instalar.
"""
import base64
import json
import ssl
import sys
import urllib.error
import urllib.request
from pathlib import Path

PASTA = Path(__file__).resolve().parent

# O Python do python.org no Mac às vezes não acha os certificados; usa os do sistema.
_CERTS_MAC = "/etc/ssl/cert.pem"
CONTEXTO_SSL = ssl.create_default_context(cafile=_CERTS_MAC if Path(_CERTS_MAC).exists() else None)
SAIDA = PASTA / "resultado"

ESTILO = (
    "Professional food photography for a healthy recipe cookbook. Photorealistic, natural soft "
    "side window light, gentle shadows, 45-degree angle, shallow depth of field, the dish in sharp "
    "focus. Simple matte ceramic tableware on a light wood or linen surface, two or three fresh raw "
    "ingredients from the recipe as minimal props. Appetizing, honest home-cooked portion. "
    "True-to-life natural colors, subtle and not oversaturated, realistic food textures. "
    "Any glass or jar is plain, smooth and clear, with no embossing, no label and no lettering. "
    "Only the ingredients described, no extra foods. No text, no logo, no watermark, no hands, no people."
)
VARIACOES = 2  # opções por receita, para escolher a melhor

# No app definitivo, esta descrição em inglês é escrita por Claude ao extrair cada receita.
RECEITAS = [
    {
        "slug": "tilapia-empanada",
        "titulo": "Filé de Tilápia Empanado",
        "atual": "../recipes/catalog/recipe-019.webp",
        "prato": "Two golden oven-baked tilapia fillets with a crisp oat crust, lemon wedges and "
                 "chopped parsley on top, served on a white plate with a small side of green salad.",
    },
    {
        "slug": "pudim-chia-cacau",
        "titulo": "Pudim de Chia com Cacau",
        "atual": "../recipes/catalog/recipe-121.webp",
        "prato": "A small plain clear glass of dark chocolate chia seed pudding, the chia seeds "
                 "visible in the thick creamy texture, topped with a few banana slices and a "
                 "sprinkle of cacao nibs, a teaspoon beside it.",
    },
    {
        "slug": "bowl-grao-de-bico",
        "titulo": "Bowl crocante de grão-de-bico",
        "atual": "../recipes/01-bowl-crocante-de-gr-o-de-bico.webp",
        "prato": "A wide bowl of fresh mixed greens with crispy smoked-paprika roasted chickpeas, "
                 "thinly sliced cucumber half-moons, halved cherry tomatoes, a drizzle of tahini lemon dressing "
                 "and pumpkin seeds, seen from above.",
    },
]


def ler_env():
    env = {}
    arquivo = PASTA.parent / ".env"
    if arquivo.exists():
        for linha in arquivo.read_text(encoding="utf-8").splitlines():
            linha = linha.strip()
            if linha and not linha.startswith("#") and "=" in linha:
                chave, valor = linha.split("=", 1)
                env[chave.strip()] = valor.strip().strip('"').strip("'")
    return env


def post_json(url, corpo, cabecalhos):
    req = urllib.request.Request(url, data=json.dumps(corpo).encode(), method="POST",
                                 headers={"Content-Type": "application/json", **cabecalhos})
    try:
        with urllib.request.urlopen(req, timeout=180, context=CONTEXTO_SSL) as resp:
            return json.loads(resp.read())
    except urllib.error.HTTPError as erro:
        detalhe = erro.read().decode(errors="replace")[:600]
        raise RuntimeError(f"HTTP {erro.code}: {detalhe}") from None


def achar_imagem_base64(objeto):
    """Procura a imagem em base64 em qualquer lugar da resposta (os formatos das APIs mudam)."""
    if isinstance(objeto, dict):
        if objeto.get("type") == "image" and isinstance(objeto.get("data"), str):
            return objeto["data"]
        for chave in ("image", "bytesBase64Encoded"):
            if isinstance(objeto.get(chave), str) and len(objeto[chave]) > 1000:
                return objeto[chave]
        inline = objeto.get("inlineData") or objeto.get("inline_data")
        if isinstance(inline, dict) and isinstance(inline.get("data"), str):
            return inline["data"]
        for valor in objeto.values():
            achado = achar_imagem_base64(valor)
            if achado:
                return achado
    elif isinstance(objeto, list):
        for item in objeto:
            achado = achar_imagem_base64(item)
            if achado:
                return achado
    return None


def gerar_cloudflare(prompt, env, semente):
    url = (f"https://api.cloudflare.com/client/v4/accounts/{env['CLOUDFLARE_ACCOUNT_ID']}"
           "/ai/run/@cf/black-forest-labs/flux-1-schnell")
    resposta = post_json(url, {"prompt": prompt, "steps": 8},
                         {"Authorization": f"Bearer {env['CLOUDFLARE_API_TOKEN']}"})
    return achar_imagem_base64(resposta), "jpg"


def gerar_gemini(prompt, env, semente):
    corpo = {
        "model": env.get("GEMINI_MODEL", "gemini-3.1-flash-lite-image"),
        "input": prompt,
        "response_format": {"type": "image", "mime_type": "image/jpeg",
                            "aspect_ratio": "4:3", "image_size": "1K"},
    }
    resposta = post_json("https://generativelanguage.googleapis.com/v1beta/interactions", corpo,
                         {"x-goog-api-key": env["GEMINI_API_KEY"], "Api-Revision": "2026-05-20"})
    return achar_imagem_base64(resposta), "jpg"


SERVICOS = {
    "cloudflare": (gerar_cloudflare, ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN"]),
    "gemini": (gerar_gemini, ["GEMINI_API_KEY"]),
}


def main():
    env = ler_env()
    pedidos = sys.argv[1:] or list(SERVICOS)
    SAIDA.mkdir(exist_ok=True)
    manifesto = []
    for nome in pedidos:
        funcao, chaves = SERVICOS[nome]
        faltando = [c for c in chaves if not env.get(c)]
        if faltando:
            print(f"[{nome}] pulado: falta {', '.join(faltando)} no teste-fotos/.env")
            continue
        for receita in RECEITAS:
            prompt = f"{receita['prato']} {ESTILO}"
            for v in range(1, VARIACOES + 1):
                try:
                    dados, ext = funcao(prompt, env, 1000 + v)
                    if not dados:
                        raise RuntimeError("a resposta não trouxe imagem")
                    arquivo = SAIDA / f"{receita['slug']}-{nome}-v{v}.{ext}"
                    arquivo.write_bytes(base64.b64decode(dados))
                    print(f"[{nome}] ok: {arquivo.name}")
                except Exception as erro:  # segue para a próxima
                    print(f"[{nome}] erro em {receita['titulo']} (opção {v}): {erro}")
    for receita in RECEITAS:
        manifesto.append({"titulo": receita["titulo"], "atual": receita["atual"],
                          "fotos": {f"{n}-v{v}": f"resultado/{receita['slug']}-{n}-v{v}.jpg"
                                    for n in SERVICOS for v in range(1, VARIACOES + 1)}})
    (PASTA / "manifesto.js").write_text(
        "window.TESTE = " + json.dumps(manifesto, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8")
    print("Pronto. Abra teste-fotos/comparar.html no navegador.")


if __name__ == "__main__":
    main()
