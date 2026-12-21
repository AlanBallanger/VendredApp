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

export function placeForm(data: Data, current: Place | undefined, done: () => Promise<void>): void {
  sheet({
    title: current ? 'Modifier le lieu' : 'Nouveau lieu',
    body: `<label>Chez qui<select name="owner">${options([['', 'Personne en particulier'], ...people(data)], current?.owner_id ?? '')}</select></label>
      <label>Nom du lieu<input name="name" maxlength="40" placeholder="Rempli tout seul chez quelqu'un" value="${esc(current?.name ?? '')}"></label>
      <label>Adresse<input name="address" maxlength="200" value="${esc(current?.address ?? '')}"></label>
      <label>Infos utiles<textarea name="notes" maxlength="300" placeholder="Code, étage, parking">${esc(current?.notes ?? '')}</textarea></label>`,
    submit: 'Enregistrer',
    save: async (form) => {
      const owner = data.profiles.find((p) => p.id === text(form, 'owner'));
      const name = text(form, 'name') || (owner ? `Chez ${owner.name}` : '');
      if (!name) throw new Error('Il manque le nom du lieu');
      const row = { name, address: text(form, 'address'), notes: text(form, 'notes'), owner_id: owner?.id ?? null };
      if (current) await db.update('places', current.id, row);
      else await db.insert('places', row);
      await done();
    },
    danger: current && { label: 'Supprimer le lieu', confirm: `Supprimer « ${current.name} » ?`, run: async () => { await db.remove('places', current.id); await done(); } },
  });
}

export function partyForm(data: Data, current: Party, done: () => Promise<void>): void {
  const dialog = sheet({
    title: 'Modifier la soirée',
    body: `<label>Date<input type="date" name="day" required value="${current.day}"></label>
      <label>Heure<input type="time" name="starts_at" value="${current.starts_at?.slice(0, 5) ?? ''}"></label>
      <label>Lieu<select name="place">${options([['', 'À décider'], ...data.places.map((p): [string, string] => [p.id, p.name]), ['manual', 'Autre, à préciser']], current.place_id ?? (current.place_text ? 'manual' : ''))}</select></label>
      <label data-manual>Préciser le lieu<input name="place_text" maxlength="80" value="${esc(current.place_text)}"></label>
      <label>Hôte<select name="host">${options([['', 'À décider'], ...people(data)], current.host_id ?? '')}</select></label>
      <label>Petit mot<textarea name="note" maxlength="300">${esc(current.note)}</textarea></label>
      <button type="button" data-cancel>${icon(current.cancelled ? 'check' : 'close')}${current.cancelled ? 'Rétablir la soirée' : 'Annuler la soirée'}</button>`,
    submit: 'Enregistrer',
    save: async (form) => {
      const place = text(form, 'place');
      await db.update('parties', current.id, {
        day: text(form, 'day'),
        starts_at: optional(form, 'starts_at'),
        place_id: place && place !== 'manual' ? place : null,
        place_text: place === 'manual' ? text(form, 'place_text') : '',
        host_id: optional(form, 'host'),
        note: text(form, 'note'),
      });
      await done();
    },
    danger: { label: 'Supprimer la soirée', confirm: 'Supprimer définitivement cette soirée et son menu ?', run: async () => { await db.remove('parties', current.id); location.hash = '#/'; } },
  });
  const select = dialog.querySelector<HTMLSelectElement>('[name=place]')!;
  const field = dialog.querySelector<HTMLElement>('[data-manual]')!;
  const toggle = () => { field.hidden = select.value !== 'manual'; };
  toggle();
  select.addEventListener('change', () => {
    toggle();
    const owner = data.places.find((p) => p.id === select.value)?.owner_id;
    if (owner) dialog.querySelector<HTMLSelectElement>('[name=host]')!.value = owner;
  });
  dialog.querySelector('[data-cancel]')!.addEventListener('click', () => {
    db.update('parties', current.id, { cancelled: !current.cancelled }).then(() => { dialog.remove(); return done(); }).catch(fail);
  });
}

export function itemForm(data: Data, partyId: string, start: Partial<Item>, done: () => Promise<void>): void {
  const id = start.id;
  sheet({
    title: id ? 'Modifier' : 'Ajouter au menu',
    body: `<label>Quoi<input name="name" maxlength="60" required autocomplete="off" value="${esc(start.name ?? '')}"></label>
      <label>Catégorie<select name="category">${options(CATEGORIES.map(([key, name]): [string, string] => [key, name]), start.category ?? 'autre')}</select></label>
      <label>Qui s'en occupe<select name="who">${options([['', 'À prendre'], ...people(data)], start.profile_id ?? '')}</select></label>
      <div class="pair"><label>Quantité<input type="number" name="qty" min="0" step="any" inputmode="decimal" value="${start.qty ?? ''}"></label>
      <label>Unité<select name="unit">${options(UNITS, start.unit ?? 'personnes')}</select></label></div>
      <div class="pair"><label>Prix de<input type="number" name="min" min="0" step="any" inputmode="decimal" placeholder="facultatif" value="${start.price_min ?? ''}"></label>
      <label>à<input type="number" name="max" min="0" step="any" inputmode="decimal" placeholder="facultatif" value="${start.price_max ?? ''}"></label></div>`,
    submit: id ? 'Enregistrer' : 'Ajouter',
    save: async (form) => {
      const min = amount(form, 'min');
      const max = amount(form, 'max');
      const qty = amount(form, 'qty') || null;
      if (!text(form, 'name')) throw new Error('Il manque le nom');
      if (min !== null && max !== null && min > max) throw new Error('La fourchette de prix est inversée');
      const row = {
        party_id: partyId, name: text(form, 'name'), category: text(form, 'category'), profile_id: optional(form, 'who'),
        qty, unit: qty === null ? null : text(form, 'unit'), price_min: min, price_max: max,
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
