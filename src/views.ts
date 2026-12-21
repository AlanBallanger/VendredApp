import type { Category, Data, Item, Party, Profile, Status, Unit } from './db';
import { fridays, hour, label, today } from './dates';
import { AVATARS, icon, type IconName } from './icons';
import { avatar, esc } from './ui';

export const CATEGORIES: [Category, string, IconName][] = [
  ['apero', 'Apéro', 'popcorn'], ['boissons', 'Boissons', 'soda'], ['plats', 'Plats', 'meal'],
  ['desserts', 'Desserts', 'cake'], ['autre', 'Autre', 'box'],
];
const UNIT_NAMES: Record<Unit, string> = { personnes: 'personnes', grammes: 'grammes', bouteilles: 'bouteilles', pieces: 'pièces' };
const COLORS = ['#ff7a59', '#ffc94d', '#7bd88f', '#4fd1c5', '#6aa9ff', '#a78bfa', '#f472b6', '#ff6b7d'];

const byId = (data: Data, id: string | null) => data.profiles.find((p) => p.id === id);

export function placeName(data: Data, party: Party): string {
  const place = data.places.find((p) => p.id === party.place_id);
  if (place) return place.name;
  return party.place_text || 'Lieu à décider';
}

export function headcount(data: Data, partyId: string): number {
  return data.rsvps.filter((r) => r.party_id === partyId && r.status === 'yes').length;
}

const count = (n: number) => (n === 0 ? 'Personne pour le moment' : n === 1 ? '1 personne' : `${n} personnes`);

const top = (me: Profile, title: string, back: boolean) => `<nav class="top">
  ${back ? `<a class="round" href="#/" aria-label="Accueil">${icon('back')}</a>` : ''}
  <h1>${esc(title)}</h1>
  <a href="#/profil" aria-label="Changer de profil">${avatar(me, 42)}</a>
</nav>`;

const heading = (party: Party) => party.title || label(party.day);

function row(data: Data, party: Party): string {
  return `<a class="card row${party.cancelled ? ' off' : ''}" href="#/s/${party.id}">
    <span><strong>${esc(heading(party))}</strong><small>${party.cancelled ? 'Annulée' : `${party.title ? `${label(party.day)}, ` : ''}${esc(placeName(data, party))}`}</small></span>
    ${party.cancelled || party.day < today() ? '' : `<span class="badge">${icon('users', 16)}${headcount(data, party.id)}</span>`}
  </a>`;
}

function hero(data: Data, party: Party): string {
  const coming = data.rsvps.filter((r) => r.party_id === party.id && r.status === 'yes').flatMap((r) => byId(data, r.profile_id) ?? []);
  return `<a class="hero${party.cancelled ? ' off' : ''}" href="#/s/${party.id}">
    <small>Prochaine soirée</small>
    <h2>${esc(heading(party))}</h2>
    ${party.title ? `<p>${icon('calendar', 18)}${label(party.day)}</p>` : ''}
    <p>${icon('pin', 18)}${party.cancelled ? 'Soirée annulée' : esc(placeName(data, party))}${party.starts_at ? ` à ${hour(party.starts_at)}` : ''}</p>
    <div class="faces">${coming.slice(0, 7).map((p) => avatar(p, 34)).join('')}<span class="total">${count(headcount(data, party.id))}</span></div>
  </a>`;
}

export function home(data: Data, me: Profile): string {
  const next = fridays(1)[0]!;
  const upcoming = data.parties.filter((p) => p.day >= today()).sort((a, b) => a.day.localeCompare(b.day) || (a.starts_at ?? '').localeCompare(b.starts_at ?? ''));
  const featured = upcoming.find((p) => !p.cancelled) ?? upcoming[0];
  const others = upcoming.filter((p) => p.id !== featured?.id);
  return `${top(me, 'VendredApp', false)}
    ${featured ? hero(data, featured) : `<button class="hero" data-action="create" data-day="${next}">
      <small>Vendredi prochain</small><h2>${label(next)}</h2><span class="button primary">${icon('plus')}Créer la soirée</span></button>`}
    <button class="primary add" data-action="add">${icon('plus')}Ajouter une soirée</button>
    ${others.length ? `<h3>À venir</h3>${others.map((p) => row(data, p)).join('')}` : ''}
    <a class="button ghost places" href="#/lieux">${icon('house')}Gérer les lieux</a>
    <a class="past" href="#/archives">Voir les précédents</a>`;
}

export function archives(data: Data, me: Profile): string {
  const past = data.parties.filter((p) => p.day < today()).reverse();
  return `${top(me, 'Soirées précédentes', true)}${past.map((p) => row(data, p)).join('') || '<p class="empty">Aucune soirée passée.</p>'}`;
}

function quantity(item: Item): string {
  if (!item.qty) return '';
  const unit = item.unit ? UNIT_NAMES[item.unit] : '';
  return (item.unit === 'personnes' ? `pour ${item.qty} ${unit}` : `${item.qty} ${unit}`).trim();
}

