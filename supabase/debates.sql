-- Débats : à lancer une fois dans Supabase (SQL Editor).
-- N'efface rien et peut être relancé sans risque.

create table if not exists public.debates (
  id uuid primary key default gen_random_uuid(),
  question text not null check (char_length(question) between 1 and 120),
  side_a text not null default 'Pour' check (char_length(side_a) between 1 and 24),
  side_b text not null default 'Contre' check (char_length(side_b) between 1 and 24),
  profile_id uuid references public.profiles (id) on delete set null,
  closed boolean not null default false,
  created_at timestamptz not null default now()
);

-- couleur de chaque réponse, au choix (relancer le script suffit pour les ajouter)
alter table public.debates add column if not exists color_a text not null default '#3fd69b';
alter table public.debates add column if not exists color_b text not null default '#5fd4f0';
alter table public.debates drop constraint if exists debates_color_a_check, drop constraint if exists debates_color_b_check;
alter table public.debates alter column color_a set default '#3fd69b', alter column color_b set default '#5fd4f0';
-- au cas où une version précédente avait enregistré des noms de couleurs
update public.debates set color_a = case when color_a = 'sky' then '#5fd4f0' else '#3fd69b' end where color_a !~ '^#[0-9a-fA-F]{6}$';
update public.debates set color_b = case when color_b = 'mint' then '#3fd69b' else '#5fd4f0' end where color_b !~ '^#[0-9a-fA-F]{6}$';
alter table public.debates add constraint debates_color_a_check check (color_a ~ '^#[0-9a-fA-F]{6}$'), add constraint debates_color_b_check check (color_b ~ '^#[0-9a-fA-F]{6}$');

-- une voix par personne et par débat, avec son argument
create table if not exists public.debate_votes (
  debate_id uuid not null references public.debates (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  side smallint not null check (side in (0, 1)),
  argument text not null default '' check (char_length(argument) <= 200),
  primary key (debate_id, profile_id)
);

do $$
declare
  t text;
begin
  foreach t in array array['debates', 'debate_votes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "ouvert a tous" on public.%I', t);
    execute format('create policy "ouvert a tous" on public.%I for all to anon, authenticated using (true) with check (true)', t);
    execute format('grant select, insert, update, delete on public.%I to anon, authenticated', t);
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
