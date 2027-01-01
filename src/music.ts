const MUTED = 'vendredapp.muted';
// le fichier répète sa première seconde à la fin : la boucle reste sans coupure malgré les blancs du mp3
const START = 0.5;
const LENGTH = 120.0;

export const musicMuted = () => localStorage.getItem(MUTED) === '1';
let apply = () => {};
let hushed = 0; // la boule disco a son propre air : le fond se tait jusqu'à la fin

export function hushMusic(ms: number): void {
  clearTimeout(hushed);
  hushed = window.setTimeout(() => { hushed = 0; apply(); }, ms);
  apply();
}

export function toggleMusic(): void {
  localStorage.setItem(MUTED, musicMuted() ? '0' : '1');
  apply();
}

/** Musique de fond : démarre au premier toucher (exigé par le navigateur), se coupe depuis « Mon compte ». */
export function music(): void {
  let context: AudioContext | undefined;
  async function start(): Promise<void> {
    if (context) { await context.resume(); return; }
    context = new AudioContext();
    const file = await fetch(`${import.meta.env.BASE_URL}musique.mp3`);
    const source = context.createBufferSource();
    source.buffer = await context.decodeAudioData(await file.arrayBuffer());
    source.loop = true;
    source.loopStart = START;
    source.loopEnd = START + LENGTH;
    const volume = context.createGain();
    volume.gain.value = 0.35;
    source.connect(volume).connect(context.destination);
    source.start();
    if (hushed) await context.suspend();
  }

  const play = () => { if (!musicMuted() && !hushed && !document.hidden) start().catch(() => {}); };

  apply = () => { if (musicMuted() || hushed) context?.suspend(); else play(); };
  addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    // pendant l'écran d'arrivée, seul son bouton lance la musique : les bruitages gardent la place
    if (!target.closest('.intro') || target.closest('button')) play();
  }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) context?.suspend(); else if (context) play(); });
}
