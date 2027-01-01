-- Notifications (nouvelles soirées et nouvelles photos). À exécuter dans l'éditeur SQL.
-- N'efface rien (contrairement à schema.sql) et peut être relancé sans risque.

create table if not exists public.push_subscriptions (
  endpoint text primary key check (endpoint ~ '^https://([a-z0-9-]+\.)*(googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)/'),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);

-- clés d'envoi (créées toutes seules par la fonction) et soirées déjà annoncées
create table if not exists public.push_config (id int primary key check (id = 1), public_key text not null, private_key text not null);
create table if not exists public.push_sent (party_id uuid primary key references public.parties (id) on delete cascade);

-- aucune politique : ces tables ne sont pas lisibles depuis l'app
alter table public.push_subscriptions enable row level security;
alter table public.push_config enable row level security;
alter table public.push_sent enable row level security;
revoke all on public.push_subscriptions, public.push_config, public.push_sent from anon, authenticated;
grant all on public.push_subscriptions, public.push_config, public.push_sent to service_role;

-- qui est abonné, et à quoi (ajoutés après coup : relancer le script suffit)
alter table public.push_subscriptions add column if not exists profile_id uuid references public.profiles (id) on delete set null;
alter table public.push_subscriptions add column if not exists parties boolean not null default true;
alter table public.push_subscriptions add column if not exists photos boolean not null default false;

-- dernière annonce de photos par personne et par soirée, pour ne pas sonner à chaque photo
create table if not exists public.push_photo_sent (
  party_id uuid not null references public.parties (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (party_id, profile_id)
);
alter table public.push_photo_sent enable row level security;
revoke all on public.push_photo_sent from anon, authenticated;
grant all on public.push_photo_sent to service_role;

drop function if exists public.push_subscribe(text, text, text);
create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_profile uuid default null, p_parties boolean default true, p_photos boolean default false) returns void
language sql security definer set search_path = '' as $$
  insert into public.push_subscriptions (endpoint, p256dh, auth, profile_id, parties, photos) values (p_endpoint, p_p256dh, p_auth, p_profile, p_parties, p_photos)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, profile_id = excluded.profile_id, parties = excluded.parties, photos = excluded.photos;
$$;

create or replace function public.push_unsubscribe(p_endpoint text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_subscriptions where endpoint = p_endpoint;
$$;

grant execute on function public.push_subscribe(text, text, text, uuid, boolean, boolean), public.push_unsubscribe(text) to anon, authenticated;
