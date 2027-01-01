import '@fontsource/bungee/latin.css';
import '@fontsource-variable/bricolage-grotesque';
import './style.css';
import * as db from './db';
import type { Category, Data, Debates, Photo, Status } from './db';
import { fridays, label, today } from './dates';
import { badgesSheet, fillBadges } from './badges';
import { addSheet, classicsForm, itemForm, partyForm, placeForm, profileForm, needDates } from './forms';
import { chaos } from './chaos';
import { eggs } from './eggs';
import { confetti, intro } from './intro';
import { music, musicMuted, toggleMusic } from './music';
import { mariachis } from './mariachi';
import { crunch, pizzaBack, taps } from './sfx';
import { cheers } from './beers';
import { ask, closeSheet, esc, fail, toast } from './ui';
import { announce, followProfile, pushOn, togglePush, type Kind } from './push';
import { gallery, pickPhotos, viewer } from './photos';
import { argueForm, debateForm, debateList, debatePage, vote } from './debates';
import * as views from './views';

const ME = 'vendredapp.me';
const app = document.querySelector<HTMLElement>('#app')!;
// dernières données vues, gardées sur le téléphone : la page s'affiche tout de suite, le réseau passe après
const recall = <T,>(key: string): T | undefined => { try { return JSON.parse(localStorage.getItem(key)!) ?? undefined; } catch { return undefined; } };
const store = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* stockage plein ou bloqué */ } };
const CACHE = 'vendredapp.cache';
let data = recall<Data>(CACHE);
let turn = 0;
// une notification de photos ouvre directement le bon onglet : #/s/<soirée>/photos
const startTab = (): views.Tab => (location.hash.endsWith('/photos') ? 'photos' : 'infos');
let tab: views.Tab = startTab();
let editing = false;

