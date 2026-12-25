// Trois patates mariachi qui traversent l'écran en ondulant : après 20 s, puis toutes les minutes.
import { mariachiTune, unlockSfx } from './sfx';

const INK = '#170f33';

const hat = (band: string) => `<ellipse cx="50" cy="31" rx="47" ry="10" fill="#e8a83a"/>
  <path d="M32 31C33 12 40 2 50 2s17 10 18 29Q50 37 32 31Z" fill="#f4bd4f"/>
  <path d="M33 24q17 6 34 0l1 7q-18 6-36 0Z" fill="${band}"/>
  <path d="M8 32q5 4 10 1t10 2 10 2 12 1 12-1 10-2 10-2 10-1" fill="none" stroke="${band}" stroke-width="2.5"/>`;

const potato = (band: string, extra: string, gear: string) => `<svg viewBox="0 0 100 120" width="84" height="101">
  <g stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M40 104l-4 12h-8M62 104l5 12h8" fill="none" stroke-width="5"/>
    <path d="M26 50C28 30 45 26 58 29C76 33 82 52 79 74C76 98 65 108 48 107C30 106 21 92 22 76C23 65 24 60 26 50Z" fill="#d9a15b"/>
    <g fill="#a8713a" stroke="none"><circle cx="32" cy="88" r="2.5"/><circle cx="70" cy="52" r="2"/><circle cx="66" cy="96" r="2"/></g>
    <circle cx="41" cy="50" r="3.5" fill="${INK}"/><circle cx="61" cy="50" r="3.5" fill="${INK}"/>
    ${extra}
    ${hat(band)}
    ${gear}
  </g></svg>`;

const moustache = `<path d="M51 61C45 56 37 58 33 65C40 68 47 67 51 63C55 67 62 68 69 65C65 58 57 56 51 61Z" fill="#4a2a14"/>`;

const GUITAR = potato('#e23b55', moustache, `<g class="strum">
  <path d="M55 82L88 62" stroke="#8a4b22" stroke-width="8"/><path d="M84 58l10-6 4 7-10 6Z" fill="#8a4b22"/>
  <path d="M30 76c10-7 18 1 19 4 4-2 14 0 14 10 0 12-12 19-24 17s-18-10-16-19c1-6 4-10 7-12Z" fill="#c9692b"/>
  <circle cx="42" cy="90" r="6" fill="${INK}"/><path d="M34 96l48-32" stroke="#fffaf0" stroke-width="1.5"/>
  <circle cx="44" cy="84" r="6" fill="#d9a15b"/></g>`);

const TRUMPET = potato('#2438c9', `<circle cx="34" cy="60" r="5" fill="#ff8ecb" stroke="none"/><ellipse cx="49" cy="65" rx="7.5" ry="9" fill="#c8452f"/><ellipse cx="50" cy="65" rx="3.5" ry="5" fill="${INK}" stroke="none"/>`, `<g class="blow">
  <path d="M51 65H84" stroke="#f2b705" stroke-width="7"/><path d="M82 62L98 52V80L82 68Z" fill="#ffcf24"/>
  <path d="M60 65v11h16V65" fill="none" stroke="#f2b705" stroke-width="4"/><path d="M63 62v-7M69 62v-7M75 62v-7"/>
  <circle cx="62" cy="72" r="6" fill="#d9a15b"/></g>`);

const maraca = (x: number, color: string, cls: string) => `<g class="${cls}">
  <path d="M${x} 82V98" stroke="#8a4b22" stroke-width="6"/><ellipse cx="${x}" cy="70" rx="11" ry="14" fill="${color}"/>
  <path d="M${x - 10} 68q10 5 20 0" fill="none" stroke="#fffaf0" stroke-width="3"/><circle cx="${x}" cy="88" r="6" fill="#d9a15b"/></g>`;

const MARACAS = potato('#1f9d63', `${moustache}<path d="M44 69q7 9 14 0Z" fill="${INK}"/>`,
  maraca(15, '#ff5533', 'shake-l') + maraca(86, '#3fd69b', 'shake-r'));

// toute la troupe accélère d'un coup (trajet et instruments), sans se désaligner
function hurry() {
  mariachiTune();
  document.querySelectorAll('.mariachi').forEach(rush);
}

function rush(el: Element) {
  el.getAnimations({ subtree: true }).forEach((a) => a.updatePlaybackRate(3));
}

// traversée avec une montée de 0 à 30° et une ondulation ; reverse : de droite à gauche
export function parade({ reverse = false, shaken = false } = {}) {
  const w = innerWidth, h = innerHeight, size = 84, gap = 78;
  const startX = -size, endX = w + gap * 2 + size;
  const rise = Math.min(Math.tan(Math.random() * Math.PI / 6) * (endX - startX), h - 240);
  const startY = 90 + rise + Math.random() * Math.max(0, h - 240 - rise);
  const waves = 2 + Math.random() * 1.5, amp = 18 + Math.random() * 14;
  const frames = Array.from({ length: 61 }, (_, i) => {
    const t = i / 60, a = t * waves * Math.PI * 2;
    const x = startX + (endX - startX) * t, y = startY - rise * t + Math.sin(a) * amp;
    const tilt = Math.cos(a) * 12;
    return { transform: `translate(${reverse ? w - size - x : x}px, ${y}px) rotate(${reverse ? -tilt : tilt}deg)` };
  });
  const duration = 7000 + Math.random() * 2000, lag = duration * gap / (endX - startX);
  [GUITAR, TRUMPET, MARACAS].forEach((art, i) => {
    const el = document.createElement('div');
    el.className = 'mariachi';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = art;
    if (reverse) el.querySelector('svg')!.style.scale = '-1 1'; // elles regardent où elles vont
    if (shaken) el.style.pointerEvents = 'none'; // ne bloque pas les boutons
    el.addEventListener('pointerdown', hurry); // toucher une patate : l'air des mariachis, et ils pressent le pas
    document.body.append(el);
    el.animate(frames, { duration, delay: i * lag, fill: 'both' }).onfinish = () => el.remove();
    if (shaken) rush(el);
  });
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const busy = () => document.hidden || !!document.querySelector('.intro, dialog[open]');

// secouer le téléphone : un bandeau rapide avec son air ; tant qu'on secoue, il en arrive d'autres
function shaking() {
  let hits = 0, last = 0, nextAt = 0;
  addEventListener('devicemotion', (e) => {
    const a = e.acceleration;
    if (Math.hypot(a?.x ?? 0, a?.y ?? 0, a?.z ?? 0) <= 20) return;
    const now = Date.now();
    hits = now - last > 500 ? 1 : hits + 1;
    last = now;
    // 3 à-coups d'affilée, pour ignorer un simple choc
    if (hits < 3 || now < nextAt || busy()) return;
    nextAt = now + 350;
    mariachiTune(true);
    navigator.vibrate?.(60);
    if (!calm()) parade({ reverse: Math.random() < 0.5, shaken: true });
  });
  // iPhone : l'accès au mouvement se demande pendant un toucher
  const motion = window.DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
  addEventListener('click', () => {
    unlockSfx();
    motion?.requestPermission?.().catch(() => {});
  }, { once: true, capture: true });
}

export function mariachis() {
  shaking();
  const next = (wait: number) => setTimeout(() => {
    if (!document.hidden && !document.querySelector('.intro') && !matchMedia('(prefers-reduced-motion: reduce)').matches) parade();
    next(60_000);
  }, wait);
  next(20_000);
}
