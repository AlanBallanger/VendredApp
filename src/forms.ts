import { BTN_ART } from './tabart';
import * as db from './db';
import { classics, forget, keep, rename, type Classic } from './classics';
import type { Category, Data, Item, Party, Place, Profile, Unit } from './db';
import { label, today } from './dates';
import { icon, type IconName } from './icons';
import { esc, fail, options, sheet, avatar } from './ui';
import { profileFields } from './views';
import { withNickname } from './robot';

const text = (form: FormData, key: string) => String(form.get(key) ?? '').trim();
const optional = (form: FormData, key: string) => text(form, key) || null;
const people = (data: Data): [string, string][] => data.profiles.map((p) => [p.id, p.name]);

// Profil existant : chaque changement est enregistré tout seul. Nouveau profil : il faut le valider.
export function profileForm(current: Profile | undefined, done: (id: string) => Promise<void>): void {
  const read = (form: FormData) => ({ name: text(form, 'name'), icon: withNickname(text(form, 'icon'), text(form, 'nick')), color: text(form, 'color') });
  const dialog = sheet({
    title: '',
    body: profileFields(current),
    submit: current ? undefined : 'Valider',
    save: current ? undefined : async (form) => {
      const row = read(form);
      if (!row.name) throw new Error('Il manque un prénom');
      await done(await db.insert('profiles', row));
    },
  });
  if (!current) return;
  const form = dialog.querySelector('form')!;
  let saved = JSON.stringify(read(new FormData(form)));
  let queue = Promise.resolve();
  let timer = 0;
  // le minuteur continue même si la fenêtre est fermée entre-temps
  const later = (e: Event) => {
    if ((e.target as HTMLInputElement).name === 'cat') return;
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      const row = read(new FormData(form));
      row.name ||= current.name; // prénom effacé : on garde l'ancien
      const next = JSON.stringify(row);
      if (next === saved) return;
      queue = queue.then(async () => {
        await db.update('profiles', current.id, row);
        saved = next;
        await done(current.id);
      }).catch(fail);
    }, 400);
  };
  for (const type of ['input', 'change', 'look']) dialog.addEventListener(type, later);
}

export function placeForm(current: Place | undefined, done: () => Promise<void>): void {
  sheet({
    title: current ? 'Modifier le lieu' : 'Nouveau lieu',
    body: `<label>Nom du lieu<input name="name" maxlength="40" required value="${esc(current?.name ?? '')}"></label>
      <label>Adresse<input name="address" maxlength="200" value="${esc(current?.address ?? '')}"></label>
      <label>Infos utiles<textarea name="notes" maxlength="300" placeholder="Code, étage, parking">${esc(current?.notes ?? '')}</textarea></label>`,
    submit: 'Enregistrer',
    save: async (form) => {
      const row = { name: text(form, 'name'), address: text(form, 'address'), notes: text(form, 'notes') };
      if (!row.name) throw new Error('Il manque le nom du lieu');
      if (current) await db.update('places', current.id, row);
      else await db.insert('places', row);
      await done();
    },
    danger: current && { label: 'Supprimer le lieu', confirm: `Supprimer « ${current.name} » ?`, run: async () => { await db.remove('places', current.id); await done(); } },
  });
}

function whereFields(data: Data, current: Party): string {
  const selected = current.place_id ?? (current.place_text ? 'manual' : '');
  const list: [string, string][] = [['', 'À décider'], ...data.places.map((p): [string, string] => [p.id, p.name]), ['manual', 'Autre']];
  return `<label>Lieu<select name="place">${options(list, selected)}</select></label>
      <label data-manual>Préciser le lieu<input name="place_text" maxlength="80" value="${esc(current.place_text)}"></label>`;
}

function resolveWhere(form: FormData): { place_id: string | null; place_text: string } {
  const place = text(form, 'place');
  if (place === 'manual') return { place_id: null, place_text: text(form, 'place_text') };
  return { place_id: place || null, place_text: '' };
}

function wireWhere(dialog: HTMLDialogElement): void {
  const select = dialog.querySelector<HTMLSelectElement>('[name=place]')!;
  const manual = dialog.querySelector<HTMLElement>('[data-manual]')!;
  const toggle = () => { manual.hidden = select.value !== 'manual'; };
  toggle();
  select.addEventListener('change', toggle);
}

