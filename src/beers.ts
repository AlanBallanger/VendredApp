// Les chopes qui trinquent : de plus en plus fort, et la 5e fois elles se brisent.
// Animations pilotées en JS : chaque toucher repart à coup sûr, et elles survivent au redessin de la page.
import { clink, shatter } from './sfx';

const FORCE = [0.6, 0.9, 1.25, 1.7];
let rounds = 0;
let cooldown = 0;

const move = (x: number, rotate: number) => `translateX(${x}px) rotate(${rotate}deg)`;

function foam(beers: SVGElement, force: number, length: number): void {
  beers.querySelectorAll<SVGElement>('.foam circle').forEach((drop) => {
    const x = parseFloat(drop.style.getPropertyValue('--dx')) * force;
    const y = parseFloat(drop.style.getPropertyValue('--dy')) * force;
    drop.animate([
      { opacity: 1, transform: 'translate(0, 0) scale(.3)', easing: 'ease-out' },
      { offset: 0.55, opacity: 1, transform: `translate(${x}px, ${y}px) scale(1)`, easing: 'ease-out' },
      { opacity: 0, transform: `translate(${x * 1.25}px, ${y + 22}px) scale(.4)` },
    ], { duration: length, delay: 220 });
  });
}

/** Choc d'une chope, en partant de là où elle est pour ne pas sauter si on retape en plein vol. */
function hit(mug: SVGElement, side: 1 | -1, force: number): void {
  const from = getComputedStyle(mug).transform;
  mug.getAnimations().forEach((a) => a.cancel());
  mug.animate([
    { transform: from, easing: 'ease-in-out' },
    { offset: 0.35, transform: move(14 * side * force, 14 * side * force), easing: 'ease-in-out' },
    { offset: 0.6, transform: move(-4 * side * force, -5 * side * force), easing: 'ease-in-out' },
    { transform: 'none' },
  ], 700);
}

/** Le choc de trop : les chopes disparaissent en éclats, puis deux pleines réapparaissent. */
function smash(beers: SVGElement, mugs: [SVGElement, 1 | -1][]): Promise<unknown> {
  for (const [mug, side] of mugs) {
    const from = getComputedStyle(mug).transform;
    mug.getAnimations().forEach((a) => a.cancel());
    mug.animate([
      { transform: from, opacity: 1 },
      { offset: 0.092, transform: move(22 * side, 22 * side), opacity: 1 },
      { offset: 0.093, transform: 'scale(.2)', opacity: 0 },
      { offset: 0.74, transform: 'scale(.2)', opacity: 0 },
      { offset: 0.84, transform: 'scale(1.12)', opacity: 1 },
      { transform: 'none', opacity: 1 },
    ], 2400);
  }
  beers.querySelectorAll<SVGElement>('.shards path').forEach((shard) => {
    const [x, y, r] = ['--dx', '--dy', '--r'].map((name) => parseFloat(shard.style.getPropertyValue(name))) as [number, number, number];
    shard.animate([
      { opacity: 1, transform: 'translate(0, 0) rotate(0deg)', easing: 'cubic-bezier(.15, .7, .4, 1)' },
      { offset: 0.45, opacity: 1, transform: `translate(${x}px, ${y}px) rotate(${r * 0.6}deg)`, easing: 'ease-in' },
      { opacity: 0, transform: `translate(${x * 1.35}px, ${y + 130}px) rotate(${r}deg)` },
    ], { duration: 1300, delay: 220 });
  });
  foam(beers, 2, 700);
  return new Promise((done) => setTimeout(done, 2400));
}

export function cheers(app: HTMLElement): void {
  app.addEventListener('click', (e) => {
    const beers = (e.target as Element).closest<SVGElement>('.beers');
    if (!beers || beers.dataset.broken) return;
    const mugs: [SVGElement, 1 | -1][] = [[beers.querySelector('.mug-l')!, 1], [beers.querySelector('.mug-r')!, -1]];
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    clearTimeout(cooldown);
    rounds++;
    if (rounds >= 5) {
      rounds = 0;
      shatter();
      setTimeout(() => navigator.vibrate?.([60, 40, 120]), 220);
      if (calm) return;
      beers.dataset.broken = '1';
      smash(beers, mugs).then(() => delete beers.dataset.broken);
      return;
    }
    const round = rounds;
    beers.dataset.round = String(round);
    clink(round); // calé sur le choc, 220 ms après le toucher
    setTimeout(() => navigator.vibrate?.(10 * round), 220);
    cooldown = window.setTimeout(() => { rounds = 0; }, 2500); // sans nouveau toucher, retour au calme
    if (calm) return;
    mugs.forEach(([mug, side]) => hit(mug, side, FORCE[round - 1]!));
    foam(beers, FORCE[round - 1]!, 480);
  });
}