function price(item: Item): string {
  const { price_min: min, price_max: max } = item;
  if (min !== null && max !== null) return min === max ? `${min} €` : `${min}-${max} €`;
  if (min !== null) return `${min}+ €`;
  return max !== null ? `jusqu'à ${max} €` : '';
}

function itemRow(data: Data, item: Item): string {
  const who = byId(data, item.profile_id);
  const cost = price(item);
  return `<li class="row" data-action="edit-item" data-id="${item.id}" role="button" tabindex="0" aria-label="Modifier ${esc(item.name)}"${who ? ' data-owned' : ''}>
    ${who ? `<span class="owner" title="${esc(who.name)}">${avatar(who, 28)}</span>` : ''}
    <span class="what"><strong>${esc(item.name)}</strong>${item.note ? `<small class="note">${esc(item.note)}</small>` : ''}</span>
    <span class="side">
      ${quantity(item) ? `<span class="tag">${quantity(item)}</span>` : ''}${cost ? `<span class="tag">${cost}</span>` : ''}
      ${who ? ''
        : `<button class="take" data-action="take" data-id="${item.id}">${icon('hand', 16)}Je m'en occupe</button>`}
    </span>
  </li>`;
}

const ANSWERS: [Status, string, IconName][] = [['yes', 'Je viens', 'check'], ['maybe', 'Peut-être', 'maybe'], ['no', 'Pas cette fois', 'close']];

function fact(glyph: IconName, name: string, value: string, empty: string): string {
  return `<li><span class="bubble">${icon(glyph, 20)}</span><div><small>${name}</small>${value ? `<strong>${value}</strong>` : `<em>${empty}</em>`}</div></li>`;
}

export type Tab = 'infos' | 'menu' | 'guests';
const TABS: [Tab, string, IconName][] = [['infos', 'Infos', 'info'], ['menu', 'Menu', 'meal'], ['guests', 'Participants', 'users']];

const PIZZA = `<svg class="pizza" viewBox="0 0 120 120" width="120" height="120"><g stroke="#170f33" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M14 40 Q60 6 106 40 L60 112 Z" fill="#ffcf24"/><path d="M14 40 Q60 6 106 40" fill="none" stroke-width="12" stroke="#d98a1c"/><path d="M14 40 Q60 6 106 40" fill="none"/><circle cx="48" cy="52" r="9" fill="#ff5533"/><circle cx="72" cy="58" r="8" fill="#ff5533"/><circle cx="60" cy="82" r="7" fill="#ff5533"/></g></svg>`;

const mug = (x: number, rotate: number) => `<g transform="translate(${x} 40) rotate(${rotate} 40 70)" stroke="#170f33" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M70 40 h18 a8 8 0 0 1 8 8 v28 a8 8 0 0 1 -8 8 h-18" fill="none" stroke-width="7"/><path d="M12 36 h58 v76 a6 6 0 0 1 -6 6 h-46 a6 6 0 0 1 -6 -6 z" fill="#ffcf24"/><path d="M12 36 h58 v18 h-58 z" fill="#fffaf0"/><circle cx="22" cy="30" r="14" fill="#fffaf0"/><circle cx="42" cy="24" r="16" fill="#fffaf0"/><circle cx="62" cy="30" r="14" fill="#fffaf0"/><path d="M26 66 v34 M44 66 v34 M60 66 v34" fill="none" stroke-width="4" stroke="#d98a1c"/></g>`;
const BEERS = `<svg class="beers" viewBox="0 0 200 160" width="170" height="136">${mug(0, -10)}${mug(70, 8)}</svg>`;

export function party(data: Data, me: Profile, current: Party, tab: Tab, editing: boolean): string {
  const place = data.places.find((p) => p.id === current.place_id);
  const answers = data.rsvps.filter((r) => r.party_id === current.id);
  const mine = answers.find((r) => r.profile_id === me.id);
  const items = data.items.filter((i) => i.party_id === current.id);
  const others = ANSWERS.flatMap(([status, text]): [string, string[]][] => {
    const list = answers.filter((r) => r.status === status).flatMap((r) => {
      const p = byId(data, r.profile_id);
      return p ? [`<span class="chip${p.id === me.id ? ' mine' : ''}">${avatar(p, 26)}${esc(p.name)}${p.id === me.id ? ' (moi)' : ''}</span>`] : [];
    });
    return list.length ? [[status === 'yes' ? 'Participants' : text, list]] : [];
  });
  const panels: Record<Tab, string> = {
    infos: `<section class="card ticket">
        <span class="disco">${icon('party', 40)}</span>
        <header><h2>${esc(placeName(data, current))}</h2></header>
        <hr class="tear">
        <ul class="facts">
          ${fact('calendar', 'Date', label(current.day), '')}
          ${fact('pin', 'Adresse', place?.address
            ? `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.address)}" target="_blank" rel="noopener">${esc(place.address)}</a>`
            : '', 'Pas d\'adresse')}
          ${fact('clock', 'Heure', current.starts_at ? hour(current.starts_at) : '', 'Heure à préciser')}
          ${place?.notes ? fact('info', 'Infos du lieu', esc(place.notes), '') : ''}
          ${current.note ? fact('edit', 'Note', `<span class="note">${esc(current.note)}</span>`, '') : ''}
        </ul>
        <div class="tools">
          <button data-action="edit-party">${icon('edit', 15)}Modifier</button>
          <button data-action="share">${icon('share', 15)}Partager</button>
        </div>
      </section>`,
    menu: `<div class="menugrid">${CATEGORIES.map(([key, text, glyph]) => `<section class="card menu ${key}">
        <header><h4>${icon(glyph)}${text}</h4><button class="round" data-action="add-item" data-category="${key}" aria-label="Ajouter dans ${text}">${icon('plus', 18)}</button></header>
        <ul>${items.filter((i) => i.category === key).map((i) => itemRow(data, i)).join('')}</ul>
      </section>`).join('')}</div>`,
    guests: `<section class="card guests">
        ${mine && !editing ? `<div class="me done ${mine.status}">
          ${avatar(me, 34)}<strong>${esc(me.name)}</strong>
          <span class="verdict">${icon(ANSWERS.find(([s]) => s === mine.status)![2], 16)}${ANSWERS.find(([s]) => s === mine.status)![1]}</span>
          <button class="round" data-action="reanswer" aria-label="Changer ma réponse">${icon('edit', 16)}</button>
        </div>` : `<div class="me">
          <p class="who-am-i">${avatar(me, 34)}<strong>${esc(me.name)}</strong><small>${mine ? 'ta réponse' : 'tu viens ?'}</small></p>
          <div class="answers">${ANSWERS.map(([status, text, glyph]) =>
            `<button data-action="answer" data-status="${status}" class="${mine?.status === status ? `on ${status}` : ''}" aria-pressed="${mine?.status === status}">${icon(glyph)}${text}</button>`).join('')}</div>
        </div>`}
        ${others.map(([text, list]) => `<p class="group"><small>${text}</small>${list.join('')}</p>`).join('') || '<small class="alone">Personne n\'a encore répondu</small>'}
      </section>`,
  };
  return `${top(me, heading(current), true)}
    ${current.cancelled ? '<p class="banner">Soirée annulée</p>' : ''}
    <nav class="tabs" role="tablist">${TABS.map(([key, text, glyph]) =>
      `<button role="tab" data-action="tab" data-tab="${key}" aria-selected="${key === tab}" class="${key === tab ? 'on' : ''}">${icon(glyph, 20)}${text}${key === 'guests' ? `<b>${headcount(data, current.id)}</b>` : ''}</button>`).join('')}</nav>
    ${panels[tab]}
    <div class="decor" aria-hidden="true">${PIZZA}${BEERS}</div>