/** Les colonnes et tables des dates n'existent qu'une fois dates.sql lancé. */
export function needDates(error: Error): never {
  if (/'yes' column/.test(error.message)) throw new Error('Relance dates.sql dans Supabase');
  throw /party_dates|null value in column "day"/.test(error.message) ? new Error('Lance d’abord dates.sql dans Supabase') : error;
}

export function partyForm(data: Data, current: Party, done: () => Promise<void>): void {
  const before = (data.dates ?? []).filter((d) => d.party_id === current.id).map((d) => d.day);
  const days = new Set(before);
  const dialog = sheet({
    title: 'Modifier la soirée',
    body: `<label>Titre<input name="title" maxlength="60" autocomplete="off" placeholder="Ex : Soirée raclette" value="${esc(current.title)}"></label>
      ${whereFields(data, current)}
      <div class="whenrow"><label>Date<input type="date" name="day" value="${current.day ?? ''}"></label>
      <label>Heure<input type="time" name="starts_at" value="${current.starts_at?.slice(0, 5) ?? ''}"></label></div>
      <div class="proposals"${current.day ? ' hidden' : ''}><strong>Dates proposées</strong>
        <ul></ul>
        <label>Proposer une date<input type="date" data-propose min="${today()}"></label></div>
      <label>Note<textarea name="note" maxlength="300">${esc(current.note)}</textarea></label>`,
    extra: `<button type="button" data-cancel>${icon(current.cancelled ? 'check' : 'close')}${current.cancelled ? 'Rétablir la soirée' : 'Annuler la soirée'}</button>`,
    submit: 'Enregistrer',
    save: async (form) => {
      const day = optional(form, 'day');
      if (!day) await db.proposeDates(current.id, [...days].filter((d) => !before.includes(d)), before.filter((d) => !days.has(d))).catch(needDates);
      await db.update('parties', current.id, {
        title: text(form, 'title'),
        day,
        starts_at: optional(form, 'starts_at'),
        ...resolveWhere(form),
        note: text(form, 'note'),
      }).catch(needDates);
      await done();
    },
    danger: { label: 'Supprimer la soirée', confirm: 'Supprimer définitivement cette soirée et son menu ?', run: async () => { await db.photos(current.id).then(db.removePhotos).catch(() => { /* photos pas encore activées */ }); await db.remove('parties', current.id); dispatchEvent(new CustomEvent('removed', { detail: current.id })); location.hash = '#/'; } },
  });
  wireWhere(dialog);
  const box = dialog.querySelector<HTMLElement>('.proposals')!;
  const chips = () => {
    box.querySelector('ul')!.innerHTML = [...days].sort().map((day) => `<li>${label(day)}<button type="button" data-drop-day="${day}" aria-label="Retirer ${label(day)}">${icon('close', 14)}</button></li>`).join('');
  };
  chips();
  box.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    if (!input.matches('[data-propose]') || !input.value) return;
    days.add(input.value);
    input.value = '';
    chips();
  });
  box.addEventListener('click', (e) => {
    const drop = (e.target as Element).closest<HTMLElement>('[data-drop-day]');
    if (!drop) return;
    days.delete(drop.dataset.dropDay!);
    chips();
  });
  const day = dialog.querySelector<HTMLInputElement>('[name=day]')!;
  day.addEventListener('input', () => { box.hidden = !!day.value; });
  dialog.querySelector('[data-cancel]')!.addEventListener('click', () => {
    db.update('parties', current.id, { cancelled: !current.cancelled }).then(() => { dialog.remove(); return done(); }).catch(fail);
  });
}

const UNIT_LOOK: Record<Unit, [IconName, string]> = {
  personnes: ['users', 'pers.'], bouteilles: ['wine', 'bout.'], grammes: ['weight', 'gr.'], pieces: ['box', 'pièces'],
};

function unitPicker(category: string, selected: Unit | null | undefined): string {
  const base: Unit[] = category === 'boissons' ? ['personnes', 'bouteilles'] : ['personnes', 'grammes'];
  const list = selected && !base.includes(selected) && category !== 'boissons' && selected !== 'bouteilles' ? [...base, selected] : base;
  const chosen = selected && list.includes(selected) ? selected : null;
  return list.map((unit) => `<label><input type="radio" name="unit" value="${unit}"${unit === chosen ? ' checked' : ''}><span>${icon(UNIT_LOOK[unit][0], 18)}${UNIT_LOOK[unit][1]}</span></label>`).join('');
}

