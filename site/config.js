// Ajustes que o dono preenche. Nada aqui é secreto: o arquivo é público.
export const CONFIG = {
  checkoutApp: 'https://pay.kiwify.com.br/nm66tn0', // link de compra do app na Kiwify (some o botão "Liberar acesso" enquanto estiver vazio)
  checkoutCardapio: 'https://pay.kiwify.com.br/u6L1z7X', // oferta "Compra separada" (R$ 29,90) do Cardápio Semanal na Kiwify; o order bump usa o preço principal, R$ 17 (some o botão de compra do cardápio enquanto estiver vazio)
  contato: 'contato@fitculinary.com.br',
  responsavel: 'Bruno Cia Elias Ortolan', // nome do responsável pelos dados (pessoa física ou CNPJ); vazio mostra "a definir"
};
