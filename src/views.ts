import { musicMuted } from './music';
import type { Category, Data, Item, Party, Profile, Status, Unit } from './db';
import { fridays, hour, label, today, parse } from './dates';
import { icon, type IconName } from './icons';
import { colorBox, colorButton, HEADS, onColor } from './wheel';
import { ACCESSORIES, encodeRobot, EYES, HAIR, MOODS, nickname, parseRobot, robot } from './robot';
import { pushOn, type Kind } from './push';
import { avatar, esc, on } from './ui';
import { CAT_ART, FACT_ART, TAB_ART } from './tabart';

export const CATEGORIES: [Category, string, IconName][] = [
  ['apero', 'Apéro', 'popcorn'], ['boissons', 'Boissons', 'soda'], ['plats', 'Plats', 'meal'],
  ['desserts', 'Desserts', 'cake'], ['autre', 'Autre', 'box'],
];
const UNIT_NAMES: Record<Unit, string> = { personnes: 'pers.', grammes: 'gr.', bouteilles: 'bout.', pieces: 'pièces' };

const byId = (data: Data, id: string | null) => data.profiles.find((p) => p.id === id);

const UNDECIDED = 'Lieu à décider';

export function placeName(data: Data, party: Party): string {
  const place = data.places.find((p) => p.id === party.place_id);
  if (place) return place.name;
  return party.place_text || UNDECIDED;
}

/** En italique tant que le lieu n'est pas choisi : on voit que c'est provisoire. */
function placeHtml(data: Data, party: Party): string {
  const name = placeName(data, party);
  return name === UNDECIDED ? `<i>${name}</i>` : esc(name);
}

export function headcount(data: Data, partyId: string): number {
  return data.rsvps.filter((r) => r.party_id === partyId && r.status === 'yes').length;
}

const count = (n: number) => (n === 0 ? 'Personne pour le moment' : n === 1 ? '1 personne' : `${n} personnes`);

// sur l'accueil et la page d'une soirée, le bouton du son se place juste avant le profil
const top = (me: Profile, title: string, back: boolean | string, sound = false) => `<nav class="top${sound ? ' party' : ''}">
  ${back ? `<a class="round" href="${back === true ? '#/' : back}" aria-label="Retour">${icon('back')}</a>` : ''}
  <h1>${esc(title)}</h1>
  ${sound ? `<button class="round" data-action="music" aria-label="Musique" aria-pressed="${!musicMuted()}">${musicGlyph()}</button>` : ''}
  <a href="#/profil" aria-label="Changer de profil">${avatar(me, sound ? 54 : 66)}</a>
</nav>`;

const heading = (party: Party) => party.title || label(party.day);

function row(data: Data, party: Party, soon = false): string {
  return `<a class="card row${soon ? ' soon' : ''}${party.cancelled ? ' off' : ''}" href="#/s/${party.id}">
    <span><strong>${esc(heading(party))}</strong><small>${party.cancelled ? 'Annulée' : `${party.title ? `${label(party.day)}, ` : ''}${placeHtml(data, party)}`}</small></span>
    ${party.cancelled || (party.day && party.day < today()) ? '' : `<span class="badge guests">${robot({ eyes: EYES[0]!, wears: [] }, '#5fd4f0', 30)}${headcount(data, party.id)}</span>`}
  </a>`;
}

function countdown(day: string | null): string {
  if (!day) return '';
  const days = Math.round((parse(day).getTime() - parse(today()).getTime()) / 86_400_000);
  const text = days === 0 ? 'Ce soir !' : days === 1 ? 'Demain' : `Dans ${days} jours`;
  return `<span class="countdown${days === 0 ? ' tonight' : ''}">${icon('clock', 16)}${text}</span>`;
}

