# Novo visual — plano

**Spec:** `docs/specs/2026-12-01-novo-visual-design.md`. Execução inline, TDD onde há comportamento.

1. **Validador recusa o rendimento-modelo.** Teste `test_rendimento_modelo` em `ferramentas/testes/test_validar.py` (`rendimento="Consulte as quantidades da ficha técnica anexada."` → erro "texto-modelo"); falha; adicionar `"ficha técnica anexada"` a `TEXTOS_MODELO`; limpar o campo nas 129 receitas (`""`); `validar` verde.
2. **Seções sabem sua coluna.** Teste em `testes/receitas.test.js`: `montarSecoes` devolve `coluna` = `topo` (Em resumo), `lado` (Ingredientes, Utensílios), `principal` (demais). Ajustar o teste existente do resumo. Implementar em `site/js/receitas.js`.
3. **Página da receita em dois blocos.** `site/app.js`: `renderizarReceita` agrupa por `coluna` em `.receita-resumo`, `.receita-lado`, `.receita-principal`; seção ganha classe `secao-<slug>` para cor (resumo/dica).
4. **Novo CSS + fontes.** `site/index.html` troca DM Sans por Inter + JetBrains Mono; `site/styles.css` reescrito no novo estilo.
5. **Conferência visual** em 1280px e 375px (lista e receita), commit "Novo visual e páginas de receita alinhadas".
