-- 011: catálogo completo e configurações comerciais. Rode depois de 010. Somente acréscimos (não apaga dados).
-- Subcategorias, imagem de categoria, logotipo de marca, galeria de fotos, unidade de venda,
-- produtos sem peso (acessórios), dados comerciais/políticas e limites do Storage.

-- Categorias com subcategorias (2 níveis) e imagem
alter table categorias
  add column if not exists parent_id uuid references categorias on delete restrict,
  add column if not exists imagem_url text,
  add column if not exists descricao text,
  add column if not exists ordem int not null default 0;
alter table categorias drop constraint if exists categorias_parent_nao_propria;
alter table categorias add constraint categorias_parent_nao_propria check (parent_id is null or parent_id <> id);
create index if not exists categorias_parent_idx on categorias (parent_id);

create or replace function validar_categoria() returns trigger language plpgsql set search_path = public as $$
declare pai categorias;
begin
  if new.parent_id is null then return new; end if;
  select * into pai from categorias where id = new.parent_id;
  if not found or pai.loja_id <> new.loja_id then raise exception 'categoria_pai_invalida'; end if;
  if pai.parent_id is not null then raise exception 'subcategoria_de_subcategoria'; end if;
  if exists (select 1 from categorias where parent_id = new.id) then raise exception 'categoria_com_subcategorias'; end if;
  return new;
end $$;
drop trigger if exists trg_validar_categoria on categorias;
create trigger trg_validar_categoria before insert or update of parent_id, loja_id on categorias
  for each row execute function validar_categoria();

-- Marcas com logotipo
alter table marcas add column if not exists logo_url text;

-- Produtos: subcategoria, galeria e unidade de venda
alter table produtos
  add column if not exists subcategoria_id uuid references categorias on delete set null,
  add column if not exists galeria text[] not null default '{}',
  add column if not exists unidade_venda text not null default 'embalagem';
update produtos set unidade_venda = 'kg' where tipo_venda = 'fracionado' and unidade_venda <> 'kg';
alter table produtos drop constraint if exists produtos_unidade_venda_check;
alter table produtos add constraint produtos_unidade_venda_check check (
  unidade_venda in ('unidade', 'embalagem', 'kg') and ((tipo_venda = 'fracionado') = (unidade_venda = 'kg')));
alter table produtos drop constraint if exists produtos_galeria_max;
alter table produtos add constraint produtos_galeria_max check (cardinality(galeria) <= 8);
create index if not exists produtos_categoria_idx on produtos (categoria_id);
create index if not exists produtos_subcategoria_idx on produtos (subcategoria_id);
create index if not exists produtos_marca_idx on produtos (marca_id);

create or replace function validar_produto_categoria() returns trigger language plpgsql set search_path = public as $$
declare c categorias;
begin
  if new.categoria_id is not null then
    select * into c from categorias where id = new.categoria_id;
    if not found or c.loja_id <> new.loja_id then raise exception 'categoria_invalida'; end if;
  end if;
  if new.marca_id is not null and not exists (select 1 from marcas where id = new.marca_id and loja_id = new.loja_id) then
    raise exception 'marca_invalida'; end if;
  if new.subcategoria_id is not null then
    select * into c from categorias where id = new.subcategoria_id;
    if not found or c.loja_id <> new.loja_id or c.parent_id is distinct from new.categoria_id then
      raise exception 'subcategoria_invalida'; end if;
  end if;
  return new;
end $$;
drop trigger if exists trg_validar_produto_categoria on produtos;
create trigger trg_validar_produto_categoria before insert or update of categoria_id, subcategoria_id, marca_id, loja_id on produtos
  for each row execute function validar_produto_categoria();

-- Variações sem peso (ex.: acessórios vendidos por unidade)
alter table variacoes_produtos alter column peso_kg drop not null;

-- Configurações comerciais, institucionais e do banner principal
alter table configuracoes_loja
  add column if not exists email text,
  add column if not exists razao_social text,
  add column if not exists cnpj text,
  add column if not exists sobre text,
  add column if not exists politica_privacidade text,
  add column if not exists termos_uso text,
  add column if not exists aviso_topo text,
  add column if not exists hero_titulo text,
  add column if not exists hero_subtitulo text,
  add column if not exists hero_imagem_url text;

-- Storage: limita tamanho/tipo e deixa de permitir que qualquer visitante LISTE os arquivos.
-- O bucket continua público, então as URLs das fotos seguem abrindo na loja.
update storage.buckets set file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
  where id = 'produtos';
drop policy if exists produtos_img_leitura on storage.objects;
drop policy if exists produtos_img_leitura_equipe on storage.objects;
create policy produtos_img_leitura_equipe on storage.objects for select to authenticated
  using (bucket_id = 'produtos' and (storage.foldername(name))[1] = minha_loja()::text);