function hero(data: Data, party: Party): string {
  const coming = data.rsvps.filter((r) => r.party_id === party.id && r.status === 'yes').flatMap((r) => byId(data, r.profile_id) ?? []);
  return `<a class="hero${party.cancelled ? ' off' : ''}" href="#/s/${party.id}">
    ${party.cancelled ? '' : countdown(party.day)}
    <h2>${esc(heading(party))}</h2>
    ${party.title ? `<p>${icon('calendar', 18)}${label(party.day)}${party.starts_at ? ` à ${hour(party.starts_at)}` : ''}</p>`
      : party.starts_at ? `<p>${icon('clock', 18)}${hour(party.starts_at)}</p>` : ''}
    <p>${icon('pin', 18)}${party.cancelled ? 'Soirée annulée' : placeHtml(data, party)}</p>
    <div class="faces"><span class="pile">${coming.map((p) => `<i>${avatar(p, coming.length > 8 ? 46 : 54)}</i>`).join('')}</span><span class="total">${count(headcount(data, party.id))}</span></div>
    <span class="button primary">Voir la soirée${icon('next')}</span>
  </a>`;
}

export function home(data: Data, me: Profile): string {
  const next = fridays(1)[0]!;
  const upcoming = data.parties.filter((p) => !p.day || p.day >= today()).sort((a, b) => (a.day ?? '9999').localeCompare(b.day ?? '9999') || (a.starts_at ?? '').localeCompare(b.starts_at ?? ''));
  const featured = upcoming.find((p) => !p.cancelled) ?? upcoming[0];
  const others = upcoming.filter((p) => p.id !== featured?.id);
  return `${top(me, 'VendredApp', false, true)}
    ${featured ? hero(data, featured) : `<button class="hero" data-action="create" data-day="${next}">
      <h2>${label(next)}</h2><span class="button primary">${icon('plus')}Créer la soirée</span></button>`}
    <button class="primary add" data-action="add">${icon('plus')}Ajouter une soirée</button>
    ${others.length ? `<h3>À venir</h3>${others.map((p) => row(data, p, true)).join('')}` : ''}
    <a class="past${others.length ? ' tail' : ''}" href="#/archives">Voir les précédents${icon('next', 14)}</a>
    <div class="pair"><a class="button places" href="#/lieux">${icon('house')}Gérer les lieux</a>
    <a class="button debates" href="#/debats">${icon('debate')}Débats en cours</a></div>`;
}

export function debates(me: Profile, body: string, one: boolean): string {
  return `${top(me, one ? 'Débat' : 'Débats', one ? '#/debats' : true)}${body}`;
}

export function archives(data: Data, me: Profile): string {
  const past = data.parties.filter((p) => p.day && p.day < today()).reverse();
  return `${top(me, 'Soirées précédentes', true)}${past.map((p) => row(data, p)).join('') || '<p class="empty">Aucune soirée passée.</p>'}`;
}

function quantity(item: Item): string {
  if (!item.qty) return '';
  const unit = item.unit ? UNIT_NAMES[item.unit] : '';
  return esc(`${item.qty} ${unit}`.trim());
}