const star = (name: string) => `<span class="fav"><button type="button" data-classic="${esc(name)}">${icon('star', 14)}${esc(name)}</button><button type="button" class="x" data-forget="${esc(name)}" aria-label="Retirer ${esc(name)} des classiques">${icon('close', 12)}</button></span>`;
const NO_CLASSIC = '<p class="hint">Rien ici pour l\'instant : coche « Garder dans mes classiques » en bas pour les retrouver.</p>';

// bouton qui ouvre les classiques de la catégorie dans une fenêtre par-dessus la fiche d'ajout
function classicsRow(category: string | undefined): string {
  const list = classics().filter((c) => c.category === category);
  return `<button type="button" class="classics" data-open-classics>${BTN_ART.classics}Mes classiques</button>
    <dialog class="picker"><header><h2>Mes classiques</h2><button type="button" class="round" data-close-picker aria-label="Fermer">${icon('close')}</button></header>
      ${list.length ? `<div class="fav-list">${list.map((c) => star(c.name)).join('')}</div>` : NO_CLASSIC}</dialog>`;
}

const SHELVES: [Category, string][] = [['apero', 'Apéro'], ['boissons', 'Boissons'], ['plats', 'Plats'], ['desserts', 'Desserts'], ['autre', 'Autre']];

export function classicsForm(): void {
  const kept = classics();
  const dialog = sheet({
    title: 'Mes classiques',
    // mêmes cases et mêmes couleurs que le menu d'une soirée
    body: `<div class="menugrid shelves">${SHELVES.map(([key, text]) => `<section class="card menu ${key}">
      <header><h4>${text}</h4><button type="button" class="round" data-add="${key}" aria-label="Ajouter un classique : ${text}">${icon('plus', 18)}</button></header>
      <ul>${kept.filter((c) => c.category === key).map((c) =>
        `<li class="fav-row"><button type="button" class="edit" data-edit="${key}" data-name="${esc(c.name)}" aria-label="Modifier ${esc(c.name)}"><strong>${esc(c.name)}</strong>${icon('edit', 14)}</button><button type="button" data-drop="${key}" data-name="${esc(c.name)}" aria-label="Retirer ${esc(c.name)}">${icon('close', 14)}</button></li>`).join('')}</ul>
    </section>`).join('')}</div>`,
  });
  dialog.addEventListener('click', (e) => {
    const add = (e.target as Element).closest<HTMLElement>('[data-add]');
    const drop = (e.target as Element).closest<HTMLElement>('[data-drop]');
    if (add) classicForm(add.dataset.add as Category, classicsForm);
    const edit = (e.target as Element).closest<HTMLElement>('[data-edit]');
    if (edit) {
      const found = kept.find((c) => c.category === edit.dataset.edit && c.name === edit.dataset.name);
      if (found) classicForm(found.category, classicsForm, found);
    }
    if (drop) {
      forget({ category: drop.dataset.drop as Category, name: drop.dataset.name! } as Classic);
      drop.closest('li')!.remove();
    }
  });
}

const ADD_TITLES: Record<string, string> = {
  apero: 'Ajouter des apéros', boissons: 'Ajouter des boissons', plats: 'Ajouter des plats',
  desserts: 'Ajouter des desserts', autre: 'Ajouter autre chose',
};

// exemples en grisé, adaptés à la rubrique
const EXAMPLES: Record<Category, string> = {
  apero: 'Chips&#10;Olives&#10;Saucisson',
  boissons: 'Jus de pomme&#10;Coca&#10;Bières',
  plats: 'Lasagnes&#10;Quiche&#10;Salade de riz',
  desserts: 'Tarte aux pommes&#10;Mousse au chocolat&#10;Glace',
  autre: 'Glaçons&#10;Serviettes&#10;Gobelets',
};

