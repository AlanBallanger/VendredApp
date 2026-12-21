import '@fontsource/bungee/latin.css';
import '@fontsource-variable/bricolage-grotesque';
import './style.css';
import * as db from './db';
import type { Category, Data, Status } from './db';
import { fridays, label, today } from './dates';
import { addSheet, itemForm, partyForm, placeForm, profileForm } from './forms';
import { intro } from './intro';
import { closeSheet, esc, fail, toast } from './ui';
import * as views from './views';

const ME = 'vendredapp.me';
const app = document.querySelector<HTMLElement>('#app')!;
let data: Data | undefined;
let turn = 0;
let tab: views.Tab = 'infos';
let editing = false;

const route = () => location.hash.replace(/^#\/?/, '').split('/');
const me = () => data?.profiles.find((p) => p.id === localStorage.getItem(ME));
const openParty = () => { const [page, id] = route(); return page === 's' ? data?.parties.find((p) => p.id === id) : undefined; };

async function refresh(): Promise<void> {
  const mine = ++turn;
  const [page, id] = route();
  const loaded = await db.load(today(), page === 's' ? id : undefined);
  if (mine !== turn) return;
  data = loaded;
  draw(loaded);
}

function draw(loaded: Data): void {
  const user = me();
  const [page] = route();
  if (!user || page === 'profil') app.innerHTML = views.profiles(loaded, user);
  else if (page === 's') {
    const current = openParty();
    if (!current) { location.replace('#/'); return; }
    app.innerHTML = views.party(loaded, user, current, tab, editing);
  } else if (page === 'lieux') app.innerHTML = views.places(loaded, user);
  else if (page === 'archives') app.innerHTML = views.archives(loaded, user);
  else app.innerHTML = views.home(loaded, user);
}

async function create(day: string): Promise<void> {
  const id = await db.insert('parties', { day, starts_at: '19:30' });
  location.hash = `#/s/${id}`;
}

async function share(): Promise<void> {
  const loaded = data!;
  const current = openParty()!;
  const open = loaded.items.filter((i) => i.party_id === current.id && !i.profile_id).map((i) => i.name);
  const summary = [
    `${current.title || 'Soirée'} le ${label(current.day).toLowerCase()} : ${views.placeName(loaded, current)}`,
    current.cancelled ? 'Soirée annulée' : `Personnes présentes : ${views.headcount(loaded, current.id)}`,
    open.length ? `Il manque : ${open.join(', ')}` : '',
  ].filter(Boolean).join('\n');
  if (navigator.share) await navigator.share({ title: 'VendredApp', text: summary, url: location.href });
  else {
    await navigator.clipboard.writeText(`${summary}\n${location.href}`);
    toast('Résumé copié, colle-le dans la conversation');
  }
}

async function act(button: HTMLElement): Promise<void> {
  const loaded = data!;
  const { action, id, day, status, category } = button.dataset;
  if (action === 'tab') { tab = button.dataset.tab as views.Tab; draw(loaded); return; }
  const user = me();
  const current = openParty();
  const choose = async (profile: string) => {
    localStorage.setItem(ME, profile);
    if (route()[0] === 'profil') location.hash = '#/';
    await refresh();
  };
  switch (action) {
    case 'choose': return choose(id!);
    case 'add-profile': return profileForm(undefined, choose);
    case 'edit-profile': return profileForm(user, choose);
    case 'create': return create(day!);
    case 'add': return addSheet(loaded, fridays(1)[0]!, create);
    case 'add-place': return placeForm(undefined, refresh);
    case 'edit-place': return placeForm(loaded.places.find((p) => p.id === id), refresh);
    case 'edit-party': return partyForm(loaded, current!, refresh);
    case 'share': return share();
    case 'reanswer': editing = true; draw(loaded); return;
    case 'answer':
      editing = false;
      await db.answer({ party_id: current!.id, profile_id: user!.id, status: status as Status, plus: 0 });
      return refresh();
    case 'add-item': return itemForm(loaded, current!.id, { category: category as Category, profile_id: user!.id }, refresh);
    case 'edit-item': return itemForm(loaded, current!.id, loaded.items.find((i) => i.id === id)!, refresh);
    case 'take':
      await db.update('items', id!, { profile_id: user!.id });
      return refresh();
  }
}

app.addEventListener('click', (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-action]');
  if (!button) return;
  button.disabled = true;
  act(button)
    .catch((error) => { if (error.name !== 'AbortError') fail(error); })
    .finally(() => { button.disabled = false; });
});

app.addEventListener('keydown', (e) => {
  const row = (e.target as HTMLElement).closest<HTMLElement>('li.row');
  if (row && e.target === row && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); row.click(); }
});

function broken(error: unknown): void {
  if (data) return fail(error);
  const message = error instanceof Error ? error.message : String(error);
  app.innerHTML = `<p class="banner">Impossible de charger les soirées.</p><p class="empty">${esc(message)}</p>`;
}

const reload = () => { refresh().catch(broken); };
let pending = 0;
db.watch(() => { clearTimeout(pending); pending = window.setTimeout(reload, 250); });
addEventListener('hashchange', () => { editing = false; tab = 'infos'; closeSheet(); scrollTo(0, 0); reload(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) reload(); });
reload();
intro(() => {
  app.classList.add('enter');
  setTimeout(() => app.classList.remove('enter'), 1200);
});
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js');
