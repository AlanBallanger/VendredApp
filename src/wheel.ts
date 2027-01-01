// Choix d'une couleur : une petite fenêtre avec la tête, un cercle chromatique et les couleurs prédéfinies.
import { icon } from './icons';
import { EYES, HAIRS } from './robot';

export const HEADS = ['#ff7a59', '#ffc94d', '#7bd88f', '#4fd1c5', '#6aa9ff', '#a78bfa', '#f472b6', '#ff6b81'];
const PRESETS: Record<string, string[]> = { color: HEADS, eyes: EYES, hair: HAIRS };
const TITLES: Record<string, string> = { color: 'Couleur de la tête', eyes: 'Couleur des yeux', hair: 'Couleur des cheveux' };

export const colorButton = (name: string, text: string, color: string) =>
  `<button type="button" data-color="${name}"><i style="background:${color}"></i>${text}</button>`;

export const colorBox = () => `<dialog class="picker wheelbox"><header><h2></h2><button type="button" class="round" data-shut aria-label="Fermer">${icon('check')}</button></header>
  <div class="mini"></div>
  <div class="wheel" role="img" aria-label="Cercle chromatique"><i></i></div>
  <div class="presets"></div></dialog>`;

let changed: (maker: Element) => void = () => {};
export const onColor = (listener: (maker: Element) => void) => { changed = listener; };

// teinte = angle, saturation = distance au centre
function hex(hue: number, sat: number): string {
  const channel = (n: number) => {
    const k = (n + hue / 60) % 6;
    return Math.round(255 * (1 - sat * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0');
  };
  return `#${channel(5)}${channel(3)}${channel(1)}`;
}

function place(box: Element, color: string): void {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b), span = max - Math.min(r, g, b);
  const hue = !span ? 0 : max === r ? ((g - b) / span + 6) % 6 : max === g ? (b - r) / span + 2 : (r - g) / span + 4;
  const angle = hue * Math.PI / 3, radius = max ? span / max * 50 : 0;
  const dot = box.querySelector<HTMLElement>('.wheel i')!;
  dot.style.left = `${50 + Math.sin(angle) * radius}%`;
  dot.style.top = `${50 - Math.cos(angle) * radius}%`;
  dot.style.background = color;
}

// ce que fait chaque fenêtre ouverte hors du créateur de tête (les débats)
const others = new WeakMap<Element, (color: string) => void>();

const presetButtons = (colors: string[]) => colors.map((c) => `<button type="button" data-preset="${c}" style="background:${c}" aria-label="Couleur ${c}"></button>`).join('');

/** La même fenêtre que sur le profil, pour colorer autre chose ; elle disparaît une fois fermée. */
export function chooseColor(parent: Element, title: string, value: string, preview: string, change: (color: string) => void): void {
  parent.insertAdjacentHTML('beforeend', colorBox());
  const box = parent.lastElementChild as HTMLDialogElement;
  box.querySelector('h2')!.textContent = title;
  box.querySelector('.mini')!.innerHTML = preview;
  box.querySelector('.presets')!.innerHTML = presetButtons(HEADS);
  box.addEventListener('close', () => box.remove());
  others.set(box, change);
  box.showModal();
  apply(box, value);
}

function apply(box: HTMLElement, color: string): void {
  const other = others.get(box);
  if (other) { place(box, color); other(color); return; }
  const maker = box.closest('.maker')!, name = box.dataset.for!;
  maker.querySelector<HTMLInputElement>(`input[name="${name}"]`)!.value = color;
  maker.querySelector<HTMLElement>(`[data-color="${name}"] i`)!.style.background = color;
  place(box, color);
  changed(maker);
}

document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement;
  const open = target.closest<HTMLElement>('[data-color]');
  if (open) {
    const maker = open.closest('.maker')!, name = open.dataset.color!;
    const box = maker.querySelector<HTMLDialogElement>('.wheelbox')!;
    box.dataset.for = name;
    box.querySelector('h2')!.textContent = TITLES[name]!;
    box.querySelector('.presets')!.innerHTML = presetButtons(PRESETS[name]!);
    box.showModal();
    apply(box, maker.querySelector<HTMLInputElement>(`input[name="${name}"]`)!.value);
    return;
  }
  const box = target.closest<HTMLDialogElement>('.wheelbox');
  if (!box) return;
  const preset = target.closest<HTMLElement>('[data-preset]');
  if (preset) apply(box, preset.dataset.preset!);
  else if (target === box || target.closest('[data-shut]')) box.close();
});

function pick(e: PointerEvent): void {
  const wheel = (e.target as Element).closest<HTMLElement>('.wheel');
  if (!wheel || (e.type === 'pointermove' && !wheel.hasPointerCapture(e.pointerId))) return;
  if (e.type === 'pointerdown') wheel.setPointerCapture(e.pointerId);
  const r = wheel.getBoundingClientRect();
  const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
  apply(wheel.closest<HTMLElement>('.wheelbox')!, hex((Math.atan2(x, -y) * 180 / Math.PI + 360) % 360, Math.min(1, Math.hypot(x, y) / (r.width / 2))));
}
document.addEventListener('pointerdown', pick);
document.addEventListener('pointermove', pick);