function itemRow(data: Data, item: Item): string {
  const who = byId(data, item.profile_id);
  return `<li class="row" data-action="edit-item" data-id="${item.id}" role="button" tabindex="0" aria-label="Modifier ${esc(item.name)}"${who ? ' data-owned' : ''}>
    <span class="what"><strong>${esc(item.name)}</strong>${item.note ? `<small class="note">${esc(item.note)}</small>` : ''}</span>
    <span class="side">
      ${quantity(item) ? `<span class="tag">${quantity(item)}</span>` : ''}
      ${who ? `<span class="owner" style="--c:${esc(who.color)};color:${on(who.color)}" title="${esc(who.name)}">${esc(nickname(who.icon) || [...who.name].slice(0, 4).join(''))}</span>`
        : `<button class="take" data-action="take" data-id="${item.id}">${icon('hand', 16)}Je m'en occupe</button>`}
    </span>
  </li>`;
}

const ANSWERS: [Status, string, IconName][] = [['yes', 'Je viens', 'check'], ['maybe', 'Peut-être', 'maybe'], ['no', 'Nope', 'close']];

function fact(glyph: keyof typeof FACT_ART, name: string, value: string, empty: string): string {
  return `<li><span class="sticker">${FACT_ART[glyph]}</span><div><small>${name}</small>${value ? `<strong>${value}</strong>` : `<em>${empty}</em>`}</div></li>`;
}

export type Tab = 'infos' | 'menu' | 'guests' | 'photos';

const TABS: [Tab, string][] = [['infos', 'Infos'], ['menu', 'Menu'], ['guests', 'Participants'], ['photos', 'Photos']];

// la part se croque de la pointe vers la croûte : il reste toujours un seul morceau, de plus en plus petit
// chaque valeur est le haut de la morsure ; tout ce qui est dessous est mangé, avec un bord en traces de dents
const BITES = [92, 78, 65, 54, 44, 34];
const teeth = (top: number) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<circle cx="${4 + i * 16}" cy="${top + 11 + (i % 2) * 3}" r="11"/>`).join('')
  + `<rect x="-10" y="${top + 14}" width="140" height="120"/>`;
const PIZZA = `<svg class="pizza" viewBox="0 0 120 120" width="120" height="120">
  <mask id="bites" maskUnits="userSpaceOnUse" x="-10" y="-10" width="140" height="140"><rect x="-10" y="-10" width="140" height="140" fill="#fff"/>${BITES.map((b) => `<g class="bite" fill="#000">${teeth(b)}</g>`).join('')}</mask>
  <g class="slice" mask="url(#bites)" stroke="#170f33" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M14 40 Q60 6 106 40 L60 112 Z" fill="#ffcf24"/><path d="M14 40 Q60 6 106 40" fill="none" stroke-width="12" stroke="#d98a1c"/><path d="M14 40 Q60 6 106 40" fill="none"/><circle cx="48" cy="52" r="9" fill="#ff5533"/><circle cx="72" cy="58" r="8" fill="#ff5533"/><circle cx="60" cy="82" r="7" fill="#ff5533"/></g></svg>`;

const mug = (x: number, rotate: number) => `<g transform="translate(${x} 40) rotate(${rotate} 40 70)" stroke="#170f33" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M70 40 h18 a8 8 0 0 1 8 8 v28 a8 8 0 0 1 -8 8 h-18" fill="none" stroke-width="7"/><path d="M12 36 h58 v76 a6 6 0 0 1 -6 6 h-46 a6 6 0 0 1 -6 -6 z" fill="#ffcf24"/><path d="M12 36 h58 v18 h-58 z" fill="#fffaf0"/><circle cx="22" cy="30" r="14" fill="#fffaf0"/><circle cx="42" cy="24" r="16" fill="#fffaf0"/><circle cx="62" cy="30" r="14" fill="#fffaf0"/><path d="M26 66 v34 M44 66 v34 M60 66 v34" fill="none" stroke-width="4" stroke="#d98a1c"/></g>`;
// mousse qui gicle au choc : [dx, dy, rayon]
const FOAM = ([[-52, -30, 7], [-34, -52, 9], [-14, -66, 6], [4, -48, 11], [18, -70, 7], [34, -46, 8], [52, -28, 6], [-22, -26, 8], [24, -22, 9], [-44, -6, 5], [46, -4, 5]] as const)
  .map(([x, y, r]) => `<circle cx="96" cy="48" r="${r}" style="--dx:${x}px;--dy:${y}px"/>`).join('');
