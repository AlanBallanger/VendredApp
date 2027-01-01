// Fonction Edge « notify-party » : prévient les abonnés d'une nouvelle soirée ou de nouvelles photos.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });

/** La paire de clés d'envoi, créée au premier appel. */
async function keys(): Promise<{ public_key: string; private_key: string }> {
  const read = () => db.from('push_config').select().eq('id', 1).maybeSingle();
  let { data, error } = await read();
  if (error) throw error;
  if (!data) {
    const made = webpush.generateVAPIDKeys();
    await db.from('push_config').insert({ id: 1, public_key: made.publicKey, private_key: made.privateKey });
    ({ data, error } = await read());
    if (error || !data) throw error ?? new Error('clés introuvables');
  }
  return data;
}

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

type Subscription = { endpoint: string; p256dh: string; auth: string; profile_id: string | null; parties: boolean; photos: boolean };
const subscribers = async () => ((await db.from('push_subscriptions').select()).data ?? []) as Subscription[];

async function send(list: Subscription[], pair: { public_key: string; private_key: string }, message: object) {
  webpush.setVapidDetails('https://alanballanger.github.io/VendredApp/', pair.public_key, pair.private_key);
  let sent = 0;
  await Promise.all(list.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(message), { TTL: 86400 });
      sent++;
    } catch (error) {
      const code = (error as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint); // abonnement expiré
    }
  }));
  return reply({ sent });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const { party_id, from, photos_by } = await req.json();
    const pair = await keys();
    if (!party_id) return reply({ key: pair.public_key });
    const { data: party } = await db.from('parties').select('id, day, created_at').eq('id', party_id).maybeSingle();
    if (!party) return reply({ sent: 0 });

    if (photos_by) {
      // seulement si cette personne vient vraiment d'ajouter une photo, et au plus une annonce toutes les 10 minutes
      const { data: fresh } = await db.from('photos').select('id').eq('party_id', party_id).eq('profile_id', photos_by).gte('created_at', ago(5)).limit(1);
      if (!fresh?.length) return reply({ sent: 0 });
      await db.from('push_photo_sent').delete().eq('party_id', party_id).eq('profile_id', photos_by).lt('sent_at', ago(10));
      if ((await db.from('push_photo_sent').insert({ party_id, profile_id: photos_by })).error) return reply({ sent: 0 });

      const { data: author } = await db.from('profiles').select('name').eq('id', photos_by).maybeSingle();
      const { data: coming } = await db.from('rsvps').select('profile_id').eq('party_id', party_id).eq('status', 'yes');
      const guests = new Set((coming ?? []).map((r) => r.profile_id));
      const list = (await subscribers()).filter((s) => s.photos && s.profile_id && s.profile_id !== photos_by && guests.has(s.profile_id) && s.endpoint !== from);
      return send(list, pair, { title: 'Nouvelles photos !', body: `${author?.name ?? 'Quelqu’un'} a ajouté des photos à ${party.day ? `la soirée du ${dayName(party.day)}` : 'une soirée'}.`, url: `./#/s/${party.id}/photos` });
    }

    // seulement une soirée créée il y a moins de 5 minutes, et annoncée une seule fois
    if (Date.parse(party.created_at) < Date.parse(ago(5)) || (await db.from('push_sent').insert({ party_id })).error) return reply({ sent: 0 });
    const list = (await subscribers()).filter((s) => s.parties && s.endpoint !== from);
    return send(list, pair, { title: 'Nouvelle soirée !', body: party.day ? `Rendez-vous ${dayName(party.day)}. Tu viens ?` : 'Le jour reste à décider : donne tes disponibilités.', url: `./#/s/${party.id}` });
  } catch (error) {
    return reply({ error: String((error as Error).message ?? error) }, 500);
  }
});
