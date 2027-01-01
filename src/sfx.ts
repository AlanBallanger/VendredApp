// Bruitages de l'écran d'arrivée, fabriqués à la volée et calés sur ses animations.
import biteUrl from './assets/bite.mp3';
import { musicMuted } from './music';

let context: AudioContext | undefined;

function tone(at: number, from: number, to: number, length: number, volume: number, type: OscillatorType = 'sine'): void {
  const c = context!;
  const start = c.currentTime + at;
  const source = c.createOscillator();
  const gain = c.createGain();
  source.type = type;
  source.frequency.setValueAtTime(from, start);
  source.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  source.connect(gain).connect(c.destination);
  source.start(start);
  source.stop(start + length);
}

function noise(at: number, length: number, volume: number, from: number, to: number): void {
  const c = context!;
  const start = c.currentTime + at;
  const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * length), c.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const source = c.createBufferSource();
  const filter = c.createBiquadFilter();
  const gain = c.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  source.connect(filter).connect(gain).connect(c.destination);
  source.start(start);
}

const burst = (at: number, volume: number) => {
  noise(at, 0.25, volume, 1800, 500);
  [2093, 2637, 3136, 3951].forEach((f, i) => tone(at + 0.06 + i * 0.05, f, f, 0.18, volume / 5));
};

function arrival(): void {
  noise(0, 0.6, 0.2, 300, 2500); // les rayons s'ouvrent
  tone(0.05, 180, 720, 0.35, 0.25); // la boule surgit
  [...'VendredApp'].forEach((_, i) => tone(0.45 + i * 0.06, 520 + i * 70, 260 + i * 35, 0.12, 0.18, 'triangle')); // les lettres tombent
  burst(0.65, 0.35); // grands confettis
  noise(1.05, 0.3, 0.08, 500, 1800); // le texte monte
  tone(1.3, 880, 880, 0.3, 0.15); // le bouton arrive
  burst(1.5, 0.2);
  burst(1.85, 0.2);
}

function departure(): void {
  [523, 659, 784, 1047].forEach((f, i) => tone(i * 0.07, f, f, 0.3, 0.14, 'square'));
  burst(0, 0.3);
  noise(0.45, 0.8, 0.25, 3000, 200); // le rideau se referme
}

/** `replay` remet l'animation au début quand le navigateur n'a laissé passer le son qu'au premier toucher. */
export function sounds(screen: HTMLElement, replay: () => void): () => void {
  if (musicMuted()) return () => {};
  context ??= new AudioContext();
  const ready = context.state === 'running';
  if (ready) arrival();
  else screen.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('button')) return;
    context!.resume().then(() => { replay(); arrival(); }).catch(() => {});
  }, { once: true });
  return () => { context!.resume().then(departure).catch(() => {}); };
}

/** Petit « pop » à chaque appui sur un bouton ou un lien ; coupé en même temps que la musique. */
export function taps(): void {
  addEventListener('click', (e) => {
    const target = (e.target as Element).closest('button, a, label, summary');
    if (!target || target.closest('.intro') || musicMuted()) return;
    context ??= new AudioContext();
    context.resume().then(() => tone(0, 620, 310, 0.07, 0.12)).catch(() => {});
  }, true);
}

// le fichier contient deux croquements séparés par du silence : on en tire un au hasard
const CRUNCHES = [1.12, 2.78] as const;
const bite = new Audio(biteUrl);
bite.preload = 'auto';
bite.volume = 0.1;
let hush = 0;

/** Croc dans la part de pizza. */
export function crunch(): void {
  if (musicMuted()) return;
  clearTimeout(hush);
  bite.currentTime = CRUNCHES[Math.floor(Math.random() * CRUNCHES.length)]!;
  bite.play().then(() => { hush = window.setTimeout(() => bite.pause(), 600); }).catch(() => {});
}

/** Une nouvelle part arrive : un petit « bloup » qui monte, puis un tintement. */
export function pizzaBack(): void {
  if (musicMuted()) return;
  context ??= new AudioContext();
  context.resume().then(() => {
    tone(0, 240, 760, 0.16, 0.16);
    tone(0.15, 1319, 1319, 0.25, 0.07);
  }).catch(() => {});
}

// « La Cucaracha » (air traditionnel) à la trompette, avec maracas
let singingUntil = 0;