const route = () => location.hash.replace(/^#\/?/, '').split('/');
const me = () => data?.profiles.find((p) => p.id === localStorage.getItem(ME));
const openParty = () => { const [page, id] = route(); return page === 's' ? data?.parties.find((p) => p.id === id) : undefined; };

/** Dessine avec ce qu'on a déjà, si c'est suffisant pour cette page. Rend ce qui a été dessiné. */
function preview(): string | undefined {
  const [page] = route();
  // une soirée inconnue ou passée : ses réponses et son menu ne sont pas en mémoire
  if (!data || !me() || (page === 's' && (!openParty() || !!(openParty()!.day && openParty()!.day! < today())))) return;
  draw(data);
  return JSON.stringify(data);
}

async function refresh(shown?: string): Promise<void> {
  const mine = ++turn;
  const [page, id] = route();
  const loaded = await db.load(today(), page === 's' ? id : undefined);
  if (mine !== turn) return;
  data = loaded;
  store(CACHE, loaded);
  if (JSON.stringify(loaded) !== shown) draw(loaded); // rien de neuf : pas de second dessin
}

const DEBATES = 'vendredapp.debates';
let debates = recall<Debates>(DEBATES);

/** Les débats ont leur propre chargement : le reste de l'app n'en dépend pas. */
function drawDebates(loaded: Data, user: NonNullable<ReturnType<typeof me>>): void {
  const [, id] = route();
  const here = () => route()[0] === 'debats' && route()[1] === id;
  const paint = (body: string) => { app.innerHTML = views.debates(user, body, !!id); };
  const build = (all: Debates) => (id ? debatePage(all, loaded, user.id, id) : debateList(all, loaded, user.id));
  const known = debates && build(debates);
  paint(known ?? '');
  db.debates().then((fresh) => {
    debates = fresh;
    store(DEBATES, fresh);
    if (!here()) return;
    const body = build(fresh);
    if (body === undefined) location.replace('#/debats'); // débat supprimé
    else if (body !== known) paint(body);
  }).catch((error) => {
    if (!here()) return;
    // tables pas encore créées : on le dit clairement au lieu d'une page vide
    if (/debate/.test(String(error.message))) paint('<p class="empty">Les débats ne sont pas encore activés.</p>');
    else fail(error);
  });
}

// photos déjà vues, par soirée ; chargées seulement quand on ouvre l'onglet
const shots = new Map<string, Photo[]>();

/** Les photos ont leur propre chargement : le reste de l'app n'en dépend pas. */
function loadPhotos(party: string): void {
  db.photos(party).then((fresh) => {
    const changed = JSON.stringify(shots.get(party)) !== JSON.stringify(fresh);
    shots.set(party, fresh);
    if (changed && tab === 'photos' && openParty()?.id === party && data) draw(data);
  }).catch((error) => {
    if (/photos/.test(String(error.message))) { if (tab === 'photos') toast('Les photos ne sont pas encore activées'); }
    else fail(error);
  });
}

let fetched = '';
function draw(loaded: Data): void {
  const user = me();
  const [page] = route();
  if (!user) app.innerHTML = views.profiles(loaded, user);
  else if (page === 'profil') {
    app.innerHTML = views.account(user);
    const key = `vendredapp.stats.${user.id}`;
    const show = (s: Awaited<ReturnType<typeof db.stats>>) => {
      const card = app.querySelector('.succes');
      if (card) fillBadges(card, s, loaded.parties);
      for (const [key, value] of Object.entries(s)) app.querySelector(`[data-stat="${key}"]`)?.replaceChildren(String(value));
    };
    const known = recall<Awaited<ReturnType<typeof db.stats>>>(key);
    if (known) show(known);
    db.stats(user.id).then((s) => { store(key, s); show(s); }).catch(fail);
  }
  else if (page === 's') {
    const current = openParty();
    if (!current) { location.replace('#/'); return; }
    // la pizza et les bières restent les mêmes d'un dessin à l'autre : une animation en cours n'est pas coupée
    const decor = app.querySelector('.decor');
    decor?.querySelector('.pizza')?.classList.remove('chomp', 'back');
    app.innerHTML = views.party(loaded, user, current, tab, editing, tab === 'photos' ? gallery(shots.get(current.id), loaded) : '');
    if (decor) app.querySelector('.decor')?.replaceWith(decor);
    bounce(loaded, current.id);
    // une seule demande par chargement des données, sinon le dessin et le chargement se relancent sans fin
    const stamp = `${current.id}:${turn}:${tab}`;
    if (tab === 'photos' && fetched !== stamp) { fetched = stamp; loadPhotos(current.id); }
  } else if (page === 'debats') drawDebates(loaded, user);
  else if (page === 'reglages') app.innerHTML = views.settings();
  else if (page === 'lieux') app.innerHTML = views.places(loaded, user);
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

/** Après un envoi ou une suppression. */
const reloadPhotos = (party: string) => () => loadPhotos(party);

async function create(day: string | null): Promise<void> {
  const id = await db.insert('parties', { day, starts_at: '19:30' }).catch(needDates);
  void announce(id);
  location.hash = `#/s/${id}`;
}

async function share(): Promise<void> {
  const loaded = data!;
  const current = openParty()!;
  const open = loaded.items.filter((i) => i.party_id === current.id && !i.profile_id).map((i) => i.name);
  const summary = [
    `${current.title || 'Soirée'} ${current.day ? `le ${label(current.day).toLowerCase()}` : '(jour à décider)'} : ${views.placeName(loaded, current)}`,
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
    void followProfile(profile);
    if (route()[0] !== 's') location.hash = '#/profil'; // un lien vers une soirée reste sur la soirée
    await refresh();
  };
  switch (action) {
    case 'choose': return choose(id!);
    case 'add-profile': return profileForm(undefined, choose);
    case 'edit-profile': return profileForm(user, refresh);
    case 'logout': localStorage.removeItem(ME); draw(loaded); return;
    case 'notify': {
      if (button.getAttribute('aria-busy')) return;
      button.setAttribute('aria-busy', 'true'); // l'autorisation et le serveur prennent un instant
      try {
        toast(await togglePush(button.dataset.kind as Kind, user!.id));
      } finally {
        button.removeAttribute('aria-busy');
        button.setAttribute('aria-checked', String(pushOn(button.dataset.kind as Kind)));
      }
      return;
    }
    case 'music': // seul le bouton change : la page ne se redessine pas
      toggleMusic();
      button.innerHTML = views.musicGlyph();
      button.setAttribute('aria-pressed', String(!musicMuted()));
      return;
    case 'chaos': return chaos();
    case 'badges': return badgesSheet();
    case 'classics': return classicsForm();
    case 'add-photos': return pickPhotos(current!.id, user!.id, reloadPhotos(current!.id));
    case 'view-photo': return viewer(shots.get(current!.id)!, loaded, id!, reloadPhotos(current!.id));
    case 'new-debate': return debateForm(user!.id, refresh);
    case 'edit-debate': return debateForm(user!.id, refresh, debates!.debates.find((d) => d.id === id));
    case 'argue': return argueForm(debates!, user!.id, id!, refresh);
    case 'vote':
      await vote(debates!, user!.id, id!, Number(button.dataset.side) as 0 | 1);
      return refresh();
    case 'create': return create(day!);
    case 'add': return addSheet(loaded, fridays(1)[0]!, create);
    case 'add-place': return placeForm(undefined, refresh);
    case 'edit-place': return placeForm(loaded.places.find((p) => p.id === id), refresh);
    case 'edit-party': return partyForm(loaded, current!, refresh);
    case 'share': return share();
    case 'vote-date': {
      const row = { party_id: current!.id, day: day!, profile_id: user!.id };
      // retaper sa réponse la retire
      await db.voteDate(row, button.getAttribute('aria-pressed') === 'true' ? null : button.dataset.yes === '1').catch(needDates);
      return refresh();
    }
    case 'pick-date':
      if (!(await ask(`Fixer la soirée au ${label(day!).toLowerCase()} ?`, 'Choisir ce jour', 'check'))) return;
      await db.update('parties', current!.id, { day });
      return refresh();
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

cheers(app);
eggs(me, () => data?.profiles ?? []);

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

const reload = (shown?: string) => { refresh(shown).catch(broken); };
let pending = 0;
db.watch(() => { clearTimeout(pending); pending = window.setTimeout(() => reload(), 250); });
addEventListener('hashchange', () => { editing = false; tab = startTab(); closeSheet(); scrollTo(0, 0); reload(preview()); });
// soirée supprimée : elle ne doit pas réapparaître depuis la mémoire
addEventListener('removed', (e) => { if (data) data.parties = data.parties.filter((p) => p.id !== (e as CustomEvent<string>).detail); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) reload(); });
reload(preview());
music();
mariachis();
taps();
intro(() => {
  app.classList.add('enter');
  setTimeout(() => app.classList.remove('enter'), 1200);
});
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js');
