-- Schema multiloja com RLS. Execute no SQL Editor do Supabase.
create extension if not exists pgcrypto;
create type tipo_venda as enum ('embalagem','fracionado');
create type tipo_entrega as enum ('entrega','retirada');
create type status_pedido as enum ('recebido','pagamento_pendente','pagamento_confirmado','em_preparacao','saiu_para_entrega','entregue','cancelado');
create type papel_usuario as enum ('admin','gerente');

create table lojas (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]+$'),
  nome text not null, ativa boolean not null default true,
  proximo_pedido integer not null default 1, criado_em timestamptz not null default now());
create table usuarios (
  id uuid primary key references auth.users on delete cascade,
  loja_id uuid not null references lojas on delete cascade,
  papel papel_usuario not null default 'gerente', nome text);
create function minha_loja() returns uuid language sql stable security definer set search_path = public
as $$ select loja_id from usuarios where id = auth.uid() $$;

create table configuracoes_loja (
  loja_id uuid primary key references lojas on delete cascade,
  logo_url text, telefone text, whatsapp text, endereco text, horario_funcionamento text,
  redes_sociais jsonb not null default '{}',
  pedido_minimo numeric(10,2) not null default 0 check (pedido_minimo >= 0));
create table banners (
  id uuid primary key default gen_random_uuid(), loja_id uuid not null references lojas on delete cascade,
  imagem_url text not null, link text, ordem int not null default 0, ativo boolean not null default true);
create table categorias (
  id uuid primary key default gen_random_uuid(), loja_id uuid not null references lojas on delete cascade,
  nome text not null, slug text not null, ativo boolean not null default true, unique (loja_id, slug));
create table marcas (
  id uuid primary key default gen_random_uuid(), loja_id uuid not null references lojas on delete cascade,
  nome text not null, slug text not null, ativo boolean not null default true, unique (loja_id, slug));
create table produtos (
  id uuid primary key default gen_random_uuid(), loja_id uuid not null references lojas on delete cascade,
  categoria_id uuid references categorias on delete set null, marca_id uuid references marcas on delete set null,
  nome text not null, descricao text, imagem_url text,
  animal text, idade text, porte text, necessidade text,
  tipo_venda tipo_venda not null,
  preco_por_kg numeric(10,2) check (preco_por_kg > 0),
  qtd_minima_kg numeric(8,3) check (qtd_minima_kg > 0),
  incremento_kg numeric(8,3) check (incremento_kg > 0),
  ativo boolean not null default true, criado_em timestamptz not null default now(),
  check ((tipo_venda = 'embalagem' and preco_por_kg is null and qtd_minima_kg is null and incremento_kg is null)
      or (tipo_venda = 'fracionado' and preco_por_kg is not null and qtd_minima_kg is not null and incremento_kg is not null)));
create table variacoes_produtos (
  id uuid primary key default gen_random_uuid(), loja_id uuid not null references lojas on delete cascade,
  produto_id uuid not null references produtos on delete cascade,
  rotulo text not null, peso_kg numeric(8,3) not null check (peso_kg > 0),
  preco numeric(10,2) not null check (preco > 0), sku text, ativo boolean not null default true);
-- embalagem: 1 linha por variacao; fracionado: 1 linha por produto (variacao_id nulo), em kg
create table estoque (
  id uuid primary key default gen_random_uuid(), loja_id uuid not null references lojas on delete cascade,
  produto_id uuid not null references produtos on delete cascade,
  variacao_id uuid references variacoes_produtos on delete cascade,
  quantidade numeric(12,3) not null default 0 check (quantidade >= 0),
  minimo numeric(12,3) not null default 0 check (minimo >= 0));
create unique index estoque_variacao_uq on estoque (variacao_id) where variacao_id is not null;
create unique index estoque_fracionado_uq on estoque (produto_id) where variacao_id is null;
create table clientes (
  id uuid primary key default gen_random_uuid(), loja_id uuid not null references lojas on delete cascade,
  nome text not null, telefone text not null, unique (loja_id, telefone));
