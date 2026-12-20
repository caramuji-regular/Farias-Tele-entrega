-- Extensoes para a Farias: pagamentos, cupons, entregador, promocoes, politicas. Rode depois de 001.
-- Pagamento online (Mercado Pago) so cria os campos; a integracao ainda NAO existe.
create type forma_pagamento as enum ('pix','dinheiro_entrega','credito_entrega','debito_entrega','online');
create type tipo_cupom as enum ('percentual','valor');

alter table configuracoes_loja
  add column politica_entrega text, add column politica_troca text,
  add column entrega_gratis_acima numeric(10,2) check (entrega_gratis_acima >= 0);
alter table bairros_entrega
  add column janela_entrega text, add column entrega_gratis_acima numeric(10,2) check (entrega_gratis_acima >= 0);
alter table produtos
  add column destaque boolean not null default false,
  add column preco_promocional_kg numeric(10,2) check (preco_promocional_kg > 0);
alter table variacoes_produtos
  add column preco_promocional numeric(10,2) check (preco_promocional > 0 and preco_promocional < preco);

create table formas_pagamento_loja (
  id uuid primary key default gen_random_uuid(), loja_id uuid not null references lojas on delete cascade,
  forma forma_pagamento not null, ativo boolean not null default true, unique (loja_id, forma));
create table entregadores (
  id uuid primary key default gen_random_uuid(), loja_id uuid not null references lojas on delete cascade,
  nome text not null, telefone text, ativo boolean not null default true);
create table cupons (
  id uuid primary key default gen_random_uuid(), loja_id uuid not null references lojas on delete cascade,
  codigo text not null, tipo tipo_cupom not null, valor numeric(10,2) not null check (valor > 0),
  pedido_minimo numeric(10,2) not null default 0, valido_ate date, limite_usos int check (limite_usos > 0),
  usos int not null default 0, ativo boolean not null default true, unique (loja_id, codigo),
  check (tipo <> 'percentual' or valor <= 100));

alter table pedidos
  add column forma_pagamento forma_pagamento, add column troco_para numeric(10,2),
  add column observacoes text, add column previsao_entrega text,
  add column entregador_id uuid references entregadores, add column cupom_id uuid references cupons,
  add column desconto numeric(10,2) not null default 0 check (desconto >= 0);
alter table pagamentos
  add column forma forma_pagamento, add column mp_payment_id text, add column pago_em timestamptz;

alter table formas_pagamento_loja enable row level security;
alter table entregadores enable row level security;
alter table cupons enable row level security;
create policy equipe_formas on formas_pagamento_loja for all to authenticated using (loja_id = minha_loja()) with check (loja_id = minha_loja());
create policy equipe_entregadores on entregadores for all to authenticated using (loja_id = minha_loja()) with check (loja_id = minha_loja());
create policy equipe_cupons on cupons for all to authenticated using (loja_id = minha_loja()) with check (loja_id = minha_loja());
create policy publico_formas on formas_pagamento_loja for select to anon, authenticated using (ativo);
-- cupons NAO sao publicos: serao validados por RPC no checkout (proxima etapa), sem listar codigos.
create index on cupons (loja_id, codigo);
create index on pedidos (loja_id, cliente_id);
