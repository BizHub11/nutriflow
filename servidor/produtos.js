// Mapa dos produtos da Kiwify para o que cada um libera no site.
// Como preencher: na Kiwify, abra o produto e copie o ID dele (o mesmo ID que
// chega no aviso de venda, campo Product.product_id). Depois escreva uma linha:
//   'ID-DO-PRODUTO-NA-KIWIFY': 'app',        // libera o app de receitas
//   'ID-DO-ORDER-BUMP-NA-KIWIFY': 'cardapio', // libera o cardápio
// Produto que não estiver aqui é registrado como "desconhecido" e não libera nada.
export const PRODUTOS_KIWIFY = {
  'ca9750b0-f419-11f1-8713-53773e5e5868': 'app', // FitCulinary: 1 ano de acesso (conferido no aviso real de 10/12/2026)
  '8ec37440-f4e8-11f1-b46e-69bbf133d15a': 'cardapio', // Cardápio Semanal (id do painel da Kiwify, 10/12/2026; conferir no 1º aviso real)
};
