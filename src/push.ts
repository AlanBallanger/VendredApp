// Notifications : nouvelles soirées et nouvelles photos (voir supabase/notifications.sql et la fonction notify-party).
import { invoke, rpc } from './db';

export type Kind = 'parties' | 'photos';
// 'vendredapp.push' est l'ancien nom du réglage des soirées : on le garde
const FLAG: Record<Kind, string> = { parties: 'vendredapp.push', photos: 'vendredapp.push.photos' };
const DONE: Record<Kind, string> = { parties: 'Tu seras prévenu des nouvelles soirées', photos: 'Tu seras prévenu des nouvelles photos' };

const wanted = (kind: Kind) => localStorage.getItem(FLAG[kind]) === '1';
export const pushOn = (kind: Kind) => wanted(kind) && 'Notification' in window && Notification.permission === 'granted';

const current = async () => (await (await navigator.serviceWorker.ready).pushManager.getSubscription());

async function save(subscription: PushSubscription, profile: string): Promise<void> {
  const { endpoint, keys } = subscription.toJSON();
  await rpc('push_subscribe', { p_endpoint: endpoint, p_p256dh: keys!.p256dh, p_auth: keys!.auth, p_profile: profile, p_parties: wanted('parties'), p_photos: wanted('photos') });
}

/** Active ou coupe un type de notification sur ce téléphone ; renvoie le message à afficher. */
export async function togglePush(kind: Kind, profile: string): Promise<string> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return 'Ajoute d’abord l’app à l’écran d’accueil pour avoir les notifications';
  }
  const on = !pushOn(kind);
  if (on && await Notification.requestPermission() !== 'granted') return 'Notifications refusées dans les réglages du téléphone';
  const before = localStorage.getItem(FLAG[kind]);
  localStorage.setItem(FLAG[kind], on ? '1' : '0');
  try {
    let subscription = await current();
    if (!wanted('parties') && !wanted('photos')) {
      if (subscription) {
        await rpc('push_unsubscribe', { p_endpoint: subscription.endpoint });
        await subscription.unsubscribe();
      }
      return 'Notifications coupées';
    }
    if (!subscription) {
      const { key } = await invoke<{ key: string }>('notify-party', {});
      subscription = await (await navigator.serviceWorker.ready).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    }
    await save(subscription, profile);
    return on ? DONE[kind] : 'Notifications coupées';
  } catch {
    if (before === null) localStorage.removeItem(FLAG[kind]);
    else localStorage.setItem(FLAG[kind], before);
    throw new Error('Les notifications ne sont pas encore prêtes côté serveur');
  }
}

/** Changement de profil : l'abonnement suit la personne qui utilise le téléphone. */
export async function followProfile(profile: string): Promise<void> {
  try {
    if (!pushOn('parties') && !pushOn('photos')) return;
    const subscription = await current();
    if (subscription) await save(subscription, profile);
  } catch { /* hors ligne ou serveur pas prêt : ce sera pour la prochaine fois */ }
}

/** Prévient les autres ; un échec ne doit jamais gêner la création de la soirée ou l'envoi des photos. */
export async function announce(party: string, photosBy?: string): Promise<void> {
  try {
    const from = pushOn('parties') || pushOn('photos') ? (await current())?.endpoint : undefined;
    await invoke('notify-party', { party_id: party, from, photos_by: photosBy });
  } catch { /* notifications pas encore installées, ou hors ligne */ }
}
