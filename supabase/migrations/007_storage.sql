-- Imagens de produtos: bucket publico para leitura; so a equipe grava, dentro da pasta da propria loja (<loja_id>/arquivo).
insert into storage.buckets (id, name, public) values ('produtos', 'produtos', true) on conflict (id) do nothing;
create policy produtos_img_leitura on storage.objects for select using (bucket_id = 'produtos');
create policy produtos_img_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'produtos' and (storage.foldername(name))[1] = minha_loja()::text);
create policy produtos_img_update on storage.objects for update to authenticated
  using (bucket_id = 'produtos' and (storage.foldername(name))[1] = minha_loja()::text);
create policy produtos_img_delete on storage.objects for delete to authenticated
  using (bucket_id = 'produtos' and (storage.foldername(name))[1] = minha_loja()::text);
