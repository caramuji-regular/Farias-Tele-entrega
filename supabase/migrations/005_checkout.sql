-- Checkout: cupom, forma de pagamento, entrega gratis, preco promocional e consulta de pedido.
-- Rode depois de 001 e 003. Pagamento online NAO existe: toda forma fica 'pendente' ate a loja confirmar.

drop function if exists criar_pedido(text, text, jsonb, jsonb, jsonb);

create or replace function validar_cupom(p_loja_slug text, p_codigo text, p_subtotal numeric)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_loja lojas; c cupons; d numeric;
begin
  select * into v_loja from lojas where slug = p_loja_slug and ativa;
  if not found then raise exception 'loja_invalida'; end if;
  select * into c from cupons where loja_id = v_loja.id and upper(codigo) = upper(trim(p_codigo)) and ativo;
  if not found then raise exception 'cupom_invalido'; end if;
  if c.valido_ate is not null and c.valido_ate < current_date then raise exception 'cupom_expirado'; end if;
  if c.limite_usos is not null and c.usos >= c.limite_usos then raise exception 'cupom_esgotado'; end if;
  if p_subtotal < c.pedido_minimo then raise exception 'cupom_pedido_minimo'; end if;
  d := case c.tipo when 'percentual' then round(p_subtotal * c.valor / 100, 2) else least(c.valor, p_subtotal) end;
  return jsonb_build_object('codigo', c.codigo, 'desconto', d);
end $$;