export function itemForm(data: Data, partyId: string, start: Partial<Item>, done: () => Promise<void>): void {
  const id = start.id;
  const dialog = sheet({
    title: id ? '' : (ADD_TITLES[start.category ?? 'autre'] ?? 'Ajouter au menu'),
    body: `${id
        ? `<label>Quoi<input name="name" maxlength="60" required autocomplete="off" value="${esc(start.name ?? '')}"></label>
      <label class="who-field"><select name="who" aria-label="Apporté par">${options([['', 'Personne pour l\'instant'], ...people(data)], start.profile_id ?? '')}</select></label>`
        : `<div class="units mode"><label><input type="radio" name="mode" value="bring" checked><span>${BTN_ART.bring}J'apporte</span></label><label><input type="radio" name="mode" value="ask"><span>${BTN_ART.ask}Je demande</span></label></div>
      ${classicsRow(start.category)}
      <label class="big">Quoi ?<textarea name="name" rows="2" required placeholder="${EXAMPLES[start.category ?? 'autre']}"></textarea><small class="hint">Un produit par ligne, ils seront ajoutés séparément</small></label>`}
      <details class="more"${id ? ' open' : ''}><summary>Détails<i aria-hidden="true"></i></summary>
        <div class="more-body">
        <div class="qtyrow"><label>Quantité<input name="qty" maxlength="40" autocomplete="off" value="${esc(start.qty ?? '')}"></label>
        <div class="units" data-units>${unitPicker(start.category ?? 'autre', start.unit)}</div></div>
        <label>Note<textarea name="note" maxlength="300" rows="2" placeholder="Ex : sans gluten">${esc(start.note ?? '')}</textarea></label>
        </div>
      </details>`,
    extra: `<div class="units keep"><label><input type="checkbox" name="keep"><span>${BTN_ART.keep}Garder dans mes classiques</span></label></div>`,
    submit: id ? 'Enregistrer' : 'Ajouter',
    submitArt: BTN_ART.check,
    faces: {
      who: (value, label) => {
        const p = data.profiles.find((x) => x.id === value);
        return `<span class="who-face">${p ? avatar(p, 40) : ''}<span><small>Apporté par</small><strong>${esc(p ? label : 'Personne pour l\'instant')}</strong></span></span>`;
      },
    },
    save: async (form) => {
      const qty = text(form, 'qty') || null;
      const names = id ? [text(form, 'name')] : text(form, 'name').split('\n').map((n) => n.trim()).filter(Boolean);
      if (!names.length || names.some((n) => !n || n.length > 60)) throw new Error('Il manque le nom ou il est trop long');
      const row = {
        party_id: partyId,
        category: start.category,
        profile_id: id ? optional(form, 'who') : text(form, 'mode') === 'ask' ? null : start.profile_id,
        qty, unit: form.has('unit') ? text(form, 'unit') : null, note: text(form, 'note'),
      };
      if (form.has('keep')) {
        for (const name of names) keep({ name, category: row.category as Classic['category'], qty: row.qty, unit: row.unit as Unit | null, price_min: null, price_max: null, note: row.note });
      }
      if (id) await db.update('items', id, { ...row, name: names[0] });
      else for (const name of names) await db.insert('items', { ...row, name });
      await done();
    },
    danger: id ? { label: 'Supprimer', confirm: `Retirer « ${start.name} » ?`, run: async () => { await db.remove('items', id); await done(); } } : undefined,
  });
  dialog.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const add = target.closest<HTMLElement>('[data-classic]');
    const drop = target.closest<HTMLElement>('[data-forget]');
    const pick = (name: string) => classics().find((c) => c.category === start.category && c.name === name);
    const picker = dialog.querySelector<HTMLDialogElement>('.picker');
    if (target.closest('[data-open-classics]')) { picker!.showModal(); return; }
    if (target === picker || target.closest('[data-close-picker]')) { picker!.close(); return; }
    if (drop) {
      const found = pick(drop.dataset.forget!);
      if (found) forget(found);
      drop.closest('.fav')!.remove();
      if (!picker!.querySelector('.fav')) picker!.querySelector('.fav-list')!.outerHTML = NO_CLASSIC;
      return;
    }
    if (!add) return;
    const found = pick(add.dataset.classic!);
    if (!found) return;
    picker!.close();
    const field = dialog.querySelector<HTMLTextAreaElement>('textarea[name=name]')!;
    const empty = !field.value.trim() && !dialog.querySelector<HTMLInputElement>('[name=qty]')!.value && !dialog.querySelector<HTMLTextAreaElement>('[name=note]')!.value;
    field.value = field.value.trim() ? `${field.value.trim()}\n${found.name}` : found.name;
    if (!empty) return;
    dialog.querySelector<HTMLInputElement>('[name=qty]')!.value = found.qty ?? '';
    dialog.querySelector<HTMLTextAreaElement>('[name=note]')!.value = found.note;
    dialog.querySelectorAll<HTMLInputElement>('[name=unit]').forEach((r) => { r.checked = r.value === found.unit; r.dataset.was = r.checked ? '1' : ''; });
    if (found.qty || found.note) dialog.querySelector<HTMLDetailsElement>('.more')!.open = true;
  });
  dialog.querySelector<HTMLSelectElement>('[name=category]')?.addEventListener('change', (e) => {
    const picked = dialog.querySelector<HTMLInputElement>('[name=unit]:checked')?.value as Unit | undefined;
    dialog.querySelector('[data-units]')!.innerHTML = unitPicker((e.target as HTMLSelectElement).value, picked);
  });
  dialog.addEventListener('click', (e) => {
    const input = e.target as HTMLInputElement;
    if (input.name === 'unit' && input.dataset.was === '1') { input.checked = false; delete input.dataset.was; return; }
    dialog.querySelectorAll<HTMLInputElement>('[name=unit]').forEach((r) => { r.dataset.was = r.checked ? '1' : ''; });
  });
  dialog.querySelectorAll<HTMLInputElement>('[name=unit]').forEach((r) => { r.dataset.was = r.checked ? '1' : ''; });
}

