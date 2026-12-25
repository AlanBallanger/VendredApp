// Le bouton moche du profil : un doigt d'honneur en grande pompe. Toucher l'écran le referme.
import { mariachiTune } from './sfx';

// main vue de dos, dessinée d'un seul contour : pouce replié sur le côté, majeur dressé
const paw = (x: number, side: number) => `<g transform="translate(${x} 228) scale(${side} 1) rotate(-6)">
  <g class="tall">
    <path fill="#f3a646" d="M-22 54C-23 43-30 37-37 29C-48 16-52-5-43-12C-36-17-29-12-28-3C-30-12-30-22-24-27C-18-32-11-29-10-21C-9-36-11-52-10-66C-10-74-6-80 1-80C9-80 12-73 12-65C12-50 12-34 13-21C15-29 22-31 27-28C32-25 33-20 32-14C36-19 43-18 46-12C49-6 47 3 46 10C44 24 38 33 29 40C24 44 23 48 23 54"/>
    <g fill="none" stroke-width="4">
      <path d="M-28-3C-28 8-23 15-14 19M-10-21C-8-12-8-5-11 2M13-21C11-12 12-4 15 2M32-14C30-6 31 0 33 5"/>
      <path d="M-4-43q5 3 11 0M-3-37q4 2 9 0M-26-10q6-4 12-1M17-11q6-4 11 0M36-3q4-3 7 0" stroke-width="3"/>
    </g>
    <path d="M-5-65C-5-77 8-77 8-65L7-58Q1-55-4-58Z" fill="#ffd9d0" stroke-width="3"/>
  </g></g>`;

// avant-bras : sort du flanc (sans trait à l'épaule) et se prolonge dans le poignet
const arm = (flip = '') => `<g transform="${flip}"><path d="M35 276C36 318 82 322 112 292L110 240C96 248 88 262 80 276Z" fill="#f3a646" stroke="none"/>
  <path d="M35 276C36 318 82 322 112 292M110 240C96 248 88 262 80 278" fill="none"/></g>`;

// un shiba tout rond, au trait de l'application
const DOG = `<svg viewBox="0 0 300 340" aria-hidden="true">
  <defs><radialGradient id="fur" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#ffc56b"/><stop offset="1" stop-color="#ee9431"/></radialGradient></defs>
  <g stroke="#3a1a1a" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="url(#fur)">
    <path d="M206 278c46 8 72-28 56-56-12-20-44-14-40 8 3 14 20 12 20 2 12 16-6 34-32 24Z"/>
    <path d="M86 214c-24 32-34 74-16 96 20 22 140 22 160 0 18-22 8-64-16-96Z"/>
    <path d="M118 232c-18 26-20 62-4 78q36 12 72 0c16-16 14-52-4-78Z" fill="#fff3dc" stroke="none"/>
    <ellipse cx="108" cy="318" rx="30" ry="17" fill="#fff3dc"/><ellipse cx="192" cy="318" rx="30" ry="17" fill="#fff3dc"/>
    <path d="M70 92C54 56 54 22 68 18s46 16 64 40ZM230 92c16-36 16-70 2-74s-46 16-64 40Z"/>
    <path d="M76 74c-8-22-8-38-1-40s23 8 33 21ZM224 74c8-22 8-38 1-40s-23 8-33 21Z" fill="#ffb3b0" stroke="none"/>
    <path d="M150 46c66 0 102 40 106 90 2 18 14 28 12 34-3 8-18 4-22 8-16 32-52 48-96 48s-80-16-96-48c-4-4-19 0-22-8-2-6 10-16 12-34 4-50 40-90 106-90Z"/>
    <path d="M58 168c6-28 40-38 62-22q14 8 30-6 16 14 30 6c22-16 56-6 62 22-6 34-46 54-92 54s-86-20-92-54Z" fill="#fff3dc" stroke="none"/>
    <g fill="#fff3dc" stroke="none"><ellipse cx="103" cy="93" rx="14" ry="9" transform="rotate(-20 103 93)"/><ellipse cx="197" cy="93" rx="14" ry="9" transform="rotate(20 197 93)"/></g>
    <g fill="#3a1a1a" stroke-width="4"><path d="M80 134q20-26 50-8-24-4-50 8ZM220 134q-20-26-50-8 24-4 50 8Z"/></g>
    <g fill="#ff7f8c" stroke="none" opacity=".65"><ellipse cx="76" cy="162" rx="17" ry="10"/><ellipse cx="224" cy="162" rx="17" ry="10"/></g>
    <path d="M108 164q42 16 84 0c-2 30-18 46-42 46s-40-16-42-46Z" fill="#7a2230"/>
    <path d="M115 169l7 11 7-7M185 169l-7 11-7-7" fill="#fff" stroke-width="3"/>
    <path d="M132 186q18-12 36 0c2 26 8 50-10 56s-28-24-26-56Z" fill="#ff8a9d" stroke-width="4"/><path d="M150 188q0 24 6 38" fill="none" stroke-width="3"/>
    <path d="M136 150q14-9 28 0c0 9-9 16-14 16s-14-7-14-16Z" fill="#3a1a1a"/><path d="M150 164v8M106 158q14 18 44 14 30 4 44-14" fill="none"/>
    <path d="M143 151q5-3 10-1" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
    ${arm()}${arm('matrix(-1 0 0 1 300 0)')}
    ${paw(52, 1)}${paw(248, -1)}
  </g></svg>`;

export function finger(): void {
  const show = document.createElement('div');
  show.className = 'finger';
  show.setAttribute('role', 'img');
  show.setAttribute('aria-label', 'Un chien qui fait deux doigts d’honneur');
  show.innerHTML = `<div class="rays"></div><div class="ring"></div><div class="ring late"></div>
    ${Array.from({ length: 24 }, (_, i) => `<i style="--a:${i * 15}deg;--d:${(i % 4) * 0.07}s;--c:${['#ffcf24', '#ff8ecb', '#3fd69b', '#fffaf0'][i % 4]}"></i>`).join('')}
    <div class="hand">${DOG}</div><strong>F*** YOU</strong>`;
  const close = () => { clearTimeout(timer); show.remove(); };
  const timer = window.setTimeout(close, 5000);
  show.addEventListener('click', close);
  addEventListener('hashchange', close, { once: true });
  document.body.append(show);
  mariachiTune(true);
  navigator.vibrate?.([60, 60, 60, 60, 300]);
}
