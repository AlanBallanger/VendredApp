import { icon } from './icons';
import type { Profile } from './db';
import { parseRobot, robot } from './robot';

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Écriture foncée sur une couleur claire, claire sur une couleur foncée : ça reste lisible quoi qu'on choisisse. */
export const on = (color: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as [number, number, number];
  return 0.299 * r + 0.587 * g + 0.114 * b > 130 ? '#170f33' : '#fffaf0';
};

export const avatar = (p: Profile, size = 36) => {
  const bot = parseRobot(p.icon);
  const look = bot ? robot(bot, esc(p.color), size) : icon(p.icon, Math.round(size * 0.55));
  return `<span class="avatar${bot ? ' bot' : ''}" style="--c:${esc(p.color)};width:${size}px;height:${size}px" title="${esc(p.name)}">${look}</span>`;
};

export function options(list: [string, string][], selected: string): string {
  return list.map(([value, text]) => `<option value="${esc(value)}"${value === selected ? ' selected' : ''}>${esc(text)}</option>`).join('');
}

export function toast(message: string): void {
  document.querySelector('.toast')?.remove();
  const box = document.createElement('p');
  box.className = 'toast';
  box.setAttribute('role', 'status');
  box.textContent = message;
  (document.querySelector('dialog[open]') ?? document.body).append(box);
  setTimeout(() => box.remove(), 4000);
}

export const fail = (error: unknown) => toast(error instanceof Error ? error.message : String(error));

type Sheet = {
  title: string;
  body: string;
  submit?: string;
  submitArt?: string;
  save?: (form: FormData) => Promise<void>;
  danger?: { label: string; confirm: string; run: () => Promise<void> };
  extra?: string;
  /** Habillage du bouton d'une liste déroulante (par nom de champ). */
  faces?: Record<string, (value: string, text: string) => string>;
};

function pretty(select: HTMLSelectElement, face?: (value: string, text: string) => string): void {
  const box = document.createElement('div');
  box.className = 'pickbox';
  select.before(box);
  box.append(select);
  select.classList.add('native');
  select.tabIndex = -1;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pickbtn';
  const list = document.createElement('ul');
  list.className = 'picklist';
  list.hidden = true;
  box.append(button, list);
  const paint = () => {
    const chosen = select.selectedOptions[0];
    button.innerHTML = `${face ? face(select.value, chosen?.textContent ?? '') : `<span>${esc(chosen?.textContent ?? '')}</span>`}<i aria-hidden="true"></i>`;
    list.innerHTML = [...select.options].map((o, i) =>
      `<li><button type="button" data-i="${i}" class="${o.selected ? 'on' : ''}">${esc(o.textContent ?? '')}${o.selected ? icon('check', 16) : ''}</button></li>`).join('');
  };
  const close = () => { list.hidden = true; button.setAttribute('aria-expanded', 'false'); };
  paint();
  button.addEventListener('click', () => {
    const open = list.hidden;
    document.querySelectorAll<HTMLElement>('.picklist').forEach((l) => { l.hidden = true; });
    list.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (open) list.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  list.addEventListener('click', (e) => {
    const target = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-i]');
    if (!target) return;
    select.selectedIndex = Number(target.dataset.i);
    select.dispatchEvent(new Event('change', { bubbles: true }));
    paint();
    close();
  });
  select.addEventListener('change', paint);
  document.addEventListener('click', (e) => { if (!box.contains(e.target as Node)) close(); });
}

export const closeSheet = () => document.querySelectorAll('dialog').forEach((d) => d.remove());

/** Confirmation dans le style de l'app, à la place de la boîte du navigateur. Fermer sans choisir = non. */
export function ask(message: string, yes: string, glyph: 'trash' | 'check' = 'trash'): Promise<boolean> {
  const box = document.createElement('dialog');
  box.className = 'ask';
  box.innerHTML = `<p>${esc(message)}</p><div><button type="button" data-no>Annuler</button><button type="button" class="danger">${icon(glyph)}${esc(yes)}</button></div>`;
  document.body.append(box);
  return new Promise((resolve) => {
    const done = (answer: boolean) => { box.remove(); resolve(answer); };
    box.querySelector('[data-no]')!.addEventListener('click', () => done(false));
    box.querySelector('.danger')!.addEventListener('click', () => done(true));
    box.addEventListener('click', (e) => { if (e.target === box) done(false); });
    box.addEventListener('cancel', () => done(false));
    box.showModal();
  });
}

export function sheet({ title, body, submit, submitArt, save, danger, extra, faces }: Sheet): HTMLDialogElement {
  closeSheet();
  const dialog = document.createElement('dialog');
  dialog.innerHTML = `<form><header><h2>${esc(title)}</h2><button type="button" class="round" data-close aria-label="Fermer">${icon('close')}</button></header>
    ${body}
    <div class="actions">${extra ?? ''}${submit ? `<button class="primary">${submitArt ?? icon('check')}${esc(submit)}</button>` : ''}${danger ? `<button type="button" class="danger" data-danger>${icon('trash')}${esc(danger.label)}</button>` : ''}</div></form>`;
  document.body.append(dialog);
  const form = dialog.querySelector('form')!;
  const run = (action: () => Promise<void>) => {
    const buttons = form.querySelectorAll<HTMLButtonElement>('button');
    buttons.forEach((b) => { b.disabled = true; });
    action().then(() => dialog.remove()).catch((error) => { buttons.forEach((b) => { b.disabled = false; }); fail(error); });
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (save) run(() => save(new FormData(form)));
  });
  dialog.querySelector('[data-close]')!.addEventListener('click', () => dialog.remove());
  dialog.querySelector('[data-danger]')?.addEventListener('click', () => { void ask(danger!.confirm, danger!.label).then((ok) => { if (ok && dialog.isConnected) run(danger!.run); }); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.remove(); });
  dialog.addEventListener('close', () => dialog.remove());
  dialog.querySelectorAll<HTMLSelectElement>('select').forEach((s) => pretty(s, faces?.[s.name]));
  dialog.showModal();
  return dialog;
}
