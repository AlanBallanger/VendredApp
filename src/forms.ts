import * as db from './db';
import type { Data, Item, Party, Place, Profile } from './db';
import { fridays, label, today } from './dates';
import { icon } from './icons';
import { esc, fail, options, sheet } from './ui';
import { CATEGORIES, UNITS, profileFields } from './views';

const text = (form: FormData, key: string) => String(form.get(key) ?? '').trim();
const optional = (form: FormData, key: string) => text(form, key) || null;
const amount = (form: FormData, key: string) => (text(form, key) ? Number(text(form, key)) : null);
const people = (data: Data): [string, string][] => data.profiles.map((p) => [p.id, p.name]);

export function profileForm(current: Profile | undefined, done: (id: string) => Promise<void>): void {
  sheet({
    title: current ? 'Mon profil' : 'Nouveau profil',
    body: profileFields(current),
    submit: 'Valider',
    save: async (form) => {
      const row = { name: text(form, 'name'), icon: text(form, 'icon'), color: text(form, 'color') };
      if (!row.name) throw new Error('Il manque un prénom');
      if (current) await db.update('profiles', current.id, row);
      await done(current?.id ?? await db.insert('profiles', row));
    },
  });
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

const homeOf = (data: Data, profileId: string) => data.places.find((p) => p.owner_id === profileId);

function whereValue(data: Data, party: Party): string {
  const place = data.places.find((p) => p.id === party.place_id);
  if (place) return place.owner_id && homeOf(data, place.owner_id)?.id === place.id ? `p:${place.owner_id}` : `l:${place.id}`;
  if (party.place_text) {
    const person = data.profiles.find((p) => party.place_text === `Chez ${p.name}`);
    return person ? `p:${person.id}` : 'manual';
  }
  return party.host_id ? `p:${party.host_id}` : '';
}

function whereOptions(data: Data, selected: string): string {
  const homes = data.profiles.map((p): [string, string] => [`p:${p.id}`, `Chez ${p.name}`]);
  const others = data.places.filter((p) => !p.owner_id || homeOf(data, p.owner_id)?.id !== p.id).map((p): [string, string] => [`l:${p.id}`, p.name]);
  return `${options([['', 'À décider']], selected)}
    <optgroup label="Chez quelqu'un">${options(homes, selected)}</optgroup>
    ${others.length ? `<optgroup label="Lieux enregistrés">${options(others, selected)}</optgroup>` : ''}
    ${options([['manual', 'Autre, à préciser']], selected)}`;
}

async function resolveWhere(data: Data, form: FormData): Promise<{ place_id: string | null; place_text: string }> {
  const [kind, id] = text(form, 'place').split(':');
  if (kind === 'l') return { place_id: id!, place_text: '' };
  if (kind === 'manual') return { place_id: null, place_text: text(form, 'place_text') };
  const person = data.profiles.find((p) => p.id === id);
  if (kind !== 'p' || !person) return { place_id: null, place_text: '' };
  const home = homeOf(data, person.id);
  if (home) return { place_id: home.id, place_text: '' };
  const name = `Chez ${person.name}`;
  const address = text(form, 'address');
  if (!address) return { place_id: null, place_text: name };
  return { place_id: await db.insert('places', { name, address, owner_id: person.id }), place_text: '' };
}

function whereFields(data: Data, current: Party): string {
  return `<label>Où ça se passe<select name="place">${whereOptions(data, whereValue(data, current))}</select></label>
      <label data-manual>Préciser le lieu<input name="place_text" maxlength="80" value="${esc(current.place_text)}"></label>
      <label data-address>Adresse, gardée pour la prochaine fois<input name="address" maxlength="200" placeholder="facultatif"></label>`;
}

function wireWhere(data: Data, dialog: HTMLDialogElement, onOwner: (owner: string) => void): void {
  const select = dialog.querySelector<HTMLSelectElement>('[name=place]')!;
  const manual = dialog.querySelector<HTMLElement>('[data-manual]')!;
  const address = dialog.querySelector<HTMLElement>('[data-address]')!;
  const person = () => (select.value.startsWith('p:') ? select.value.slice(2) : '');
  const toggle = () => {
    manual.hidden = select.value !== 'manual';
    address.hidden = !person() || Boolean(homeOf(data, person()));
  };
  toggle();
  select.addEventListener('change', () => {
    toggle();
    const owner = person() || data.places.find((p) => `l:${p.id}` === select.value)?.owner_id;
    if (owner) onOwner(owner);
  });
}

export function whereForm(data: Data, current: Party, done: () => Promise<void>): void {
  let host = current.host_id;
  const dialog = sheet({
    title: 'Où ça se passe ?',
    body: whereFields(data, current),
    submit: 'Valider',
    save: async (form) => {
      await db.update('parties', current.id, { ...await resolveWhere(data, form), host_id: text(form, 'place') ? host : null });
      await done();
    },
  });
  wireWhere(data, dialog, (owner) => { host = owner; });
}

export function partyForm(data: Data, current: Party, done: () => Promise<void>): void {
  const dialog = sheet({
    title: 'Modifier la soirée',
    body: `<label>Date<input type="date" name="day" required value="${current.day}"></label>
      <label>Heure<input type="time" name="starts_at" value="${current.starts_at?.slice(0, 5) ?? ''}"></label>
      ${whereFields(data, current)}
      <label>Hôte<select name="host">${options([['', 'À décider'], ...people(data)], current.host_id ?? '')}</select></label>
      <label>Petit mot<textarea name="note" maxlength="300">${esc(current.note)}</textarea></label>
      <button type="button" data-cancel>${icon(current.cancelled ? 'check' : 'close')}${current.cancelled ? 'Rétablir la soirée' : 'Annuler la soirée'}</button>`,
    submit: 'Enregistrer',
    save: async (form) => {
      await db.update('parties', current.id, {
        day: text(form, 'day'),
        starts_at: optional(form, 'starts_at'),
        ...await resolveWhere(data, form),
        host_id: optional(form, 'host'),
        note: text(form, 'note'),
      });
      await done();
    },
    danger: { label: 'Supprimer la soirée', confirm: 'Supprimer définitivement cette soirée et son menu ?', run: async () => { await db.remove('parties', current.id); location.hash = '#/'; } },
  });
  wireWhere(data, dialog, (owner) => { dialog.querySelector<HTMLSelectElement>('[name=host]')!.value = owner; });
  dialog.querySelector('[data-cancel]')!.addEventListener('click', () => {
    db.update('parties', current.id, { cancelled: !current.cancelled }).then(() => { dialog.remove(); return done(); }).catch(fail);
  });
}

const RANGES: [string, string][] = [
  ['0:5', '0 à 5 €'], ['5:10', '5 à 10 €'], ['10:20', '10 à 20 €'], ['20:30', '20 à 30 €'],
  ['30:50', '30 à 50 €'], ['50:75', '50 à 75 €'], ['75:100', '75 à 100 €'], ['100:', '100 € et plus'],
];
const priceKey = (item: Partial<Item>) => (item.price_min == null && item.price_max == null ? '' : `${item.price_min ?? ''}:${item.price_max ?? ''}`);

function priceOptions(item: Partial<Item>): [string, string][] {
  const key = priceKey(item);
  const known = !key || RANGES.some(([value]) => value === key);
  return [['', 'Non précisé'], ...RANGES, ...(known ? [] : [[key, 'Prix déjà saisi'] as [string, string]])];
}

export function itemForm(data: Data, partyId: string, start: Partial<Item>, done: () => Promise<void>): void {
  const id = start.id;
  sheet({
    title: id ? 'Modifier' : 'Ajouter au menu',
    body: `<label>Quoi<input name="name" maxlength="60" required autocomplete="off" value="${esc(start.name ?? '')}"></label>
      ${id
        ? `<label>Catégorie<select name="category">${options(CATEGORIES.map(([key, name]): [string, string] => [key, name]), start.category ?? 'autre')}</select></label>
      <label>Qui s'en occupe<select name="who">${options([['', 'À prendre'], ...people(data)], start.profile_id ?? '')}</select></label>`
        : '<label class="check"><input type="checkbox" name="open">Je ne m\'en charge pas, à prendre par quelqu\'un</label>'}
      <div class="pair"><label>Quantité<input type="number" name="qty" min="0" step="any" inputmode="decimal" value="${start.qty ?? ''}"></label>
      <label>Unité<select name="unit">${options(UNITS, start.unit ?? 'personnes')}</select></label></div>
      <label>Prix, facultatif<select name="price">${options(priceOptions(start), priceKey(start))}</select></label>`,
    submit: id ? 'Enregistrer' : 'Ajouter',
    save: async (form) => {
      const [min, max] = text(form, 'price').split(':').map((v) => (v ? Number(v) : null));
      const qty = amount(form, 'qty') || null;
      if (!text(form, 'name')) throw new Error('Il manque le nom');
      const row = {
        party_id: partyId, name: text(form, 'name'),
        category: id ? text(form, 'category') : start.category,
        profile_id: id ? optional(form, 'who') : form.has('open') ? null : start.profile_id,
        qty, unit: qty === null ? null : text(form, 'unit'), price_min: min ?? null, price_max: max ?? null,
      };
      if (id) await db.update('items', id, row);
      else await db.insert('items', row);
      await done();
    },
    danger: id ? { label: 'Retirer du menu', confirm: `Retirer « ${start.name} » ?`, run: async () => { await db.remove('items', id); await done(); } } : undefined,
  });
}

export function fridayPicker(data: Data, create: (day: string) => Promise<void>): void {
  const dialog = sheet({
    title: 'Quel vendredi ?',
    body: `<div class="list">${fridays(12).map((day) => {
      const taken = data.parties.some((p) => p.day === day && !p.cancelled);
      return `<button type="button" data-day="${day}"${taken ? ' disabled' : ''}>${label(day)}${taken ? '<small>déjà créée</small>' : ''}</button>`;
    }).join('')}</div>`,
  });
  dialog.querySelectorAll<HTMLButtonElement>('[data-day]').forEach((button) => button.addEventListener('click', () => {
    button.disabled = true;
    create(button.dataset.day!).then(() => dialog.remove()).catch(fail);
  }));
}

export function dayPicker(create: (day: string) => Promise<void>): void {
  sheet({
    title: 'Quel jour ?',
    body: `<label>Date<input type="date" name="day" required min="${today()}"></label>`,
    submit: 'Créer la soirée',
    save: (form) => create(text(form, 'day')),
  });
}
