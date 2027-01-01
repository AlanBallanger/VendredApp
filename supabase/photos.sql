-- Photos des soirées : à lancer une fois dans Supabase (SQL Editor).
-- N'efface rien et peut être relancé sans risque.

-- le dossier de stockage : JPEG seulement, 1 Mo maximum (l'app réduit les photos avant l'envoi)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 1048576, array['image/jpeg'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "photos lire" on storage.objects;
drop policy if exists "photos ajouter" on storage.objects;
drop policy if exists "photos supprimer" on storage.objects;
create policy "photos lire" on storage.objects for select to anon, authenticated using (bucket_id = 'photos');
create policy "photos ajouter" on storage.objects for insert to anon, authenticated with check (bucket_id = 'photos');
create policy "photos supprimer" on storage.objects for delete to anon, authenticated using (bucket_id = 'photos');

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.parties (id) on delete cascade,
  profile_id uuid references public.profiles (id) on delete set null,
  path text not null check (path ~ '^[0-9a-f-]+/[0-9a-f-]+\.jpg$'),
  created_at timestamptz not null default now()
);
create index if not exists photos_party on public.photos (party_id);

alter table public.photos enable row level security;
drop policy if exists "ouvert a tous" on public.photos;
create policy "ouvert a tous" on public.photos for all to anon, authenticated using (true) with check (true);
grant select, insert, delete on public.photos to anon, authenticated;

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'photos') then
    alter publication supabase_realtime add table public.photos;
  end if;
end $$;
