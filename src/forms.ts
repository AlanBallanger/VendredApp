import * as db from './db';
import { classics, forget, keep, type Classic } from './classics';
import type { Category, Data, Item, Party, Place, Profile, Unit } from './db';
import { label, today } from './dates';
import { icon, type IconName } from './icons';
import { esc, fail, options, sheet, avatar } from './ui';
import { profileFields } from './views';

const text = (form: FormData, key: string) => String(form.get(key) ?? '').trim();
const optional = (form: FormData, key: string) => text(form, key) || null;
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

export function partyForm(data: Data, current: Party, done: () => Promise<void>): void {
  const dialog = sheet({
    title: 'Modifier la soirée',
    body: `<label>Titre<input name="title" maxlength="60" autocomplete="off" placeholder="Ex : Soirée raclette" value="${esc(current.title)}"></label>
      <label>Date<input type="date" name="day" required value="${current.day}"></label>
      <label>Heure<input type="time" name="starts_at" value="${current.starts_at?.slice(0, 5) ?? ''}"></label>
      ${whereFields(data, current)}
      <label>Note<textarea name="note" maxlength="300">${esc(current.note)}</textarea></label>`,
    extra: `<button type="button" data-cancel>${icon(current.cancelled ? 'check' : 'close')}${current.cancelled ? 'Rétablir la soirée' : 'Annuler la soirée'}</button>`,
    submit: 'Enregistrer',
    save: async (form) => {
      await db.update('parties', current.id, {
        title: text(form, 'title'),
        day: text(form, 'day'),
        starts_at: optional(form, 'starts_at'),
        ...resolveWhere(form),
        note: text(form, 'note'),
      });
      await done();
    },
    danger: { label: 'Supprimer la soirée', confirm: 'Supprimer définitivement cette soirée et son menu ?', run: async () => { await db.remove('parties', current.id); location.hash = '#/'; } },
  });
  wireWhere(dialog);
  dialog.querySelector('[data-cancel]')!.addEventListener('click', () => {
    db.update('parties', current.id, { cancelled: !current.cancelled }).then(() => { dialog.remove(); return done(); }).catch(fail);
  });
}

const RANGES: [string, string][] = [
  ['0:5', '0-5 €'], ['5:10', '5-10 €'], ['10:20', '10-20 €'], ['20:30', '20-30 €'],
  ['30:50', '30-50 €'], ['50:75', '50-75 €'], ['75:100', '75-100 €'], ['100:', '100+ €'],
];
const priceKey = (item: Partial<Item>) => (item.price_min == null && item.price_max == null ? '' : `${item.price_min ?? ''}:${item.price_max ?? ''}`);