// éclats au 5e choc : [dx, dy, rotation, forme, couleur]
const SHARDS = ([
  [-70, -62, -220, 'M-13 -9 L12 -4 L-4 14 z', '#ffcf24'], [-92, -18, 160, 'M-10 -14 L11 -6 L3 13 L-9 6 z', '#fffaf0'], [-48, -96, 300, 'M-8 -12 L10 4 L-10 9 z', '#ffcf24'],
  [-14, -112, -180, 'M-12 -6 L12 -10 L4 11 z', '#fffaf0'], [22, -100, 240, 'M-9 -13 L13 -2 L-6 12 z', '#ffcf24'], [62, -78, -300, 'M-14 -4 L8 -11 L10 10 z', '#fffaf0'],
  [58, -20, 200, 'M-9 -10 L11 -7 L1 13 z', '#ffcf24'], [-58, 14, -140, 'M-11 -5 L9 -9 L5 10 z', '#ffcf24'], [34, -48, 420, 'M-6 -16 h7 a12 12 0 0 1 0 28 h-7 v-7 h6 a5 5 0 0 0 0 -14 h-6 z', '#fffaf0'],
  [-34, -40, -380, 'M-12 -8 L10 -11 L12 8 L-7 12 z', '#ffcf24'], [6, -68, 340, 'M-7 -11 L9 -3 L-5 10 z', '#fffaf0'], [-104, -58, -260, 'M-8 -7 L10 -2 L-3 10 z', '#ffcf24'],
] as const).map(([x, y, r, d, fill]) => `<path d="${d}" fill="${fill}" style="--dx:${x}px;--dy:${y}px;--r:${r}deg"/>`).join('');
const BEERS = `<svg class="beers" viewBox="0 0 200 160" width="170" height="136"><rect class="hit" x="12" y="14" width="188" height="146" fill="transparent"/><g class="mug-l">${mug(0, -10)}</g><g class="mug-r">${mug(70, 8)}</g><g class="foam" fill="#fff" stroke="#170f33" stroke-width="3">${FOAM}</g><g class="shards" transform="translate(96 74)" stroke="#170f33" stroke-width="4" stroke-linejoin="round">${SHARDS}</g></svg>`;

/** Tant que le jour n'est pas choisi : chacun coche les dates qui lui vont, puis on en garde une. */
function poll(data: Data, me: Profile, party: Party): string {
  const days = (data.dates ?? []).filter((d) => d.party_id === party.id);
  if (!days.length) return '<p class="hint">Propose des dates avec « Modifier ».</p>';
  return `<ul class="poll">${days.map(({ day }) => {
    const votes = (data.dateVotes ?? []).filter((v) => v.party_id === party.id && v.day === day);
    const mine = votes.find((v) => v.profile_id === me.id);
    const answer = (yes: boolean, text: string, glyph: IconName) => {
      const on = !!mine && (mine.yes !== false) === yes;
      return `<button class="${yes ? 'yes' : 'no'}${on ? ' on' : ''}" data-action="vote-date" data-day="${day}" data-yes="${yes ? 1 : 0}" aria-pressed="${on}">${icon(glyph, 16)}${text}</button>`;
    };
    const who = (yes: boolean, text: string, glyph: IconName) => {
      const faces = votes.filter((v) => (v.yes !== false) === yes).flatMap((v) => byId(data, v.profile_id) ?? []);
      return faces.length ? `<span class="voters ${yes ? 'yes' : 'no'}" aria-label="${text}">${icon(glyph, 16)}${faces.map((p) => avatar(p, 30)).join('')}</span>` : '';
    };
    return `<li><strong>${label(day)}</strong>
      ${who(true, 'Peuvent venir', 'check')}${who(false, 'Ne peuvent pas', 'close')}
      ${answer(true, 'Je peux', 'check')}
      ${answer(false, 'Je peux pas', 'close')}
      <button class="pick" data-action="pick-date" data-day="${day}">${icon('calendar', 16)}Choisir ce jour</button></li>`;
  }).join('')}</ul>`;
}

