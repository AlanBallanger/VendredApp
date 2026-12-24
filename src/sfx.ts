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

/** Croc dans la part de pizza : trois petits craquements. */
export function crunch(): void {
  if (musicMuted()) return;
  context ??= new AudioContext();
  context.resume().then(() => [0, 0.07, 0.15].forEach((at) => noise(at, 0.06, 0.3, 2600, 700))).catch(() => {});
}
