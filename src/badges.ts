// succès du profil : neuf médailles qui changent de métal à chaque palier
import type { Category, Party } from './db';
import { parse, today } from './dates';
import { sheet } from './ui';

export type History = { yes: string[]; cats: Partial<Record<Category, number>> };

const INK = '#170f33', CREAM = '#fffaf0', SUN = '#ffcf24';
// fer, bronze, argent, or, platine
const METALS = ['#8a90a8', '#d98a4e', '#dfe5f0', SUN, '#8ff2e4'];

const P = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
const L = (d: string) => `<path d="${d}" fill="none"/>`;
const C = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

const ART = {
  star: P('M32 15L37 26L49 27L40 35L43 47L32 41L21 47L24 35L15 27L27 26Z', CREAM),
  flame: P('M33 12C36 23 48 26 47 38C46 56 18 56 17 39C17 31 22 28 24 23C27 28 28 29 30 29C33 24 31 18 33 12Z', '#e8432a') + P('M32 34C38 39 40 43 37 47C34 51 27 49 27 44C27 40 30 38 32 34Z', SUN),
  chips: P('M20 22H44L41 50H23Z', '#e9806e') + P('M18 24L24 13L30 22L34 11L39 22L46 15L46 24Z', SUN) + C(32, 36, 6, CREAM),
  mug: L('M40 29C50 29 50 43 40 43') + P('M20 24H40V48H20Z', SUN) + P('M18 25C14 16 24 14 28 18C31 11 42 14 40 19C47 18 46 27 40 26H20Z', CREAM),
  pizza: P('M17 20Q32 11 47 20L32 50Z', '#e8432a') + P('M15 17Q32 6 49 17L46 23Q32 14 18 23Z', '#e08b30') + C(27, 27, 3.5, CREAM) + C(37, 29, 3, CREAM),
  cake: P('M16 34H48V49H16Z', '#ff8ecb') + P('M16 34C16 28 48 28 48 34C44 40 40 34 36 38C32 42 28 34 24 38C20 40 16 38 16 34Z', CREAM) + L('M32 28V20') + P('M32 12Q37 18 32 20Q27 18 32 12Z', SUN),
  wrench: P('M41 13C33 14 29 22 32 29L15 46C12 50 16 55 21 52L38 35C46 38 53 32 52 23L45 30L37 28L35 20Z', CREAM),
  knife: P('M25 34L14 16Q22 12 30 28Z', CREAM) + P('M37 32L44 12Q52 18 44 34Z', CREAM) + P('M17 33H47C55 33 55 49 47 49H17C9 49 9 33 17 33Z', '#e8432a') + L('M32 37V45M28 41H36'),
  gift: P('M17 30H47V50H17Z', '#c3b4ff') + P('M14 23H50V31H14Z', CREAM) + P('M29 23H35V50H29Z', '#e9806e') + P('M32 23C22 23 19 12 26 12C30 12 32 18 32 23C32 18 34 12 38 12C45 12 42 23 32 23Z', '#e9806e'),
};

const medal = (metal: number, art: string, size: number) => {
  const fill = metal < 0 ? CREAM : METALS[metal]!;
  return `<svg viewBox="0 0 66 66" width="${size}" height="${size}" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"${metal < 0 ? ' class="locked"' : ''}>${C(35, 35, 28, INK)}${C(32, 32, 28, fill)}${art}</svg>`;
};

type Counts = { soirees: number; streak: number; cats: Record<Category, number>; total: number };
type Family = { name: string; what: string; art: string; steps: number[]; value: (c: Counts) => number };

const STEPS = [1, 5, 10, 25, 50];
const FAMILIES: Family[] = [
  { name: 'Habitué', what: 'soirées', art: ART.star, steps: STEPS, value: (c) => c.soirees },
  { name: 'Fidèle au poste', what: 'vendredis d\'affilée', art: ART.flame, steps: [3, 5, 10], value: (c) => c.streak },
  { name: 'Roi de l\'apéro', what: 'apéros', art: ART.chips, steps: STEPS, value: (c) => c.cats.apero },
  { name: 'Tavernier', what: 'boissons', art: ART.mug, steps: STEPS, value: (c) => c.cats.boissons },
  { name: 'Cordon bleu', what: 'plats', art: ART.pizza, steps: STEPS, value: (c) => c.cats.plats },
  { name: 'Bec sucré', what: 'desserts', art: ART.cake, steps: STEPS, value: (c) => c.cats.desserts },
  { name: 'MacGyver', what: 'autres', art: ART.wrench, steps: STEPS, value: (c) => c.cats.autre },
  { name: 'Couteau suisse', what: 'de chaque catégorie', art: ART.knife, steps: [1, 3, 5, 10, 20], value: (c) => Math.min(...Object.values(c.cats)) },
  { name: 'Corne d\'abondance', what: 'apports', art: ART.gift, steps: [10, 25, 50, 100, 200], value: (c) => c.total },
];

/** Plus longue série de vendredis consécutifs. */
function streak(days: string[]): number {
  let best = 0, run = 0, last = 0;
  for (const day of [...new Set(days)].sort()) {
    const date = parse(day);
    if (date.getDay() !== 5) continue;
    run = last && Math.round((date.getTime() - last) / 86_400_000) === 7 ? run + 1 : 1;
    last = date.getTime();
    best = Math.max(best, run);
  }
  return best;
}

function earned(history: History, parties: Party[]) {
  // une soirée ne compte qu'une fois arrivée, et pas si elle est annulée
  const days = parties.filter((p) => history.yes.includes(p.id) && !p.cancelled && p.day && p.day <= today()).map((p) => p.day!);
  const cats = { apero: 0, boissons: 0, plats: 0, desserts: 0, autre: 0, ...history.cats };
  const counts: Counts = { soirees: days.length, streak: streak(days), cats, total: Object.values(cats).reduce((a, b) => a + b, 0) };
  return FAMILIES.map((f) => {
    const value = f.value(counts);
    const done = f.steps.filter((s) => value >= s).length;
    // les séries courtes finissent aussi au platine
    const metal = done ? METALS.length - f.steps.length + done - 1 : -1;
    return { ...f, got: value, done, metal, next: f.steps[done] };
  });
}

let shown: ReturnType<typeof earned> = [];

/** Remplit la carte « Mes succès » du profil. */
export function fillBadges(card: Element, history: History, parties: Party[]): void {
  shown = earned(history, parties);
  const got = shown.reduce((n, b) => n + b.done, 0);
  const all = shown.reduce((n, b) => n + b.steps.length, 0);
  card.querySelector('.badge')!.textContent = `${got}/${all}`;
  card.querySelector('.medals')!.innerHTML = [...shown].sort((a, b) => b.metal - a.metal).slice(0, 5).map((b) => medal(b.metal, b.art, 52)).join('');
}

export function badgesSheet(): void {
  if (!shown.length) return;
  sheet({
    title: 'Mes succès',
    body: `<ul class="trophies">${shown.map((b) => `<li>${medal(b.metal, b.art, 76)}<strong>${b.name}</strong>
      <small>${b.next ? `${b.got}/${b.next} ${b.what}` : `${b.got} ${b.what}, au max !`}</small></li>`).join('')}</ul>`,
  });
}
