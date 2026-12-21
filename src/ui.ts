import { icon } from './icons';
import type { Profile } from './db';

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export const avatar = (p: Profile, size = 36) =>
  `<span class="avatar" style="--c:${esc(p.color)};width:${size}px;height:${size}px" title="${esc(p.name)}">${icon(p.icon, Math.round(size * 0.55))}</span>`;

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
  save?: (form: FormData) => Promise<void>;
  danger?: { label: string; confirm: string; run: () => Promise<void> };
  extra?: string;
};

export const closeSheet = () => document.querySelector('dialog')?.remove();

export function sheet({ title, body, submit, save, danger, extra }: Sheet): HTMLDialogElement {
  closeSheet();
  const dialog = document.createElement('dialog');
  dialog.innerHTML = `<form><header><h2>${esc(title)}</h2><button type="button" class="round" data-close aria-label="Fermer">${icon('close')}</button></header>
    ${body}
    <div class="actions">${extra ?? ''}${submit ? `<button class="primary">${icon('check')}${esc(submit)}</button>` : ''}${danger ? `<button type="button" class="ghost danger" data-danger>${icon('trash')}${esc(danger.label)}</button>` : ''}</div></form>`;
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
  dialog.querySelector('[data-danger]')?.addEventListener('click', () => { if (confirm(danger!.confirm)) run(danger!.run); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.remove(); });
  dialog.addEventListener('close', () => dialog.remove());
  dialog.showModal();
  return dialog;
}
