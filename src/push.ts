// Notifications « nouvelle soirée » (voir supabase/notifications.sql et la fonction notify-party).
import { invoke, rpc } from './db';

const FLAG = 'vendredapp.push';

export const pushOn = () => localStorage.getItem(FLAG) === '1' && 'Notification' in window && Notification.permission === 'granted';

const current = async () => (await (await navigator.serviceWorker.ready).pushManager.getSubscription());

/** Active ou coupe les notifications sur ce téléphone ; renvoie le message à afficher. */
export async function togglePush(): Promise<string> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return 'Ajoute d’abord l’app à l’écran d’accueil pour avoir les notifications';
  }
  if (pushOn()) {
    const old = await current();
    if (old) {
      await rpc('push_unsubscribe', { p_endpoint: old.endpoint });
      await old.unsubscribe();
    }
    localStorage.removeItem(FLAG);
    return 'Notifications coupées';
  }
  if (await Notification.requestPermission() !== 'granted') return 'Notifications refusées dans les réglages du téléphone';
  const { key } = await invoke<{ key: string }>('notify-party', {}).catch(() => {
    throw new Error('Les notifications ne sont pas encore prêtes côté serveur');
  });
  const registration = await navigator.serviceWorker.ready;
  const subscription = await current() ?? await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const { endpoint, keys } = subscription.toJSON();
  await rpc('push_subscribe', { p_endpoint: endpoint, p_p256dh: keys!.p256dh, p_auth: keys!.auth });
  localStorage.setItem(FLAG, '1');
  return 'Tu seras prévenu des nouvelles soirées';
}

/** Prévient les autres ; un échec ne doit jamais gêner la création de la soirée. */
export async function announce(party: string): Promise<void> {
  try {
    const mine = pushOn() ? (await current())?.endpoint : undefined;
    await invoke('notify-party', { party_id: party, from: mine });
  } catch { /* notifications pas encore installées, ou hors ligne */ }
}
