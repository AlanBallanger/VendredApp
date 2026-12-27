import '@fontsource/bungee/latin.css';
import '@fontsource-variable/bricolage-grotesque';
import './style.css';
import * as db from './db';
import type { Category, Data, Status } from './db';
import { fridays, label, today } from './dates';
import { badgesSheet, fillBadges } from './badges';
import { addSheet, classicsForm, itemForm, partyForm, placeForm, profileForm } from './forms';
import { chaos } from './chaos';
import { confetti, intro } from './intro';
import { music, musicMuted, toggleMusic } from './music';
import { mariachis } from './mariachi';
import { clink, crunch, pizzaBack, shatter, taps } from './sfx';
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
  if (!user) app.innerHTML = views.profiles(loaded, user);
  else if (page === 'profil') {
    app.innerHTML = views.account(user);
    db.stats(user.id).then((s) => {
      const card = app.querySelector('.succes');
      if (card) fillBadges(card, s, loaded.parties);
      for (const [key, value] of Object.entries(s)) app.querySelector(`[data-stat="${key}"]`)?.replaceChildren(String(value));
    }).catch(fail);
  }
  else if (page === 's') {
    const current = openParty();
    if (!current) { location.replace('#/'); return; }
    app.innerHTML = views.party(loaded, user, current, tab, editing);
    bounce(loaded, current.id);
  } else if (page === 'lieux') app.innerHTML = views.places(loaded, user);
  else if (page === 'archives') app.innerHTML = views.archives(loaded, user);
  else app.innerHTML = views.home(loaded, user);
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function celebrate(x: number, y: number, amount: number): void {
  if (calm()) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'fx';
  document.body.append(canvas);
  const effects = confetti(canvas);
  effects.burst(x, y, amount, 12);
  setTimeout(() => { effects.stop(); canvas.remove(); }, 2800);
}

// plats déjà vus par soirée, pour ne faire rebondir que les nouveaux
const seen = new Map<string, Set<string>>();
const arrived = new Map<string, number>();

function bounce(loaded: Data, partyId: string): void {
  const items = loaded.items.filter((i) => i.party_id === partyId);
  const known = seen.get(partyId);
  if (known) for (const item of items) if (!known.has(item.id)) arrived.set(item.id, Date.now());
  seen.set(partyId, new Set(items.map((i) => i.id)));
  for (const [id, at] of arrived) {
    const age = Date.now() - at;
    const line = app.querySelector<HTMLElement>(`li[data-id="${id}"]`);
    if (age > 800) arrived.delete(id);
    else if (line) { line.classList.add('fresh'); line.style.animationDelay = `-${age}ms`; }
  }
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
    case 'edit-profile': return profileForm(user, refresh);
    case 'logout': localStorage.removeItem(ME); draw(loaded); return;
    case 'music': // seul le bouton change : la page ne se redessine pas
      toggleMusic();
      button.innerHTML = views.musicGlyph();
      button.setAttribute('aria-pressed', String(!musicMuted()));
      return;
    case 'chaos': return chaos();
    case 'badges': return badgesSheet();
    case 'classics': return classicsForm();
    case 'create': return create(day!);
    case 'add': return addSheet(loaded, fridays(1)[0]!, create);
    case 'add-place': return placeForm(undefined, refresh);
    case 'edit-place': return placeForm(loaded.places.find((p) => p.id === id), refresh);
    case 'edit-party': return partyForm(loaded, current!, refresh);
    case 'share': return share();
    case 'reanswer': editing = true; draw(loaded); return;
    case 'answer': {
      editing = false;
      const box = button.getBoundingClientRect();
      await db.answer({ party_id: current!.id, profile_id: user!.id, status: status as Status, plus: 0 });
      if (status === 'yes') celebrate(box.left + box.width / 2, box.top, 140);
      return refresh();
    }
    case 'add-item': return itemForm(loaded, current!.id, { category: category as Category, profile_id: user!.id }, refresh);
    case 'edit-item': return itemForm(loaded, current!.id, loaded.items.find((i) => i.id === id)!, refresh);
    case 'take':
      await db.update('items', id!, { profile_id: user!.id });
      return refresh();
  }
}

// la marge du bas seulement si le contenu arrive jusqu'à la pizza : sinon la page défile pour rien
new ResizeObserver(() => {
  const last = app.querySelector('.decor')?.previousElementSibling;
  app.classList.toggle('long', !!last && last.getBoundingClientRect().bottom + scrollY > innerHeight - 90);
}).observe(app);

app.addEventListener('click', (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-action]');
  if (!button) return;
  button.disabled = true;
  act(button)
    .catch((error) => { if (error.name !== 'AbortError') fail(error); })
    .finally(() => { button.disabled = false; });
});

// trinquer en rafale : de plus en plus fort, et la 5e fois les chopes se brisent
let rounds = 0;
let cooldown = 0;
let settle = 0;
app.addEventListener('click', (e) => {
  const beers = (e.target as Element).closest<SVGElement>('.beers');
  if (!beers || beers.classList.contains('smash')) return;
  clearTimeout(cooldown);
  clearTimeout(settle);
  // un nouveau toucher relance le choc sans attendre la fin du précédent
  beers.classList.remove('clink');
  beers.getBoundingClientRect(); // force le navigateur à repartir de zéro
  rounds++;
  if (rounds >= 5) {
    rounds = 0;
    beers.classList.add('smash');
    shatter();
    setTimeout(() => navigator.vibrate?.([60, 40, 120]), 220);
    setTimeout(() => beers.classList.remove('smash'), 2400);
    return;
  }
  beers.dataset.round = String(rounds);
  beers.classList.add('clink');
  clink(rounds); // calé sur le choc, 220 ms après le toucher
  const buzz = 10 * rounds;
  setTimeout(() => navigator.vibrate?.(buzz), 220);
  settle = window.setTimeout(() => beers.classList.remove('clink'), 700);
  cooldown = window.setTimeout(() => { rounds = 0; }, 2500); // sans nouveau toucher, retour au cooldowne
});

app.addEventListener('click', (e) => {
  const pizza = (e.target as Element).closest<SVGElement>('.decor .pizza');
  if (!pizza) return;
  if (pizza.classList.contains('gone')) return;
  const bites = pizza.querySelectorAll('.bite');
  const next = pizza.querySelector('.bite:not(.on)');
  pizza.classList.remove('chomp', 'back');
  void pizza.getBoundingClientRect(); // relance la secousse
  if (next) {
    next.classList.add('on');
    pizza.classList.add('chomp');
  } else { // dernière bouchée : plus rien, puis une nouvelle part arrive
    pizza.classList.add('gone');
    setTimeout(() => {
      bites.forEach((b) => b.classList.remove('on'));
      pizza.classList.remove('gone');
      pizza.classList.add('back');
      if (pizza.isConnected) pizzaBack();
    }, 1500);
  }
  crunch();
  navigator.vibrate?.(25);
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
music();
mariachis();
taps();
intro(() => {
  app.classList.add('enter');
  setTimeout(() => app.classList.remove('enter'), 1200);
});
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js');