export function party(data: Data, me: Profile, current: Party, tab: Tab, editing: boolean, shots = ''): string {
  const place = data.places.find((p) => p.id === current.place_id);
  const answers = data.rsvps.filter((r) => r.party_id === current.id);
  const mine = answers.find((r) => r.profile_id === me.id);
  const items = data.items.filter((i) => i.party_id === current.id);
  const groups = ANSWERS.map(([status, text, glyph]) => ({
    status, glyph, title: status === 'yes' ? 'Participants' : text,
    people: answers.filter((r) => r.status === status).flatMap((r) => byId(data, r.profile_id) ?? []),
  }));
  const person = (p: Profile, status: Status, glyph: IconName) => `<li>${avatar(p, 42)}<strong>${esc(p.name)}</strong>${p.id === me.id
    ? `<small>moi</small><span class="mark ${status}">${icon(glyph, 28)}</span>` : ''}</li>`;
  const reply = ANSWERS.find(([s]) => s === mine?.status);
  const panels: Record<Tab, string> = {
    photos: shots,
    infos: `<section class="card ticket">
        <header><h2>${placeHtml(data, current)}</h2></header>
        <hr class="tear">
        <ul class="facts">
          ${fact('calendar', 'Date', current.day ? label(current.day) : '', 'Jour à décider')}
          ${fact('pin', 'Adresse', place?.address
            ? `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.address)}" target="_blank" rel="noopener">${esc(place.address)}</a>`
            : '', 'Pas d\'adresse')}
          ${fact('clock', 'Heure', current.starts_at ? hour(current.starts_at) : '', 'Heure à préciser')}
          ${place?.notes ? fact('info', 'Infos du lieu', esc(place.notes), '') : ''}
          ${current.note ? fact('edit', 'Note', `<span class="note">${esc(current.note)}</span>`, '') : ''}
        </ul>
        ${current.day ? '' : poll(data, me, current)}
        <div class="tools">
          <button data-action="edit-party">${icon('edit', 15)}Modifier</button>
          <button data-action="share">${icon('share', 15)}Partager</button>
        </div>
      </section>`,
    // deux colonnes indépendantes : chaque carte suit celle du dessus, sans trou
    menu: `<div class="menugrid">${[['apero', 'plats'], ['boissons', 'desserts'], ['autre']].map((keys) => `<div class="col">${CATEGORIES.filter(([key]) => keys.includes(key)).map(([key, text, glyph]) => `<section class="card menu ${key}">
        <header><h4>${icon(glyph)}${text}</h4><button class="round" data-action="add-item" data-category="${key}" aria-label="Ajouter dans ${text}">${icon('plus', 18)}</button></header>
        <ul>${items.filter((i) => i.category === key).map((i) => itemRow(data, i)).join('')}</ul>
      </section>`).join('')}</div>`).join('')}</div>`,
    guests: `<section class="card reply">
        <div class="reply-line"><strong>Ma réponse</strong>${reply && !editing
          ? `<button class="pill ${reply[0]}" data-action="reanswer" aria-label="Changer ma réponse">${icon(reply[2], 18)}${reply[1]}<i></i></button>`
          : ''}</div>
        ${reply && !editing ? '' : `<div class="answers">${ANSWERS.map(([status, text, glyph]) =>
          `<button data-action="answer" data-status="${status}" class="${mine?.status === status ? `on ${status}` : ''}" aria-pressed="${mine?.status === status}">${icon(glyph)}${text}</button>`).join('')}</div>`}
      </section>
      <section class="card people">
        ${groups.filter((g) => g.status === 'yes' || g.people.length).map((g) => `<header><h3>${g.title}</h3><b>${g.people.length}</b></header>
          ${g.people.length ? `<ul>${g.people.map((p) => person(p, g.status, g.glyph)).join('')}</ul>` : '<p><small>Personne pour le moment</small></p>'}`).join('')}
      </section>`,
  };
  return `${top(me, heading(current), true, true)}
    ${current.cancelled ? '<p class="banner">Soirée annulée</p>' : ''}
    <nav class="tabs" role="tablist">${TABS.map(([key, text]) =>
      `<button role="tab" data-action="tab" data-tab="${key}" aria-selected="${key === tab}" class="${key === tab ? 'on' : ''}">${TAB_ART[key]}${text}${key === 'guests' ? `<b>${headcount(data, current.id)}</b>` : ''}</button>`).join('')}</nav>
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


