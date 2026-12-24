import { icon } from './icons';

const MUTED = 'vendredapp.muted';
// le fichier répète sa première seconde à la fin : la boucle reste sans coupure malgré les blancs du mp3
const START = 0.5;
const LENGTH = 30.0;

/** Musique de fond : démarre au premier toucher (exigé par le navigateur), coupable par le bouton. */
export function music(): void {
  let context: AudioContext | undefined;
  let muted = localStorage.getItem(MUTED) === '1';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'round sound';

  const show = () => {
    button.innerHTML = icon(muted ? 'mute' : 'sound', 20);
    button.setAttribute('aria-label', muted ? 'Activer la musique' : 'Couper la musique');
  };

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
  }

  const play = () => { if (!muted && !document.hidden) start().catch(() => {}); };

  button.addEventListener('click', () => {
    muted = !muted;
    localStorage.setItem(MUTED, muted ? '1' : '0');
    show();
    if (muted) context?.suspend();
    else play();
  });
  addEventListener('click', (e) => { if (!button.contains(e.target as Node)) play(); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) context?.suspend(); else if (context) play(); });
  show();
  document.body.append(button);
}