function priceOptions(item: Partial<Item>): [string, string][] {
  const key = priceKey(item);
  const known = !key || RANGES.some(([value]) => value === key);
  return [['', 'Non précisé'], ...RANGES, ...(known ? [] : [[key, 'Prix déjà saisi'] as [string, string]])];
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

function classicsRow(category: string | undefined): string {
  const list = classics().filter((c) => c.category === category);
  if (!list.length) return '<div class="classics"><small>Mes classiques</small><p class="hint">Rien ici pour l\'instant : coche « Garder dans mes classiques » en bas pour les retrouver.</p></div>';
  return `<div class="classics"><small>Mes classiques</small><div class="fav-list">${list.map((c) =>
    `<span class="fav"><button type="button" data-classic="${esc(c.name)}">${icon('star', 14)}${esc(c.name)}</button><button type="button" class="x" data-forget="${esc(c.name)}" aria-label="Retirer ${esc(c.name)} des classiques">${icon('close', 12)}</button></span>`).join('')}</div></div>`;
}

const ADD_TITLES: Record<string, string> = {
  apero: 'Ajouter des apéros', boissons: 'Ajouter des boissons', plats: 'Ajouter des plats',
  desserts: 'Ajouter des desserts', autre: 'Ajouter autre chose',
};

export function itemForm(data: Data, partyId: string, start: Partial<Item>, done: () => Promise<void>): void {
  const id = start.id;
  const dialog = sheet({
    title: id ? '' : (ADD_TITLES[start.category ?? 'autre'] ?? 'Ajouter au menu'),
    body: `${id
        ? `<label>Quoi<input name="name" maxlength="60" required autocomplete="off" value="${esc(start.name ?? '')}"></label>
      <label class="who-field"><select name="who" aria-label="Apporté par">${options([['', 'Personne pour l\'instant'], ...people(data)], start.profile_id ?? '')}</select></label>`
        : `<div class="units mode"><label><input type="radio" name="mode" value="bring" checked><span>${icon('hand', 20)}J'apporte</span></label><label><input type="radio" name="mode" value="ask"><span>${icon('users', 20)}Je demande</span></label></div>
      ${classicsRow(start.category)}
      <label class="big">Quoi ?<textarea name="name" rows="2" required placeholder="Chips&#10;Olives&#10;Jus de pomme"></textarea><small class="hint">Un produit par ligne, ils seront ajoutés séparément</small></label>`}
      <details class="more"${id ? ' open' : ''}><summary>Détails<i aria-hidden="true"></i></summary>
        <div class="more-body">
        <div class="qtyrow"><label>Quantité<input name="qty" maxlength="40" autocomplete="off" value="${esc(start.qty ?? '')}"></label>
        <div class="units" data-units>${unitPicker(start.category ?? 'autre', start.unit)}</div></div>
        <label>Prix<select name="price">${options(priceOptions(start), priceKey(start))}</select></label>
        <label>Note<textarea name="note" maxlength="300" rows="2" placeholder="Ex : sans gluten">${esc(start.note ?? '')}</textarea></label>
        </div>
      </details>
      <div class="units keep"><label><input type="checkbox" name="keep"><span>${icon('star', 18)}Garder dans mes classiques</span></label></div>`,
    submit: id ? 'Enregistrer' : 'Ajouter',
    faces: {
      who: (value, label) => {
        const p = data.profiles.find((x) => x.id === value);
        return `<span class="who-face">${p ? avatar(p, 40) : ''}<span><small>Apporté par</small><strong>${esc(p ? label : 'Personne pour l\'instant')}</strong></span></span>`;
      },
    },
    save: async (form) => {
      const [min, max] = text(form, 'price').split(':').map((v) => (v ? Number(v) : null));
      const qty = text(form, 'qty') || null;
      const names = id ? [text(form, 'name')] : text(form, 'name').split('\n').map((n) => n.trim()).filter(Boolean);
      if (!names.length || names.some((n) => !n || n.length > 60)) throw new Error('Il manque le nom ou il est trop long');
      const row = {
        party_id: partyId,
        category: start.category,
        profile_id: id ? optional(form, 'who') : text(form, 'mode') === 'ask' ? null : start.profile_id,
        qty, unit: form.has('unit') ? text(form, 'unit') : null, price_min: min ?? null, price_max: max ?? null, note: text(form, 'note'),
      };
      if (form.has('keep')) {
        for (const name of names) keep({ name, category: row.category as Classic['category'], qty: row.qty, unit: row.unit as Unit | null, price_min: row.price_min, price_max: row.price_max, note: row.note });
      }
      if (id) await db.update('items', id, { ...row, name: names[0] });
      else for (const name of names) await db.insert('items', { ...row, name });
      await done();
    },
    danger: id ? { label: 'Retirer du menu', confirm: `Retirer « ${start.name} » ?`, run: async () => { await db.remove('items', id); await done(); } } : undefined,
  });
  dialog.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const add = target.closest<HTMLElement>('[data-classic]');
    const drop = target.closest<HTMLElement>('[data-forget]');
    const pick = (name: string) => classics().find((c) => c.category === start.category && c.name === name);
    if (drop) {
      const found = pick(drop.dataset.forget!);
      if (found) forget(found);
      drop.closest('.fav')!.remove();
      if (!dialog.querySelector('.fav')) dialog.querySelector('.classics')?.remove();
      return;
    }
    if (!add) return;
    const found = pick(add.dataset.classic!);
    if (!found) return;
    const field = dialog.querySelector<HTMLTextAreaElement>('textarea[name=name]')!;
    const empty = !field.value.trim() && !dialog.querySelector<HTMLInputElement>('[name=qty]')!.value && !dialog.querySelector<HTMLTextAreaElement>('[name=note]')!.value;
    field.value = field.value.trim() ? `${field.value.trim()}\n${found.name}` : found.name;
    if (!empty) return;
    dialog.querySelector<HTMLInputElement>('[name=qty]')!.value = found.qty ?? '';
    dialog.querySelector<HTMLTextAreaElement>('[name=note]')!.value = found.note;
    dialog.querySelector<HTMLSelectElement>('[name=price]')!.value = priceKey(found);
    dialog.querySelectorAll<HTMLInputElement>('[name=unit]').forEach((r) => { r.checked = r.value === found.unit; r.dataset.was = r.checked ? '1' : ''; });
    if (found.qty || found.note || found.price_min !== null) dialog.querySelector<HTMLDetailsElement>('.more')!.open = true;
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

export function addSheet(data: Data, next: string, create: (day: string) => Promise<void>): void {
  const taken = data.parties.some((p) => p.day === next && !p.cancelled);
  const dialog = sheet({
    title: 'Ajouter une soirée',
    body: `<div class="list">
      <button type="button" data-next${taken ? ' disabled' : ''}>${icon('calendar', 20)}Vendredi prochain<small>${taken ? 'déjà créée' : label(next)}</small></button>
      <button type="button" data-other>${icon('add_date', 20)}Autre jour</button>
    </div>`,
  });
  dialog.querySelector<HTMLButtonElement>('[data-next]')!.addEventListener('click', (e) => {
    (e.currentTarget as HTMLButtonElement).disabled = true;
    create(next).then(() => dialog.remove()).catch(fail);
  });
  dialog.querySelector('[data-other]')!.addEventListener('click', () => dayPicker(create));
}

export function dayPicker(create: (day: string) => Promise<void>): void {
  sheet({
    title: 'Quel jour ?',
    body: `<label>Date<input type="date" name="day" required min="${today()}"></label>`,
    submit: 'Créer la soirée',
    save: (form) => create(text(form, 'day')),
  });
}

export function classicForm(category: Category, done: () => void): void {
  sheet({
    title: 'Nouveau classique',
    body: '<label>Quoi ?<input name="name" maxlength="60" required autocomplete="off" placeholder="Ex : Chips"></label>',
    submit: 'Ajouter',
    save: async (form) => {
      const name = text(form, 'name');
      if (!name) throw new Error('Il manque le nom');
      keep({ name, category, qty: null, unit: null, price_min: null, price_max: null, note: '' });
      done();
    },
  });
}