`;
}

export function places(data: Data, me: Profile): string {
  return `${top(me, 'Lieux', true)}
    ${data.places.map((p) => {
      const owner = byId(data, p.owner_id);
      return `<button class="card row" data-action="edit-place" data-id="${p.id}">
        <span><strong>${esc(p.name)}</strong><small>${esc(p.address || 'Adresse à compléter')}</small></span>
        ${owner ? avatar(owner, 32) : icon('pin')}
      </button>`;
    }).join('') || '<p class="empty">Aucun lieu enregistré.</p>'}
    <button class="primary" data-action="add-place">${icon('plus')}Ajouter un lieu</button>`;
}

export function profiles(data: Data, me: Profile | undefined): string {
  return `<nav class="top">${me ? `<a class="round" href="#/" aria-label="Retour">${icon('back')}</a>` : ''}<h1>Qui es-tu ?</h1></nav>
    <div class="grid">${data.profiles.map((p) => `<button class="${p.id === me?.id ? 'on' : ''}" data-action="choose" data-id="${p.id}">${avatar(p, 56)}<span>${esc(p.name)}</span></button>`).join('')}</div>
    <button class="primary" data-action="add-profile">${icon('plus')}Nouveau profil</button>
    ${me ? `<button class="ghost" data-action="edit-profile">${icon('edit')}Modifier mon profil</button>` : ''}`;
}

export function profileFields(current: Profile | undefined): string {
  const chosenIcon = current?.icon ?? AVATARS[Math.floor(Math.random() * AVATARS.length)];
  const chosenColor = current?.color ?? COLORS[Math.floor(Math.random() * COLORS.length)];
  return `<label>Prénom ou surnom<input name="name" maxlength="24" required autocomplete="off" value="${esc(current?.name ?? '')}"></label>
    <fieldset class="picks"><legend>Icône</legend>${AVATARS.map((name) =>
      `<label><input type="radio" name="icon" value="${name}" aria-label="${name}"${name === chosenIcon ? ' checked' : ''}><span>${icon(name)}</span></label>`).join('')}</fieldset>
    <fieldset class="picks"><legend>Couleur</legend>${COLORS.map((color) =>
      `<label><input type="radio" name="color" value="${color}" aria-label="${color}"${color === chosenColor ? ' checked' : ''}><span style="background:${color}"></span></label>`).join('')}</fieldset>`;
}