// cuivre : deux voix à peine désaccordées, attaque qui « s'ouvre », vibrato seulement sur les notes tenues
function trumpet(at: number, freq: number, length: number, volume: number): void {
  const c = context!;
  const start = c.currentTime + at, end = start + length;
  const open = c.createBiquadFilter(), body = c.createBiquadFilter(), gain = c.createGain();
  const vibrato = c.createOscillator(), depth = c.createGain();
  open.type = 'lowpass';
  open.frequency.setValueAtTime(700, start);
  open.frequency.exponentialRampToValueAtTime(5200, start + 0.035);
  open.frequency.exponentialRampToValueAtTime(2300, end);
  body.type = 'peaking';
  body.frequency.value = 1300;
  body.gain.value = 8;
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.018);
  gain.gain.exponentialRampToValueAtTime(volume * 0.65, start + length * 0.6);
  gain.gain.exponentialRampToValueAtTime(0.001, end);
  vibrato.frequency.value = 6.5;
  depth.gain.setValueAtTime(0, start);
  depth.gain.linearRampToValueAtTime(length > 0.18 ? freq * 0.022 : 0, end);
  vibrato.connect(depth);
  for (const detune of [-5, 6]) {
    const source = c.createOscillator();
    source.type = 'sawtooth';
    source.detune.value = detune;
    source.frequency.setValueAtTime(freq * 0.95, start); // la note est « attrapée » par en dessous
    source.frequency.exponentialRampToValueAtTime(freq, start + 0.035);
    depth.connect(source.frequency);
    source.connect(open);
    source.start(start);
    source.stop(end);
  }
  open.connect(body).connect(gain).connect(c.destination);
  vibrato.start(start);
  vibrato.stop(end);
}

// le son n'a le droit de démarrer qu'après un toucher : on l'ouvre au premier, pour les secousses
export function unlockSfx(): void {
  context ??= new AudioContext();
  context.resume().catch(() => {});
}

export function mariachiTune(overlap = false): void {
  if (musicMuted() || (!overlap && Date.now() < singingUntil)) return;
  singingUntil = Date.now() + 3000;
  context ??= new AudioContext();
  context.resume().then(() => {
    const beat = 0.115;
    const A4 = 440, Bb = 466.16, C = 523.25, D = 587.33, E = 659.25, F = 698.46, A = 880;
    // [note, seconde trompette (tierce de la gamme), début, durée] en temps
    const notes: [number, number, number, number][] = [
      [C, A4, 0, 1], [C, A4, 1, 1], [C, A4, 2, 1], [F, C, 3, 2], [A, F, 5, 2],
      [C, A4, 8, 1], [C, A4, 9, 1], [C, A4, 10, 1], [F, C, 11, 2], [A, F, 13, 2],
      [F, D, 16, 1], [F, D, 17, 1], [E, C, 18, 1], [E, C, 19, 1], [D, Bb, 20, 1], [D, Bb, 21, 1], [C, A4, 22, 4],
    ];
    for (const [high, low, at, len] of notes) {
      const length = len * beat * (len > 1 ? 0.95 : 0.7); // notes brèves bien détachées
      trumpet(at * beat, high, length, 0.075);
      trumpet(at * beat + 0.008, low, length, 0.045);
    }
    // guitarrón sur les temps, coups de guitare à contretemps, maracas
    ([[3, 87.31], [7, 130.81], [11, 87.31], [15, 130.81], [19, 130.81], [22, 87.31]] as const)
      .forEach(([at, f]) => tone(at * beat, f * 2, f * 1.98, 0.3, 0.22, 'triangle'));
    [5, 9, 13, 17, 21, 24].forEach((at) => {
      const chord = at < 15 ? [349.23, 440, 523.25] : at < 22 ? [329.63, 392, 466.16] : [349.23, 440, 523.25];
      chord.forEach((f, i) => tone(at * beat + i * 0.012, f, f, 0.14, 0.05, 'triangle'));
    });
    for (let i = 0; i < 26; i++) noise(i * beat, 0.045, i % 2 ? 0.05 : 0.09, 6500, 5500);
  }).catch(() => {});
}

