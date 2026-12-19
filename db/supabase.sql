-- Выполните в отдельном проекте Supabase перед переключением хранилища.
create table public.esa_data (
  key text primary key, rev integer not null, payload text not null
);
alter table public.esa_data enable row level security;
alter table public.esa_data force row level security;
revoke all on public.esa_data from anon, authenticated, public;
grant select,insert,update on public.esa_data to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('esa-media','esa-media',false,22000000,array['image/png','image/jpeg','image/webp','video/mp4','video/webm']);
