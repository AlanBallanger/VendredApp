import { createClient } from '@supabase/supabase-js';

const client = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export type Profile = { id: string; name: string; icon: string; color: string };
export type Place = { id: string; name: string; address: string; notes: string; owner_id: string | null };
export type Party = {
  id: string; day: string | null; starts_at: string | null; place_id: string | null; place_text: string;
  host_id: string | null; note: string; cancelled: boolean; title: string;
};
export type Status = 'yes' | 'maybe' | 'no';
export type Rsvp = { party_id: string; profile_id: string; status: Status; plus: number };
export type Category = 'apero' | 'boissons' | 'plats' | 'desserts' | 'autre';
export type Unit = 'personnes' | 'grammes' | 'bouteilles' | 'pieces';
export type Item = {
  id: string; party_id: string; category: Category; name: string; qty: string | null; unit: Unit | null;
  price_min: number | null; price_max: number | null; profile_id: string | null; note: string;
};
export type DateOption = { party_id: string; day: string };
export type DateVote = DateOption & { profile_id: string; yes?: boolean };
export type Data = { profiles: Profile[]; places: Place[]; parties: Party[]; rsvps: Rsvp[]; items: Item[]; dates?: DateOption[]; dateVotes?: DateVote[] };

export type Debate = { id: string; question: string; side_a: string; side_b: string; color_a: string; color_b: string; profile_id: string | null; closed: boolean };
export type Vote = { debate_id: string; profile_id: string; side: 0 | 1; argument: string };
export type Debates = { debates: Debate[]; votes: Vote[] };

export type Photo = { id: string; party_id: string; profile_id: string | null; path: string };

function unwrap<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return data;
}

export async function load(today: string, openId: string | undefined): Promise<Data> {
  const [profiles, places, parties] = await Promise.all([
    client.from('profiles').select().order('name').then(unwrap),
    client.from('places').select().order('name').then(unwrap),
    client.from('parties').select().order('day').order('created_at').then(unwrap),
  ]) as [Profile[], Place[], Party[]];
  const ids = parties.filter((p) => !p.day || p.day >= today || p.id === openId).map((p) => p.id);
  const [rsvps, items] = await Promise.all([
    client.from('rsvps').select().in('party_id', ids).then(unwrap),
    client.from('items').select().in('party_id', ids).order('created_at').then(unwrap),
  ]) as [Rsvp[], Item[]];
  // dates proposées : chargées à part, l'app marche aussi tant que dates.sql n'est pas lancé
  const optional = async <T>(table: string) => {
    const { data, error } = await client.from(table).select().in('party_id', ids).order('day');
    return (error ? [] : data) as T[];
  };
  const [dates, dateVotes] = await Promise.all([optional<DateOption>('party_dates'), optional<DateVote>('date_votes')]);
  return { profiles, places, parties, rsvps, items, dates, dateVotes };
}

type Table = 'profiles' | 'places' | 'parties' | 'items' | 'debates';

export async function insert(table: Table, row: object): Promise<string> {
  return (unwrap(await client.from(table).insert(row).select('id').single()) as { id: string }).id;
}

export async function update(table: Table, id: string, row: object): Promise<void> {
  unwrap(await client.from(table).update(row).eq('id', id));
}

export async function remove(table: Table, id: string): Promise<void> {
  unwrap(await client.from(table).delete().eq('id', id));
}

export async function answer(row: Rsvp): Promise<void> {
  unwrap(await client.from('rsvps').upsert(row));
}

export async function proposeDates(party: string, add: string[], drop: string[]): Promise<void> {
  if (add.length) unwrap(await client.from('party_dates').upsert(add.map((day) => ({ party_id: party, day }))));
  if (drop.length) unwrap(await client.from('party_dates').delete().eq('party_id', party).in('day', drop));
}

/** `yes` à null : la réponse est retirée. */
export async function voteDate(row: DateVote, yes: boolean | null): Promise<void> {
  const votes = client.from('date_votes');
  unwrap(yes === null ? await votes.delete().match(row) : await votes.upsert({ ...row, yes }));
}

export async function debates(): Promise<Debates> {
  const [list, votes] = await Promise.all([
    client.from('debates').select().order('created_at', { ascending: false }).then(unwrap),
    client.from('debate_votes').select().then(unwrap),
  ]) as [Debate[], Vote[]];
  return { debates: list, votes };
}

export async function vote(row: Vote): Promise<void> {
  unwrap(await client.from('debate_votes').upsert(row));
}

export async function unvote(debate: string, profile: string): Promise<void> {
  unwrap(await client.from('debate_votes').delete().eq('debate_id', debate).eq('profile_id', profile));
}

const mini = (path: string) => path.replace('.jpg', '-mini.jpg');

export const photoUrl = (path: string, small = false) => client.storage.from('photos').getPublicUrl(small ? mini(path) : path).data.publicUrl;

export async function photos(party: string): Promise<Photo[]> {
  return unwrap(await client.from('photos').select().eq('party_id', party).order('created_at', { ascending: false })) as Photo[];
}

export async function addPhoto(party: string, profile: string, full: Blob, small: Blob): Promise<void> {
  const path = `${party}/${crypto.randomUUID()}.jpg`;
  const files = client.storage.from('photos');
  const options = { contentType: 'image/jpeg', cacheControl: '31536000' };
  unwrap(await files.upload(path, full, options));
  unwrap(await files.upload(mini(path), small, options));
  unwrap(await client.from('photos').insert({ party_id: party, profile_id: profile, path }));
}

export async function removePhotos(list: Photo[]): Promise<void> {
  if (!list.length) return;
  unwrap(await client.storage.from('photos').remove(list.flatMap((p) => [p.path, mini(p.path)])));
  unwrap(await client.from('photos').delete().in('id', list.map((p) => p.id)));
}

export async function rpc(name: string, args: object): Promise<void> {
  unwrap(await client.rpc(name, args));
}

export async function invoke<T>(name: string, body: object): Promise<T> {
  return unwrap(await client.functions.invoke<T>(name, { body })) as T;
}

export function watch(onChange: () => void): void {
  client.channel('tout').on('postgres_changes', { event: '*', schema: 'public' }, onChange).subscribe();
}

export async function stats(profile: string): Promise<{ parties: number; dishes: number; yes: string[]; cats: Partial<Record<Category, number>> }> {
  const [rsvps, items] = await Promise.all([
    client.from('rsvps').select('party_id').eq('profile_id', profile).eq('status', 'yes'),
    client.from('items').select('category').eq('profile_id', profile),
  ]);
  const yes = (unwrap(rsvps) as { party_id: string }[]).map((r) => r.party_id);
  const rows = unwrap(items) as { category: Category }[];
  const cats: Partial<Record<Category, number>> = {};
  for (const { category } of rows) cats[category] = (cats[category] ?? 0) + 1;
  return { parties: yes.length, dishes: rows.length, yes, cats };
}
