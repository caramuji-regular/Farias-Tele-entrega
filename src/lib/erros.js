// Traduz os códigos de erro das funções do banco e do Supabase para mensagens claras.
const MENSAGENS = {
  estoque_insuficiente: 'Um dos produtos não tem estoque suficiente. Reduza a quantidade ou remova o item.',
  quantidade_invalida: 'Uma das quantidades não é permitida para o produto. Ajuste no carrinho.',
  item_invalido: 'Um dos itens do carrinho não está mais disponível.',
  produto_indisponivel: 'Um dos produtos não está mais à venda. Remova-o do carrinho.',
  pedido_minimo_nao_atingido: 'O valor do pedido ainda não atingiu o mínimo da loja.',
  pagamento_indisponivel: 'Essa forma de pagamento não está disponível. Escolha outra.',
  pagamento_invalido: 'Escolha uma forma de pagamento.',
  troco_invalido: 'O valor do troco precisa ser maior ou igual ao total do pedido.',
  cupom_invalido: 'Cupom não encontrado.',
  cupom_expirado: 'Este cupom expirou.',
  cupom_esgotado: 'Este cupom atingiu o limite de usos.',
  cupom_pedido_minimo: 'O pedido não atinge o valor mínimo deste cupom.',
  bairro_invalido: 'Escolha uma cidade de entrega válida.',
  endereco_invalido: 'Informe rua, número e bairro.',
  cliente_invalido: 'Confira o nome e o telefone com DDD.',
  carrinho_vazio: 'Seu carrinho está vazio.',
  carrinho_grande_demais: 'O carrinho tem itens demais. Divida em dois pedidos.',
  loja_invalida: 'Loja indisponível no momento.',
  estoque_nao_encontrado: 'Item de estoque não encontrado.',
  produto_nao_encontrado: 'Produto não encontrado.',
  variacao_invalida: 'Variação inválida para este produto.',
  minimo_invalido: 'O estoque mínimo não pode ser negativo.',
  sem_permissao: 'Você não tem permissão para esta ação.',
  sem_acesso: 'Seu usuário não está vinculado a uma loja.',
  transicao_invalida: 'Esse status não pode ser aplicado agora. Atualize a lista e tente de novo.',
  pedido_encerrado: 'Este pedido já foi encerrado.',
  entregador_invalido: 'Entregador inválido.',
  estoque_nao_cadastrado: 'Algum produto deste pedido não tem estoque cadastrado. Cadastre o estoque e tente de novo.',
  nome_invalido: 'Informe um nome válido.',
  periodo_invalido: 'Período inválido.',
  pedido_nao_encontrado: 'Pedido não encontrado. Confira o número e o telefone.',
  categoria_pai_invalida: 'Categoria principal inválida.',
  subcategoria_de_subcategoria: 'Uma subcategoria não pode ter subcategorias.',
  categoria_com_subcategorias: 'Esta categoria tem subcategorias e não pode virar subcategoria.',
  subcategoria_invalida: 'A subcategoria não pertence à categoria escolhida.',
  categoria_invalida: 'Categoria inválida.',
  marca_invalida: 'Marca inválida.',
  produtos_galeria_max: 'A galeria aceita no máximo 8 fotos.',
  'Failed to fetch': 'Sem conexão com o servidor. Verifique sua internet e tente de novo.',
  'Invalid login credentials': 'E-mail ou senha incorretos.',
};
export function mensagemErro(e, padrao = 'Não foi possível concluir agora. Tente de novo em instantes.') {
  const texto = String(e?.message || e || '');
  const chave = Object.keys(MENSAGENS).find((k) => texto.includes(k));
  if (chave) return MENSAGENS[chave];
  if (e?.code === '23505') return 'Já existe um registro com esse nome ou código.';
  if (e?.code === '23503') return 'Este registro está em uso e não pode ser excluído. Desative-o em vez disso.';
  if (e?.code === '23514') return 'Algum valor não é permitido. Confira preços e quantidades.';
  if (e?.code === '42501') return 'Você não tem permissão para esta ação.';
  return padrao;
}