/** Les deux chopes qui trinquent : un tintement de verre, puis la mousse. `round` (1 à 4) monte la violence. */
export function clink(round: number): void {
  if (musicMuted()) return;
  context ??= new AudioContext();
  context.resume().then(() => {
    const force = [0.5, 0.85, 1.3, 1.9][round - 1]!;
    [2150, 2870, 4310].forEach((f, i) => tone(0.22, f, f * 0.995, 0.45 - i * 0.1, (0.16 - i * 0.03) * force));
    tone(0.3, 2400, 2390, 0.3, 0.08 * force, 'triangle');
    noise(0.34, 0.35, 0.05 * force, 5000, 2500);
    if (round >= 3) tone(0.22, 190, 70, 0.18, 0.12 * force, 'triangle'); // le verre cogne
  }).catch(() => {});
}

/** Les chopes se brisent : le choc, le verre qui éclate, les morceaux qui retombent. */
export function shatter(): void {
  if (musicMuted()) return;
  context ??= new AudioContext();
  context.resume().then(() => {
    tone(0.22, 220, 60, 0.22, 0.4, 'triangle');
    noise(0.22, 0.45, 0.4, 7000, 2500);
    [2390, 3170, 3960, 4750, 5600, 6320].forEach((f, i) => tone(0.22 + i * 0.012, f, f * 0.97, 0.3, 0.14));
    [0.5, 0.6, 0.68, 0.79, 0.86, 0.98, 1.1].forEach((at, i) => tone(at, 3200 + ((i * 977) % 2200), 3000, 0.09, 0.11 - i * 0.012));
  }).catch(() => {});
}

// bruitages des surprises cachées
function play(run: () => void): void {
  if (musicMuted()) return;
  context ??= new AudioContext();
  context.resume().then(run).catch(() => {});
}

export const disco = () => play(() => {
  for (let i = 0; i < 28; i++) {
    const at = i * 0.125;
    if (i % 4 === 0) tone(at, 150, 45, 0.18, 0.3);
    if (i % 4 === 2) noise(at, 0.06, 0.12, 8000, 6000);
    const bass = [110, 110, 220, 110, 131, 131, 262, 147][i % 8]!;
    tone(at, bass, bass, 0.09, 0.08, 'square');
  }
});

/** Un ressort : la note descend en tremblotant, de moins en moins. */
function boing(at: number, freq: number, length: number, volume: number): void {
  const c = context!;
  const start = c.currentTime + at, end = start + length;
  const source = c.createOscillator(), wobble = c.createOscillator();
  const depth = c.createGain(), gain = c.createGain();
  source.type = 'triangle';
  source.frequency.setValueAtTime(freq, start);
  source.frequency.exponentialRampToValueAtTime(freq / 2.5, end);
  wobble.frequency.setValueAtTime(18, start);
  wobble.frequency.linearRampToValueAtTime(9, end);
  depth.gain.setValueAtTime(freq * 0.45, start);
  depth.gain.exponentialRampToValueAtTime(1, end);
  wobble.connect(depth).connect(source.frequency);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, end);
  source.connect(gain).connect(c.destination);
  for (const node of [source, wobble]) { node.start(start); node.stop(end); }
}

// façon dessin animé : la flûte à coulisse qui monte en trois fois, le coup de klaxon, le ressort, puis tout retombe
export const sneeze = () => play(() => {
  tone(0, 330, 520, 0.12, 0.2);
  tone(0.17, 420, 700, 0.13, 0.24);
  tone(0.34, 520, 1500, 0.2, 0.28);
  noise(0.55, 0.28, 0.7, 6000, 500);
  tone(0.55, 392, 196, 0.26, 0.16, 'sawtooth');
  tone(0.55, 415, 208, 0.26, 0.16, 'square');
  tone(0.55, 140, 40, 0.3, 0.45);
  boing(0.72, 520, 0.9, 0.3);
  [1568, 1175, 880].forEach((f, i) => tone(2.05 + i * 0.09, f, f * 1.5, 0.07, 0.14)); // les accessoires se reposent
});

export const splat = () => play(() => {
  noise(0, 0.22, 0.45, 900, 150);
  tone(0, 200, 50, 0.2, 0.35);
  tone(0.9, 500, 120, 1.2, 0.05, 'sawtooth'); // le couinement de la glissade
});

export const snore = () => play(() => {
  for (const at of [0, 1.1]) {
    noise(at, 0.7, 0.16, 180, 320);
    tone(at + 0.75, 500, 750, 0.25, 0.06);
  }
});

export const startle = () => play(() => { tone(0, 400, 1200, 0.18, 0.22, 'square'); });

export const cork = () => play(() => {
  tone(0, 700, 180, 0.09, 0.3);
  noise(0, 0.05, 0.25, 2500, 1200);
});