create or replace function criar_pedido(
  p_loja_slug text, p_chave text, p_cliente jsonb, p_entrega jsonb, p_itens jsonb,
  p_pagamento jsonb, p_cupom text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_loja lojas; v_cfg configuracoes_loja; r record; v_cli uuid; v_end uuid; v_ped uuid; v_num int;
  v_tipo tipo_entrega; v_forma forma_pagamento; v_bairro bairros_entrega; v_cup cupons;
  it jsonb; p produtos; v variacoes_produtos; vid uuid; vnome text;
  q numeric; preco numeric; disp numeric; sub numeric := 0; taxa numeric := 0; desc_ numeric := 0;
  gratis_acima numeric; troco numeric; v_total numeric;
begin
  select * into v_loja from lojas where slug = p_loja_slug and ativa;
  if not found then raise exception 'loja_invalida'; end if;
  if coalesce(trim(p_chave), '') = '' then raise exception 'chave_invalida'; end if;
  select id, numero, total into r from pedidos where loja_id = v_loja.id and chave_idempotencia = p_chave;
  if found then return jsonb_build_object('id', r.id, 'numero', r.numero, 'total', r.total, 'repetido', true); end if;

  if coalesce(trim(p_cliente->>'nome'), '') = '' or length(regexp_replace(coalesce(p_cliente->>'telefone', ''), '\D', '', 'g')) not between 10 and 13
    then raise exception 'cliente_invalido'; end if;
  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then raise exception 'carrinho_vazio'; end if;
  begin v_tipo := (p_entrega->>'tipo')::tipo_entrega; exception when others then raise exception 'entrega_invalida'; end;
  begin v_forma := (p_pagamento->>'forma')::forma_pagamento; exception when others then raise exception 'pagamento_invalido'; end;
  if not exists (select 1 from formas_pagamento_loja where loja_id = v_loja.id and forma = v_forma and ativo) then
    raise exception 'pagamento_indisponivel'; end if;

  if v_tipo = 'entrega' then
    select * into v_bairro from bairros_entrega where id = (p_entrega->>'bairro_id')::uuid and loja_id = v_loja.id and ativo;
    if not found then raise exception 'bairro_invalido'; end if;
    if coalesce(trim(p_entrega->>'rua'), '') = '' or coalesce(trim(p_entrega->>'numero'), '') = '' then raise exception 'endereco_invalido'; end if;
    taxa := v_bairro.taxa;
  end if;

  -- cliente por telefone (so digitos), sem sobrescrever o nome de um cliente existente com dado nao confiavel
  insert into clientes (loja_id, nome, telefone)
    values (v_loja.id, trim(p_cliente->>'nome'), regexp_replace(p_cliente->>'telefone', '\D', '', 'g'))
    on conflict (loja_id, telefone) do update set nome = clientes.nome returning id into v_cli;
  if v_tipo = 'entrega' then
    insert into enderecos (loja_id, cliente_id, rua, numero, bairro, complemento, referencia)
      values (v_loja.id, v_cli, trim(p_entrega->>'rua'), trim(p_entrega->>'numero'), v_bairro.nome,
              nullif(trim(p_entrega->>'complemento'), ''), nullif(trim(p_entrega->>'referencia'), ''))
      returning id into v_end;
  end if;
  update lojas set proximo_pedido = proximo_pedido + 1 where id = v_loja.id returning proximo_pedido - 1 into v_num;
  insert into pedidos (loja_id, numero, cliente_id, endereco_id, bairro_id, tipo_entrega, chave_idempotencia, forma_pagamento, observacoes, previsao_entrega)
    values (v_loja.id, v_num, v_cli, v_end, v_bairro.id, v_tipo, p_chave, v_forma,
            nullif(left(trim(coalesce(p_entrega->>'observacoes', '')), 500), ''), v_bairro.janela_entrega)
    returning id into v_ped;

  for it in select * from jsonb_array_elements(p_itens) loop
    q := (it->>'quantidade')::numeric; vid := null;
    select * into p from produtos where id = (it->>'produto_id')::uuid and loja_id = v_loja.id and ativo;
    if not found then raise exception 'produto_indisponivel'; end if;
    if p.tipo_venda = 'embalagem' then
      select * into v from variacoes_produtos where id = (it->>'variacao_id')::uuid and produto_id = p.id and ativo;
      if not found or q < 1 or q <> trunc(q) then raise exception 'item_invalido'; end if;
      vid := v.id; preco := coalesce(v.preco_promocional, v.preco); vnome := p.nome || ' ' || v.rotulo;
      select quantidade into disp from estoque where variacao_id = vid;
    else
      if q < p.qtd_minima_kg or mod(q - p.qtd_minima_kg, p.incremento_kg) <> 0 then raise exception 'quantidade_invalida'; end if;
      preco := coalesce(p.preco_promocional_kg, p.preco_por_kg); vnome := p.nome;
      select quantidade into disp from estoque where produto_id = p.id and variacao_id is null;
    end if;
    if coalesce(disp, 0) < q then raise exception 'estoque_insuficiente'; end if;
    insert into itens_pedido (loja_id, pedido_id, produto_id, variacao_id, nome, tipo_venda, preco_unitario, quantidade, total)
      values (v_loja.id, v_ped, p.id, vid, vnome, p.tipo_venda, preco, q, round(preco * q, 2));
    sub := sub + round(preco * q, 2);
  end loop;

  select * into v_cfg from configuracoes_loja where loja_id = v_loja.id;
  if found and sub < v_cfg.pedido_minimo then raise exception 'pedido_minimo_nao_atingido'; end if;

  if v_tipo = 'entrega' then
    gratis_acima := coalesce(v_bairro.entrega_gratis_acima, v_cfg.entrega_gratis_acima);
    if gratis_acima is not null and sub >= gratis_acima then taxa := 0; end if;
  end if;

  if coalesce(trim(p_cupom), '') <> '' then
    select * into v_cup from cupons where loja_id = v_loja.id and upper(codigo) = upper(trim(p_cupom)) and ativo for update;
    if not found then raise exception 'cupom_invalido'; end if;
    if v_cup.valido_ate is not null and v_cup.valido_ate < current_date then raise exception 'cupom_expirado'; end if;
    if v_cup.limite_usos is not null and v_cup.usos >= v_cup.limite_usos then raise exception 'cupom_esgotado'; end if;
    if sub < v_cup.pedido_minimo then raise exception 'cupom_pedido_minimo'; end if;
    desc_ := case v_cup.tipo when 'percentual' then round(sub * v_cup.valor / 100, 2) else least(v_cup.valor, sub) end;
    update cupons set usos = usos + 1 where id = v_cup.id;
  end if;

  v_total := sub - desc_ + taxa;
  if v_forma = 'dinheiro_entrega' and nullif(p_pagamento->>'troco_para', '') is not null then
    troco := (p_pagamento->>'troco_para')::numeric;
    if troco < v_total then raise exception 'troco_invalido'; end if;
  end if;

  update pedidos set subtotal = sub, taxa_entrega = taxa, desconto = desc_, total = v_total,
         cupom_id = v_cup.id, troco_para = troco where id = v_ped;
  insert into pagamentos (loja_id, pedido_id, valor, forma) values (v_loja.id, v_ped, v_total, v_forma);
  return jsonb_build_object('id', v_ped, 'numero', v_num, 'total', v_total, 'desconto', desc_, 'taxa_entrega', taxa, 'repetido', false);
end $$;

-- Acompanhamento pelo cliente: numero + telefone (anonimo nao le a tabela de pedidos).
create or replace function consultar_pedido(p_loja_slug text, p_numero int, p_telefone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_loja lojas; ped pedidos; cli clientes;
begin
  select * into v_loja from lojas where slug = p_loja_slug and ativa;
  if not found then raise exception 'loja_invalida'; end if;
  select * into ped from pedidos where loja_id = v_loja.id and numero = p_numero;
  if not found then raise exception 'pedido_nao_encontrado'; end if;
  select * into cli from clientes where id = ped.cliente_id;
  if cli.telefone <> regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g') then raise exception 'pedido_nao_encontrado'; end if;
  return jsonb_build_object(
    'numero', ped.numero, 'status', ped.status, 'tipo_entrega', ped.tipo_entrega, 'previsao_entrega', ped.previsao_entrega,
    'forma_pagamento', ped.forma_pagamento, 'subtotal', ped.subtotal, 'taxa_entrega', ped.taxa_entrega, 'desconto', ped.desconto, 'total', ped.total,
    'itens', (select coalesce(jsonb_agg(jsonb_build_object('nome', nome, 'quantidade', quantidade, 'total', total) order by nome), '[]'::jsonb)
              from itens_pedido where pedido_id = ped.id));
end $$;

revoke all on function validar_cupom, criar_pedido, consultar_pedido from public;
grant execute on function validar_cupom, criar_pedido, consultar_pedido to anon, authenticated;
