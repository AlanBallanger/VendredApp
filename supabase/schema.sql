drop function if exists public.create_group(text);
drop function if exists public.join_group(text);
drop table if exists public.members cascade;
drop table if exists public.groups cascade;
drop function if exists public.is_member(uuid);
drop function if exists public.shares_group(uuid);
drop table if exists public.items, public.rsvps, public.parties, public.places, public.profiles cascade;

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 24),
  icon text not null,
  color text not null,
  created_at timestamptz not null default now()
);

create table public.places (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  address text not null default '' check (char_length(address) <= 200),
  notes text not null default '' check (char_length(notes) <= 300),
  owner_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.parties (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  starts_at time,
  place_id uuid references public.places (id) on delete set null,
  place_text text not null default '' check (char_length(place_text) <= 80),
  host_id uuid references public.profiles (id) on delete set null,
  note text not null default '' check (char_length(note) <= 300),
  title text not null default '' check (char_length(title) <= 60),
  cancelled boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.rsvps (
  party_id uuid not null references public.parties (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  status text not null check (status in ('yes', 'maybe', 'no')),
  plus int not null default 0 check (plus between 0 and 20),
  primary key (party_id, profile_id)
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.parties (id) on delete cascade,
  category text not null check (category in ('apero', 'boissons', 'plats', 'desserts', 'autre')),
  name text not null check (char_length(name) between 1 and 60),
  qty text check (char_length(qty) <= 40),
  unit text check (unit in ('personnes', 'grammes', 'bouteilles', 'pieces')),
  price_min numeric check (price_min >= 0),
  price_max numeric check (price_max >= 0),
  note text not null default '' check (char_length(note) <= 300),
  profile_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index on public.items (party_id);
create index on public.parties (day);

do $$
declare
  t text;
begin
  foreach t in array array['profiles', 'places', 'parties', 'rsvps', 'items'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "ouvert a tous" on public.%I for all to anon, authenticated using (true) with check (true)', t);
    execute format('grant select, insert, update, delete on public.%I to anon, authenticated', t);
    execute format('alter publication supabase_realtime add table public.%I', t);
  end loop;
end $$;