create table enderecos (
  id uuid primary key default gen_random_uuid(), loja_id uuid not null references lojas on delete cascade,
  cliente_id uuid not null references clientes on delete cascade,
  rua text not null, numero text not null, bairro text not null, complemento text, referencia text);
create table bairros_entrega (
  id uuid primary key default gen_random_uuid(), loja_id uuid not null references lojas on delete cascade,
  nome text not null, taxa numeric(10,2) not null default 0 check (taxa >= 0),
  prazo_min int not null default 60 check (prazo_min > 0), ativo boolean not null default true, unique (loja_id, nome));
create table pedidos (
  id uuid primary key default gen_random_uuid(), loja_id uuid not null references lojas on delete cascade,
  numero int not null, cliente_id uuid not null references clientes, endereco_id uuid references enderecos,
  bairro_id uuid references bairros_entrega, tipo_entrega tipo_entrega not null,
  status status_pedido not null default 'recebido',
  subtotal numeric(10,2) not null default 0, taxa_entrega numeric(10,2) not null default 0, total numeric(10,2) not null default 0,
  chave_idempotencia text, criado_em timestamptz not null default now(),
  unique (loja_id, numero), unique (loja_id, chave_idempotencia));
create table itens_pedido (
  id uuid primary key default gen_random_uuid(), loja_id uuid not null references lojas on delete cascade,
  pedido_id uuid not null references pedidos on delete cascade,
  produto_id uuid not null references produtos, variacao_id uuid references variacoes_produtos,
  nome text not null, tipo_venda tipo_venda not null,
  preco_unitario numeric(10,2) not null, quantidade numeric(12,3) not null check (quantidade > 0), total numeric(10,2) not null);
create table movimentacoes_estoque (
  id uuid primary key default gen_random_uuid(), loja_id uuid not null references lojas on delete cascade,
  estoque_id uuid not null references estoque, pedido_id uuid references pedidos,
  tipo text not null check (tipo in ('saida','estorno','ajuste')),
  quantidade numeric(12,3) not null, motivo text, criado_em timestamptz not null default now());
-- Pagamento online NAO implementado: so registra o pedido como pendente.
create table pagamentos (
  id uuid primary key default gen_random_uuid(), loja_id uuid not null references lojas on delete cascade,
  pedido_id uuid not null references pedidos on delete cascade, valor numeric(10,2) not null,
  status text not null default 'pendente' check (status in ('pendente','pago','falhou')));

create index on produtos (loja_id, ativo);
create index on pedidos (loja_id, status, criado_em desc);
create index on itens_pedido (pedido_id);

