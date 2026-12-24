// Bruitages de l'écran d'arrivée, fabriqués à la volée et calés sur ses animations.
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

/** Croc dans la part de pizza : la mâchoire qui claque, puis la croûte qui craque en petits éclats. */
export function crunch(): void {
  if (musicMuted()) return;
  context ??= new AudioContext();
  context.resume().then(() => {
    tone(0, 190, 70, 0.09, 0.35);
    // [début, durée, volume, hauteur] : des éclats courts et irréguliers
    ([[0, 0.022, 0.8, 3200], [0.028, 0.014, 0.5, 4400], [0.047, 0.02, 0.65, 2300], [0.083, 0.012, 0.3, 3800], [0.105, 0.016, 0.22, 2800]] as const)
      .forEach(([at, length, volume, pitch]) => noise(at, length, volume, pitch, pitch * 0.6));
  }).catch(() => {});
}

/** Une nouvelle part arrive : un petit « bloup » qui monte, puis un tintement. */
export function pizzaBack(): void {
  if (musicMuted()) return;
  context ??= new AudioContext();
  context.resume().then(() => {
    tone(0, 240, 760, 0.16, 0.22);
    tone(0.15, 1319, 1319, 0.25, 0.1);
  }).catch(() => {});
}

// « La Cucaracha » (air traditionnel) à la trompette, avec maracas
let singingUntil = 0;

function trumpet(at: number, freq: number, length: number): void {
  const c = context!;
  const start = c.currentTime + at;
  const source = c.createOscillator(), vibrato = c.createOscillator(), depth = c.createGain();
  const filter = c.createBiquadFilter(), gain = c.createGain();
  source.type = 'sawtooth';
  source.frequency.value = freq;
  vibrato.frequency.value = 6;
  depth.gain.value = freq * 0.012;
  vibrato.connect(depth).connect(source.frequency);
  filter.type = 'lowpass';
  filter.frequency.value = 2600;
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(0.11, start + 0.025);
  gain.gain.setValueAtTime(0.11, start + length * 0.75);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  source.connect(filter).connect(gain).connect(c.destination);
  for (const o of [source, vibrato]) { o.start(start); o.stop(start + length); }
}

export function mariachiTune(): void {
  if (musicMuted() || Date.now() < singingUntil) return;
  singingUntil = Date.now() + 2500;
  context ??= new AudioContext();
  context.resume().then(() => {
    const C = 523.25, D = 587.33, E = 659.25, F = 698.46, A = 880, beat = 0.11;
    // [note, début, durée] en temps
    const notes: [number, number, number][] = [
      [C, 0, 1], [C, 1, 1], [C, 2, 1], [F, 3, 2], [A, 5, 2],
      [C, 8, 1], [C, 9, 1], [C, 10, 1], [F, 11, 2], [A, 13, 2],
      [F, 16, 1], [F, 17, 1], [E, 18, 1], [E, 19, 1], [D, 20, 1], [D, 21, 1], [C, 22, 3],
    ];
    for (const [f, at, len] of notes) {
      trumpet(at * beat, f, len * beat * 0.95);
      trumpet(at * beat, f * 0.794, len * beat * 0.95); // deuxième voix, à la tierce
    }
    for (let i = 0; i < 25; i++) noise(i * beat, 0.05, i % 2 ? 0.1 : 0.18, 6000, 5000);
  }).catch(() => {});
}

/** Les deux chopes qui trinquent : un tintement de verre, puis la mousse. */
export function clink(): void {
  if (musicMuted()) return;
  context ??= new AudioContext();
  context.resume().then(() => {
    [2150, 2870, 4310].forEach((f, i) => tone(0.22, f, f * 0.995, 0.45 - i * 0.1, 0.16 - i * 0.03));
    tone(0.3, 2400, 2390, 0.3, 0.08, 'triangle');
    noise(0.34, 0.35, 0.05, 5000, 2500);
  }).catch(() => {});
}
