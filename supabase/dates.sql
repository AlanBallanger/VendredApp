-- Soirées « jour à décider » et vote sur les dates. À lancer une fois dans Supabase (SQL Editor).
-- N'efface rien et peut être relancé sans risque.

alter table public.parties alter column day drop not null;

-- les dates proposées pour une soirée
create table if not exists public.party_dates (
  party_id uuid not null references public.parties (id) on delete cascade,
  day date not null,
  primary key (party_id, day)
);

-- qui peut venir à quelle date
create table if not exists public.date_votes (
  party_id uuid not null,
  day date not null,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  primary key (party_id, day, profile_id),
  foreign key (party_id, day) references public.party_dates (party_id, day) on delete cascade
);

-- « je peux » ou « je peux pas »
alter table public.date_votes add column if not exists yes boolean not null default true;

do $$
declare
  t text;
begin
  foreach t in array array['party_dates', 'date_votes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "ouvert a tous" on public.%I', t);
    execute format('create policy "ouvert a tous" on public.%I for all to anon, authenticated using (true) with check (true)', t);
    execute format('grant select, insert, update, delete on public.%I to anon, authenticated', t);
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
