// « clique pas » : 10 secondes d'appli ivre et impossible à utiliser. Aucune action réelle ne passe.
import { parade } from './mariachi';

const ERRORS = ['Erreur 418 : patate introuvable', 'Trop de bière dans le serveur', 'Ton doigt a été refusé', 'Mise à jour du houblon…', 'Hic. Réessaie jamais'];
const rand = (min: number, max: number) => min + Math.random() * (max - min);

export function chaos(): void {
  if (document.querySelector('.chaos')) return;
  const app = document.querySelector<HTMLElement>('#app')!;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stop = new AbortController();
  const timers: number[] = [];
  const animations: Animation[] = [];
  const moved = new Set<HTMLElement>();
  const texts: [Text, string, string][] = [];
  const at = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms));

  const layer = document.createElement('div');
  layer.className = 'chaos';
  layer.innerHTML = `<b></b>${calm ? '' : Array.from({ length: 14 }, () => `<i style="left:${rand(0, 95)}%;--s:${rand(14, 46)}px;--d:${rand(0, 2)}s"></i>`).join('')}`;
  document.body.append(layer);
  const count = layer.querySelector('b')!;
  for (let s = 0; s < 10; s++) at(s * 1000, () => {
    count.textContent = String(10 - s);
    count.getAnimations().forEach((a) => a.cancel());
    count.animate([{ scale: 2, opacity: 1 }, { scale: 1, opacity: 0.8 }], 300);
  });

  const shift = (el: HTMLElement, x: number, y: number, turn = 0) => {
    moved.add(el);
    el.style.transition = 'translate .18s cubic-bezier(.3,1.8,.5,1), rotate .18s';
    el.style.translate = `${x}px ${y}px`;
    el.style.rotate = `${turn}deg`;
  };

  // les boutons se sauvent dès qu'un doigt approche
  const dodge = (x: number, y: number) => {
    document.querySelectorAll<HTMLElement>('#app button, #app a, .chaos button').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (Math.hypot(r.x + r.width / 2 - x, r.y + r.height / 2 - y) > Math.max(90, r.width / 2 + 30)) return;
      const [dx, dy] = (el.style.translate || '0px 0px').split(' ').map((v) => parseFloat(v) || 0);
      // nouvelle place au hasard, toujours à l'écran
      shift(el, dx + rand(10, Math.max(11, innerWidth - r.width - 10)) - r.x, dy + rand(60, innerHeight - r.height - 20) - r.y, rand(-25, 25));
    });
  };

  const popup = () => {
    layer.querySelector('.oops')?.remove();
    const box = document.createElement('div');
    box.className = 'oops';
    box.style.top = `${rand(18, 65)}%`;
    box.innerHTML = `<strong>${ERRORS[Math.floor(rand(0, ERRORS.length))]}</strong><button>OK</button>`;
    layer.append(box);
  };

  // aucun toucher n'atteint l'appli : rien ne peut être modifié ni supprimé par accident
  let lastTroupe = 0, lastY = 0;
  const swallow = (e: Event) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.type !== 'pointerdown') return;
    const { clientX, clientY } = e as PointerEvent;
    dodge(clientX, clientY);
    popup();
    if (!calm && Date.now() - lastTroupe > 600) { lastTroupe = Date.now(); parade({ reverse: Math.random() < 0.5, shaken: true }); }
  };
  for (const type of ['pointerdown', 'pointerup', 'click', 'submit', 'keydown', 'contextmenu']) {
    addEventListener(type, swallow, { capture: true, signal: stop.signal });
  }
  addEventListener('pointermove', (e) => dodge(e.clientX, e.clientY), { capture: true, signal: stop.signal });
  // défilement à l'envers
  addEventListener('touchstart', (e) => { lastY = e.touches[0].clientY; }, { capture: true, signal: stop.signal });
  addEventListener('touchmove', (e) => {
    e.preventDefault();
    const y = e.touches[0].clientY;
    scrollBy(0, (y - lastY) * 1.5);
    lastY = y;
  }, { capture: true, passive: false, signal: stop.signal });

  const end = () => {
    stop.abort();
    timers.forEach(clearTimeout);
    animations.forEach((a) => a.cancel());
    moved.forEach((el) => { el.style.translate = el.style.rotate = el.style.transition = ''; });
    texts.forEach(([node, before, after]) => { if (node.data === after) node.data = before; });
    layer.remove();
    document.documentElement.classList.remove('drunk');
  };
  at(10000, end);
  if (calm) return;

  navigator.vibrate?.([80, 80, 80, 80, 200]);
  document.documentElement.classList.add('drunk');

  // les lettres se mélangent
  const walker = document.createTreeWalker(app, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const before = node.data;
    const after = before.replace(/\p{L}{3,}/gu, (word) => [...word].sort(() => Math.random() - 0.5).join(''));
    if (after !== before) { node.data = after; texts.push([node, before, after]); }
  }

  // tangage, vision double et flou
  animations.push(app.animate([
    { transform: 'rotate(-7deg) skewX(3deg) scale(1.03)', filter: 'blur(0) drop-shadow(10px 0 #ff008080) drop-shadow(-10px 0 #00e5ff80)' },
    { transform: 'rotate(8deg) skewX(-5deg) scale(.95)', filter: 'blur(2.5px) drop-shadow(-22px 4px #ff008080) drop-shadow(22px -4px #00e5ff80)' },
  ], { duration: 650, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }));

  // tête en bas
  at(1200, () => animations.push(app.animate({ rotate: ['0deg', '180deg', '180deg', '360deg'], offset: [0, 0.25, 0.75, 1] }, { duration: 1800 })));

  // hoquets
  for (const ms of [700, 2400, 4700, 6600, 8300]) at(ms, () => {
    animations.push(app.animate({ translate: ['0 0', '0 -60px', '0 14px', '0 0'] }, { duration: 260 }));
    const hic = document.createElement('em');
    hic.textContent = 'hic !';
    hic.style.left = `${rand(8, 70)}%`;
    hic.style.top = `${rand(20, 75)}%`;
    layer.append(hic);
    navigator.vibrate?.(60);
    at(700, () => hic.remove());
  });

  [1800, 3600, 6000, 8000].forEach((ms) => at(ms, popup));

  // gravité : tout tombe en bas de l'écran
  at(3500, () => {
    document.querySelectorAll<HTMLElement>('#app button, #app .mine > *, #app > * > :not(:has(button))').forEach((el, i) => {
      const r = el.getBoundingClientRect();
      at(i * 70, () => shift(el, rand(-30, 30), Math.max(0, innerHeight - r.bottom - rand(0, 40)), rand(-35, 35)));
    });
  });
}
