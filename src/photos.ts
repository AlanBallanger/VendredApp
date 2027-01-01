import * as db from './db';
import type { Data, Photo } from './db';
import { icon } from './icons';
import { announce } from './push';
import { ask, avatar, esc, fail, toast } from './ui';

/** Réduit une photo sur le téléphone. La redessiner retire aussi ses données cachées (position GPS, appareil). */
async function shrink(image: ImageBitmap, side: number, quality: number, square = false): Promise<Blob> {
  const crop = square ? Math.min(image.width, image.height) : 0;
  const w = crop || image.width;
  const h = crop || image.height;
  const scale = Math.min(1, side / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext('2d')!.drawImage(image, (image.width - w) / 2, (image.height - h) / 2, w, h, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Photo illisible'))), 'image/jpeg', quality));
}

/** Ouvre la galerie puis envoie les photos choisies, une par une. */
export function pickPhotos(party: string, profile: string, done: () => void): void {
  document.querySelector('input.pick-photos')?.remove();
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.multiple = true;
  input.hidden = true;
  input.className = 'pick-photos';
  // gardé hors de #app : un nouveau dessin de la page au retour de la galerie ne le perd pas
  document.body.append(input);
  input.addEventListener('change', async () => {
    const files = [...(input.files ?? [])];
    input.remove();
    let sent = 0;
    for (const file of files) {
      toast(`Envoi ${sent + 1} sur ${files.length}…`);
      try {
        const image = await createImageBitmap(file, { imageOrientation: 'from-image' });
        let full = await shrink(image, 1600, 0.8);
        if (full.size > 900_000) full = await shrink(image, 1280, 0.7);
        await db.addPhoto(party, profile, full, await shrink(image, 360, 0.7, true));
        image.close();
        sent++;
        done();
      } catch (error) {
        fail(error);
        break;
      }
    }
    if (!sent) return;
    if (sent === files.length) toast(sent > 1 ? `${sent} photos ajoutées` : 'Photo ajoutée');
    void announce(party, profile);
  });
  input.click();
}

export function gallery(list: Photo[] | undefined, data: Data): string {
  const shot = (p: Photo) => {
    const who = data.profiles.find((x) => x.id === p.profile_id);
    return `<button data-action="view-photo" data-id="${p.id}" aria-label="Voir la photo${who ? ` de ${esc(who.name)}` : ''}">
      <img src="${esc(db.photoUrl(p.path, true))}" alt="" loading="lazy">${who ? avatar(who, 30) : ''}</button>`;
  };
  return `<button class="primary add" data-action="add-photos">${icon('plus')}Ajouter des photos</button>
    ${list?.length ? `<div class="shots">${list.map(shot).join('')}</div>`
      : list ? '<p class="empty">Aucune photo pour le moment.</p>' : ''}`;
}

/** Plein écran, avec passage d'une photo à l'autre (flèches ou glissement). */
export function viewer(list: Photo[], data: Data, id: string, done: () => void): void {
  let at = Math.max(0, list.findIndex((p) => p.id === id));
  const box = document.createElement('dialog');
  box.className = 'viewer';
  document.body.append(box);
  const paint = () => {
    const photo = list[at]!;
    const who = data.profiles.find((p) => p.id === photo.profile_id);
    box.innerHTML = `<header>${who ? `<span>${avatar(who, 40)}<strong>${esc(who.name)}</strong></span>` : '<span></span>'}<button class="round" data-do="close" aria-label="Fermer">${icon('close')}</button></header>
      <img src="${esc(db.photoUrl(photo.path))}" alt="">
      <footer><button class="round" data-do="prev" aria-label="Précédente"${at ? '' : ' disabled'}>${icon('back')}</button>
        <button class="round danger" data-do="delete" aria-label="Supprimer">${icon('trash')}</button>
        <button class="round" data-do="next" aria-label="Suivante"${at < list.length - 1 ? '' : ' disabled'}>${icon('next')}</button></footer>`;
  };
  const move = (step: number) => { const to = at + step; if (to >= 0 && to < list.length) { at = to; paint(); } };
  box.addEventListener('click', (e) => {
    const what = (e.target as Element).closest<HTMLElement>('[data-do]')?.dataset.do;
    if (what === 'close') box.remove();
    if (what === 'prev') move(-1);
    if (what === 'next') move(1);
    if (what === 'delete') {
      void ask('Supprimer cette photo ?', 'Supprimer').then(async (ok) => {
        if (!ok) return;
        await db.removePhotos([list[at]!]);
        box.remove();
        done();
      }).catch(fail);
    }
  });
  let start = 0;
  box.addEventListener('touchstart', (e) => { start = e.touches[0]!.clientX; }, { passive: true });
  box.addEventListener('touchend', (e) => { const dx = e.changedTouches[0]!.clientX - start; if (Math.abs(dx) > 60) move(dx < 0 ? 1 : -1); });
  box.addEventListener('close', () => box.remove());
  paint();
  box.showModal();
}
