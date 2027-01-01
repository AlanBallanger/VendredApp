// Fonction Edge « notify-party » : prévient les abonnés qu'une soirée vient d'être créée.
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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const { party_id, from } = await req.json();
    const pair = await keys();
    if (!party_id) return reply({ key: pair.public_key });

    // seulement une soirée créée il y a moins de 5 minutes, et annoncée une seule fois
    const since = new Date(Date.now() - 5 * 60_000).toISOString();
    const { data: party } = await db.from('parties').select('id, day').eq('id', party_id).gte('created_at', since).maybeSingle();
    if (!party || (await db.from('push_sent').insert({ party_id })).error) return reply({ sent: 0 });

    const day = new Date(`${party.day}T12:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
    const message = JSON.stringify({ title: 'Nouvelle soirée !', body: `Rendez-vous ${day}. Tu viens ?`, url: `./#/s/${party.id}` });
    const { data: subscriptions } = await db.from('push_subscriptions').select();
    webpush.setVapidDetails('https://alanballanger.github.io/VendredApp/', pair.public_key, pair.private_key);
    let sent = 0;
    await Promise.all((subscriptions ?? []).filter((s) => s.endpoint !== from).map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, message, { TTL: 86400 });
        sent++;
      } catch (error) {
        const code = (error as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint); // abonnement expiré
      }
    }));
    return reply({ sent });
  } catch (error) {
    return reply({ error: String((error as Error).message ?? error) }, 500);
  }
});