-- RLS: equipe edita so a propria loja; anonimo le so catalogo ativo.
do $$ declare t text; begin
  foreach t in array array['lojas','usuarios','configuracoes_loja','banners','categorias','marcas','produtos','variacoes_produtos',
    'estoque','clientes','enderecos','bairros_entrega','pedidos','itens_pedido','movimentacoes_estoque','pagamentos'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
  foreach t in array array['configuracoes_loja','banners','categorias','marcas','produtos','variacoes_produtos','clientes','enderecos','bairros_entrega'] loop
    execute format('create policy equipe_%1$s on %1$I for all to authenticated using (loja_id = minha_loja()) with check (loja_id = minha_loja())', t);
  end loop;
  -- somente leitura para a equipe: escritas passam pelas RPCs abaixo
  foreach t in array array['usuarios','estoque','pedidos','itens_pedido','movimentacoes_estoque','pagamentos'] loop
    execute format('create policy equipe_le_%1$s on %1$I for select to authenticated using (loja_id = minha_loja())', t);
  end loop;
  foreach t in array array['banners','categorias','marcas','produtos','variacoes_produtos','bairros_entrega'] loop
    execute format('create policy publico_%1$s on %1$I for select to anon, authenticated using (ativo)', t);
  end loop;
end $$;
create policy publico_config on configuracoes_loja for select to anon, authenticated using (true);
create policy publico_lojas on lojas for select to anon, authenticated using (ativa);

-- Disponibilidade publica sem expor quantidades
create view v_disponibilidade as
  select loja_id, produto_id, variacao_id, quantidade > 0 as disponivel from estoque;
grant select on v_disponibilidade to anon, authenticated;

create function criar_pedido(p_loja_slug text, p_chave text, p_cliente jsonb, p_entrega jsonb, p_itens jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_loja lojas; v_cfg configuracoes_loja; r record; v_cli uuid; v_end uuid; v_ped uuid; v_num int;
  v_tipo tipo_entrega := (p_entrega->>'tipo')::tipo_entrega; v_bairro bairros_entrega;
  it jsonb; p produtos; v variacoes_produtos; vid uuid; vnome text;
  q numeric; preco numeric; disp numeric; sub numeric := 0; taxa numeric := 0;
begin
  select * into v_loja from lojas where slug = p_loja_slug and ativa;
  if not found then raise exception 'loja_invalida'; end if;
  select id, numero, total into r from pedidos where loja_id = v_loja.id and chave_idempotencia = p_chave;
  if found then return jsonb_build_object('id', r.id, 'numero', r.numero, 'total', r.total, 'repetido', true); end if;
  if coalesce(trim(p_cliente->>'nome'), '') = '' or coalesce(trim(p_cliente->>'telefone'), '') = '' then raise exception 'cliente_invalido'; end if;
  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then raise exception 'carrinho_vazio'; end if;
  if v_tipo = 'entrega' then
    select * into v_bairro from bairros_entrega where id = (p_entrega->>'bairro_id')::uuid and loja_id = v_loja.id and ativo;
    if not found then raise exception 'bairro_invalido'; end if;
    taxa := v_bairro.taxa;
  end if;

  insert into clientes (loja_id, nome, telefone) values (v_loja.id, trim(p_cliente->>'nome'), trim(p_cliente->>'telefone'))
    on conflict (loja_id, telefone) do update set nome = excluded.nome returning id into v_cli;
  if v_tipo = 'entrega' then
    insert into enderecos (loja_id, cliente_id, rua, numero, bairro, complemento, referencia)
      values (v_loja.id, v_cli, p_entrega->>'rua', p_entrega->>'numero', v_bairro.nome, p_entrega->>'complemento', p_entrega->>'referencia')
      returning id into v_end;
  end if;
  update lojas set proximo_pedido = proximo_pedido + 1 where id = v_loja.id returning proximo_pedido - 1 into v_num;
  insert into pedidos (loja_id, numero, cliente_id, endereco_id, bairro_id, tipo_entrega, chave_idempotencia)
    values (v_loja.id, v_num, v_cli, v_end, v_bairro.id, v_tipo, p_chave) returning id into v_ped;

  for it in select * from jsonb_array_elements(p_itens) loop
    q := (it->>'quantidade')::numeric; vid := null;
    select * into p from produtos where id = (it->>'produto_id')::uuid and loja_id = v_loja.id and ativo;
    if not found then raise exception 'produto_indisponivel'; end if;
    if p.tipo_venda = 'embalagem' then
      select * into v from variacoes_produtos where id = (it->>'variacao_id')::uuid and produto_id = p.id and ativo;
      if not found or q < 1 or q <> trunc(q) then raise exception 'item_invalido'; end if;
      vid := v.id; preco := v.preco; vnome := p.nome || ' ' || v.rotulo;
      select quantidade into disp from estoque where variacao_id = vid;
    else
      if q < p.qtd_minima_kg or mod(q - p.qtd_minima_kg, p.incremento_kg) <> 0 then raise exception 'quantidade_invalida'; end if;
      preco := p.preco_por_kg; vnome := p.nome;
      select quantidade into disp from estoque where produto_id = p.id and variacao_id is null;
    end if;
    if coalesce(disp, 0) < q then raise exception 'estoque_insuficiente'; end if;
    insert into itens_pedido (loja_id, pedido_id, produto_id, variacao_id, nome, tipo_venda, preco_unitario, quantidade, total)
      values (v_loja.id, v_ped, p.id, vid, vnome, p.tipo_venda, preco, q, round(preco * q, 2));
    sub := sub + round(preco * q, 2);
  end loop;

  select * into v_cfg from configuracoes_loja where loja_id = v_loja.id;
  if found and sub < v_cfg.pedido_minimo then raise exception 'pedido_minimo_nao_atingido'; end if;
  update pedidos set subtotal = sub, taxa_entrega = taxa, total = sub + taxa where id = v_ped;
  insert into pagamentos (loja_id, pedido_id, valor) values (v_loja.id, v_ped, sub + taxa);
  return jsonb_build_object('id', v_ped, 'numero', v_num, 'total', sub + taxa, 'repetido', false);
end $$;

-- Baixa de estoque ao sair de 'recebido' para frente; estorno ao cancelar pedido ja baixado.
create function atualizar_status_pedido(p_pedido uuid, p_status status_pedido)
returns void language plpgsql security definer set search_path = public as $$
declare
  ped pedidos; it itens_pedido; est estoque;
  ordem text[] := array['recebido','pagamento_pendente','pagamento_confirmado','em_preparacao','saiu_para_entrega','entregue'];
begin
  select * into ped from pedidos where id = p_pedido and loja_id = minha_loja() for update;
  if not found then raise exception 'pedido_nao_encontrado'; end if;
  if ped.status in ('entregue','cancelado') then raise exception 'pedido_encerrado'; end if;
  if p_status <> 'cancelado' and array_position(ordem, p_status::text) <= array_position(ordem, ped.status::text) then
    raise exception 'transicao_invalida'; end if;
  if (ped.status = 'recebido' and p_status <> 'cancelado') or (ped.status <> 'recebido' and p_status = 'cancelado') then
    for it in select * from itens_pedido where pedido_id = ped.id loop
      select * into est from estoque where case when it.variacao_id is not null then variacao_id = it.variacao_id
        else produto_id = it.produto_id and variacao_id is null end for update;
      if not found then raise exception 'estoque_nao_cadastrado'; end if;
      if p_status = 'cancelado' then
        update estoque set quantidade = quantidade + it.quantidade where id = est.id;
        insert into movimentacoes_estoque (loja_id, estoque_id, pedido_id, tipo, quantidade, motivo)
          values (ped.loja_id, est.id, ped.id, 'estorno', it.quantidade, 'pedido cancelado');
      else
        if est.quantidade < it.quantidade then raise exception 'estoque_insuficiente'; end if;
        update estoque set quantidade = quantidade - it.quantidade where id = est.id;
        insert into movimentacoes_estoque (loja_id, estoque_id, pedido_id, tipo, quantidade, motivo)
          values (ped.loja_id, est.id, ped.id, 'saida', -it.quantidade, 'pedido confirmado');
      end if;
    end loop;
  end if;
  update pedidos set status = p_status where id = ped.id;
end $$;

create function ajustar_estoque(p_estoque uuid, p_delta numeric, p_motivo text)
returns void language plpgsql security definer set search_path = public as $$
declare est estoque;
begin
  select * into est from estoque where id = p_estoque and loja_id = minha_loja() for update;
  if not found then raise exception 'estoque_nao_encontrado'; end if;
  update estoque set quantidade = quantidade + p_delta where id = est.id; -- check (>= 0) protege o saldo
  insert into movimentacoes_estoque (loja_id, estoque_id, tipo, quantidade, motivo) values (est.loja_id, est.id, 'ajuste', p_delta, p_motivo);
end $$;

revoke all on function criar_pedido, atualizar_status_pedido, ajustar_estoque from public;
grant execute on function criar_pedido to anon, authenticated;
grant execute on function atualizar_status_pedido, ajustar_estoque to authenticated;
