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

function row(data: Data, party: Party): string {
  return `<a class="card row${party.cancelled ? ' off' : ''}" href="#/s/${party.id}">
    <span><strong>${label(party.day)}</strong><small>${party.cancelled ? 'Annulée' : esc(placeName(data, party))}</small></span>
    ${party.cancelled || party.day < today() ? '' : `<span class="badge">${icon('users', 16)}${headcount(data, party.id)}</span>`}
  </a>`;
}

function hero(data: Data, party: Party): string {
  const coming = data.rsvps.filter((r) => r.party_id === party.id && r.status === 'yes').flatMap((r) => byId(data, r.profile_id) ?? []);
  const items = data.items.filter((i) => i.party_id === party.id);
  const food = CATEGORIES.flatMap(([key, text, glyph]) => {
    const list = items.filter((i) => i.category === key);
    return list.length ? [`<li>${icon(glyph, 18)}<span><b>${text}</b> ${list.map((i) => esc(i.name)).join(', ')}</span></li>`] : [];
  }).join('');
  return `<a class="hero${party.cancelled ? ' off' : ''}" href="#/s/${party.id}">
    <small>Vendredi prochain</small>
    <h2>${label(party.day)}</h2>
    <p>${icon('pin', 18)}${party.cancelled ? 'Soirée annulée' : esc(placeName(data, party))}${party.starts_at ? ` à ${hour(party.starts_at)}` : ''}</p>
    <div class="faces">${coming.slice(0, 7).map((p) => avatar(p, 34)).join('')}<span class="total">${count(headcount(data, party.id))}</span></div>
    <hr class="tear">
    <ul>${food || '<li>Rien de prévu à manger ou à boire</li>'}</ul>
  </a>`;
}

export function home(data: Data, me: Profile): string {
  const next = fridays(1)[0]!;
  const featured = data.parties.find((p) => p.day === next && !p.cancelled) ?? data.parties.find((p) => p.day === next);
  const others = data.parties.filter((p) => p.day >= today() && p.id !== featured?.id);
  return `${top(me, 'VendredApp', false)}
    ${featured ? hero(data, featured) : `<button class="hero" data-action="create" data-day="${next}">
      <small>Vendredi prochain</small><h2>${label(next)}</h2><span class="button primary">${icon('plus')}Créer la soirée</span></button>`}
    <div class="pair">
      <button data-action="pick-friday">${icon('calendar')}Autre vendredi</button>
      <button data-action="pick-day">${icon('add_date')}Autre jour</button>
    </div>
    ${others.length ? `<h3>À venir</h3>${others.map((p) => row(data, p)).join('')}` : ''}
    <div class="pair">
      <a class="button ghost" href="#/lieux">${icon('house')}Lieux</a>
      <a class="button ghost" href="#/archives">${icon('archive')}Archives</a>
    </div>`;
}

export function archives(data: Data, me: Profile): string {
  const past = data.parties.filter((p) => p.day < today()).reverse();
  return `${top(me, 'Archives', true)}${past.map((p) => row(data, p)).join('') || '<p class="empty">Aucune soirée passée.</p>'}`;
}

function quantity(item: Item): string {
  if (item.qty === null) return '';
  const unit = item.unit ? UNIT_NAMES[item.unit] : '';
  return item.unit === 'personnes' ? `pour ${item.qty} ${unit}` : `${item.qty} ${unit}`;
}

function price(item: Item): string {
  const { price_min: min, price_max: max } = item;
  if (min !== null && max !== null) return min === max ? `${min} €` : `${min} à ${max} €`;
  if (min !== null) return `${min} € et plus`;
  return max !== null ? `jusqu'à ${max} €` : '';
}