export function account(me: Profile): string {
  const stat = (key: string, text: string) => `<div class="card stat ${key}"><strong data-stat="${key}">…</strong><small>${text}</small></div>`;
  return `<nav class="top"><a class="round" href="#/" aria-label="Retour">${icon('back')}</a>
      <div><a class="round" href="#/reglages" aria-label="Paramètres">${icon('settings')}</a>
      <button class="round logout" data-action="logout" aria-label="Se déconnecter">${icon('out')}</button></div></nav>
    <div class="showcase">${avatar(me, 170)}<button class="round" data-action="edit-profile" aria-label="Personnaliser ma tête">${icon('edit', 18)}</button></div>
    <h1 class="myname">${esc(me.name)}</h1>
    <div class="stats">${stat('parties', 'soirées')}${stat('dishes', 'plats apportés')}</div>
    <button class="card mine succes" data-action="badges"><span class="head"><strong>Mes succès</strong><b class="badge">…</b></span><span class="medals"></span></button>
    <button class="card row mine" data-action="classics"><span class="lead"><span class="bubble">${icon('star', 24)}</span><strong>Mes classiques</strong></span>${icon('next', 24)}</button>
    <button class="ugly" data-action="chaos">clique<br>pas</button>`;
}

function toggle(kind: Kind, glyph: IconName, title: string, text: string): string {
  return `<button class="setting" role="switch" data-action="notify" data-kind="${kind}" aria-checked="${pushOn(kind)}">
        <span class="bubble">${icon(glyph, 22)}</span>
        <span class="text"><strong>${title}</strong><small>${text}</small></span>
        <span class="switch" aria-hidden="true"><i>${icon('check', 14)}</i></span>
      </button>`;
}

export function settings(): string {
  return `<nav class="top"><a class="round" href="#/profil" aria-label="Retour">${icon('back')}</a><h1>Paramètres</h1></nav>
    <section class="card settings">
      <h2>Notifications</h2>
      ${toggle('parties', 'bell', 'Nouvelles soirées', 'Sois prévenu dès qu’une soirée est créée')}
      ${toggle('photos', 'image', 'Nouvelles photos', 'Pour les soirées où tu viens')}
    </section>`;
}

export const musicGlyph = () => icon(musicMuted() ? 'mute' : 'sound');

export function profiles(data: Data, me: Profile | undefined): string {
  return `<nav class="top">${me ? `<a class="round" href="#/" aria-label="Retour">${icon('back')}</a>` : ''}<h1>Qui es-tu ?</h1></nav>
    <div class="grid">${data.profiles.map((p) => `<button class="${p.id === me?.id ? 'on' : ''}" data-action="choose" data-id="${p.id}">${avatar(p, 56)}<span>${esc(p.name)}</span></button>`).join('')}</div>
    <button class="primary" data-action="add-profile">${icon('plus')}Nouveau profil</button>`;
}

// accessoires rangés par catégorie, une seule affichée à la fois
const GROUPS: [string, string, string[]][] = [['chapeaux', 'Chapeaux', ['tete']], ['visage', 'Visage', ['yeux', 'bouche']], ['cheveux', 'Cheveux', ['cheveux']], ['style', 'Accessoires', ['cou', 'oreilles']], ['humeur', 'Expressions', []]];