export function addSheet(data: Data, next: string, create: (day: string | null) => Promise<void>): void {
  const taken = data.parties.some((p) => p.day === next && !p.cancelled);
  const dialog = sheet({
    title: 'Ajouter une soirée',
    body: `<div class="list">
      <button type="button" data-next${taken ? ' disabled' : ''}>${icon('calendar', 20)}Vendredi prochain<small>${taken ? 'déjà créée' : label(next)}</small></button>
      <div class="halves"><button type="button" data-other>${icon('add_date', 20)}Autre jour</button>
      <button type="button" data-later>${icon('maybe', 20)}Jour à décider</button></div>
    </div>`,
  });
  dialog.querySelector<HTMLButtonElement>('[data-next]')!.addEventListener('click', (e) => {
    (e.currentTarget as HTMLButtonElement).disabled = true;
    create(next).then(() => dialog.remove()).catch(fail);
  });
  dialog.querySelector('[data-other]')!.addEventListener('click', () => dayPicker(create));
  dialog.querySelector<HTMLButtonElement>('[data-later]')!.addEventListener('click', (e) => {
    const button = e.currentTarget as HTMLButtonElement;
    button.disabled = true;
    create(null).then(() => dialog.remove()).catch((error) => { button.disabled = false; fail(error); });
  });
}

export function dayPicker(create: (day: string) => Promise<void>): void {
  sheet({
    title: 'Quel jour ?',
    body: `<label>Date<input type="date" name="day" required min="${today()}"></label>`,
    submit: 'Créer la soirée',
    save: (form) => create(text(form, 'day')),
  });
}

export function classicForm(category: Category, done: () => void, current?: Classic): void {
  const back = () => { setTimeout(done); }; // après la fermeture de cette fenêtre
  const dialog = sheet({
    title: current ? 'Modifier le classique' : 'Nouveau classique',
    body: `<label>Quoi ?<input name="name" maxlength="60" required autocomplete="off" placeholder="Ex : Chips" value="${esc(current?.name ?? '')}"></label>`,
    submit: current ? 'Enregistrer' : 'Ajouter',
    save: async (form) => {
      const name = text(form, 'name');
      if (!name) throw new Error('Il manque le nom');
      if (current) rename(current, name);
      else keep({ name, category, qty: null, unit: null, price_min: null, price_max: null, note: '' });
      back();
    },
    danger: current && { label: 'Supprimer', confirm: `Retirer « ${current.name} » ?`, run: async () => { forget(current); back(); } },
  });
  // fermée sans rien faire (croix, clic à côté, retour du téléphone) : on revient aussi à la liste
  dialog.querySelector('[data-close]')!.addEventListener('click', back);
  dialog.addEventListener('click', (e) => { if (e.target === dialog) back(); });
  dialog.addEventListener('cancel', back);
}