function itemRow(data: Data, item: Item): string {
  const who = byId(data, item.profile_id);
  const cost = price(item);
  return `<li>
    <span class="what"><strong>${esc(item.name)}</strong>${quantity(item) ? `<small>${quantity(item)}</small>` : ''}</span>
    <span class="side">
      ${cost ? `<span class="tag">${cost}</span>` : ''}
      ${who ? `<span class="who">${avatar(who, 26)}<small>${esc(who.name)}</small></span>`
        : `<button class="take" data-action="take" data-id="${item.id}">${icon('hand', 16)}Je m'en occupe</button>`}
    </span>
    <button class="round edit" data-action="edit-item" data-id="${item.id}" aria-label="Modifier ${esc(item.name)}">${icon('edit', 16)}</button>
  </li>`;
}

const ANSWERS: [Status, string, IconName][] = [['yes', 'Je viens', 'check'], ['maybe', 'Peut-être', 'maybe'], ['no', 'Pas cette fois', 'close']];

export function party(data: Data, me: Profile, current: Party): string {
  const place = data.places.find((p) => p.id === current.place_id);
  const answers = data.rsvps.filter((r) => r.party_id === current.id);
  const mine = answers.find((r) => r.profile_id === me.id);
  const items = data.items.filter((i) => i.party_id === current.id);
  const others = ANSWERS.flatMap(([status, text]): [string, string[]][] => {
    const list = answers.filter((r) => r.status === status && r.profile_id !== me.id).flatMap((r) => {
      const p = byId(data, r.profile_id);
      return p ? [`<span class="chip">${avatar(p, 26)}${esc(p.name)}</span>`] : [];
    });
    return list.length ? [[text, list]] : [];
  });
  return `${top(me, label(current.day), true)}
    ${current.cancelled ? '<p class="banner">Soirée annulée</p>' : ''}
    <section class="card info">
      <header><h2>${icon('pin')}${esc(placeName(data, current))}</h2>
        <button data-action="where" class="mini">${icon('house', 15)}${place || current.place_text ? 'Changer' : 'Choisir'}</button></header>
      ${place?.address ? `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.address)}" target="_blank" rel="noopener">${esc(place.address)}</a>` : ''}
      ${place?.notes ? `<p>${esc(place.notes)}</p>` : ''}
      ${current.starts_at ? `<p>${icon('clock', 16)}${hour(current.starts_at)}</p>` : ''}
      ${current.note ? `<p class="note">${esc(current.note)}</p>` : ''}
      <hr class="tear">
      <div class="tools">
        <button data-action="edit-party">${icon('edit', 15)}Modifier</button>
        <button data-action="share">${icon('share', 15)}Partager</button>
      </div>
    </section>

    <h3>Participants <span>${count(headcount(data, current.id))}</span></h3>
    <section class="card guests">
      <div class="me">
        <p class="who-am-i">${avatar(me, 34)}<strong>${esc(me.name)}</strong><small>${mine ? 'ta réponse' : 'tu viens ?'}</small></p>
        <div class="answers">${ANSWERS.map(([status, text, glyph]) =>
          `<button data-action="answer" data-status="${status}" class="${mine?.status === status ? `on ${status}` : ''}" aria-pressed="${mine?.status === status}">${icon(glyph)}${text}</button>`).join('')}</div>
      </div>
      ${others.map(([text, list]) => `<p class="group"><small>${text}</small>${list.join('')}</p>`).join('') || '<small class="alone">Personne d\'autre n\'a répondu pour le moment</small>'}
    </section>

    <h3>Au menu</h3>
    ${CATEGORIES.map(([key, text, glyph]) => `<section class="card menu ${key}">
      <header><h4>${icon(glyph)}${text}</h4><button class="round" data-action="add-item" data-category="${key}" aria-label="Ajouter dans ${text}">${icon('plus', 18)}</button></header>
      <ul>${items.filter((i) => i.category === key).map((i) => itemRow(data, i)).join('')}</ul>
    </section>`).join('')}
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
  return `<nav class="top"><h1>Qui es-tu ?</h1></nav>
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