export function profileFields(current: Profile | undefined): string {
  const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)]!;
  const look = parseRobot(current?.icon ?? '') ?? { eyes: pick(EYES), wears: [pick(Object.keys(ACCESSORIES))] };
  const head = current?.color ?? pick(HEADS);
  return `<div class="maker">
    <div class="preview">${robot(look, head, 118)}</div>
    <input type="hidden" name="icon" value="${encodeRobot(look)}">
    <div class="names"><label>Prénom<input name="name" maxlength="24" required autocomplete="off" value="${esc(current?.name ?? '')}"></label>
    <label>Surnom<input name="nick" maxlength="4" autocomplete="off" value="${esc(nickname(current?.icon ?? ''))}"></label></div>
    <input type="hidden" name="color" value="${head}"><input type="hidden" name="eyes" value="${look.eyes}"><input type="hidden" name="hair" value="${look.hair ?? HAIR}">
    <div class="colors">${colorButton('color', 'Tête', head)}${colorButton('eyes', 'Yeux', look.eyes)}${colorButton('hair', 'Cheveux', look.hair ?? HAIR)}</div>
    ${colorBox()}
    <div class="cats" role="radiogroup" aria-label="Accessoires">${GROUPS.map(([key, text], i) =>
      `<label class="cat-${key}"><input type="radio" name="cat" value="${key}"${i ? '' : ' checked'}><span>${CAT_ART[key as keyof typeof CAT_ART]}${text}</span></label>`).join('')}</div>
    <fieldset class="picks wears group-humeur" aria-label="Expressions">${Object.entries(MOODS).map(([id, m]) =>
      `<label><input type="radio" name="mood" value="${id}" aria-label="${m.label}"${(look.mood ?? 'content') === id ? ' checked' : ''}><span title="${m.label}">${robot({ eyes: look.eyes, wears: [], mood: id }, '#fffaf0', 46)}</span></label>`).join('')}</fieldset>
    ${GROUPS.filter(([key]) => key !== 'humeur').map(([key, , slots]) => `<fieldset class="picks wears group-${key}" aria-label="Accessoires">${Object.entries(ACCESSORIES).filter(([, a]) => slots.includes(a.slot)).map(([id, a]) =>
      `<label><input type="checkbox" name="wear" value="${id}" data-slot="${a.slot}" aria-label="${a.label}"${look.wears.includes(id) ? ' checked' : ''}><span title="${a.label}">${robot({ eyes: look.eyes, wears: [id] }, '#fffaf0', 46)}</span></label>`).join('')}</fieldset>`).join('')}
  </div>`;
}

// l'aperçu suit chaque choix ; un seul accessoire par emplacement (tête, yeux, bouche…)
function refresh(maker: Element): void {
  const value = (name: string) => maker.querySelector<HTMLInputElement>(`input[name="${name}"]`)!.value;
  const wears = [...maker.querySelectorAll<HTMLInputElement>('input[name="wear"]:checked')].map((i) => i.value);
  const look = { eyes: value('eyes'), wears, mood: maker.querySelector<HTMLInputElement>('input[name="mood"]:checked')!.value, hair: value('hair') };
  maker.querySelector<HTMLInputElement>('input[name="icon"]')!.value = encodeRobot(look);
  maker.querySelector('.preview')!.innerHTML = robot(look, value('color'), 118);
  maker.querySelector('.mini')!.innerHTML = robot(look, value('color'), 84);
  maker.querySelectorAll<HTMLInputElement>('input[name="mood"], input[name="wear"]').forEach((i) => {
    const sample = i.name === 'mood' ? { wears: [], mood: i.value } : { wears: [i.value] };
    i.nextElementSibling!.innerHTML = robot({ ...sample, eyes: look.eyes, hair: look.hair }, '#fffaf0', 46);
  });
  maker.dispatchEvent(new Event('look', { bubbles: true }));
}
onColor(refresh);
document.addEventListener('change', (e) => {
  const input = e.target as HTMLInputElement;
  const maker = input.closest?.('.maker');
  if (!maker) return;
  if (input.name === 'wear' && input.checked) {
    maker.querySelectorAll<HTMLInputElement>(`[data-slot="${input.dataset.slot}"]`).forEach((other) => { other.checked = other === input; });
    // cette moustache et cette coupe ne se combinent pas
    const clash = { charlot: 'plaque', plaque: 'charlot' }[input.value];
    if (clash) maker.querySelector<HTMLInputElement>(`input[name="wear"][value="${clash}"]`)!.checked = false;
  }
  refresh(maker);
});
