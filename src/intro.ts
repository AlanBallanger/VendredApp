import './intro.css';
import { sounds } from './sfx';
import { fridays, parse, today } from './dates';
import { icon, type IconName } from './icons';
import { POPPER } from './tabart';

const SEEN = 'vendredapp.intro';
const COLORS = ['#ff7a59', '#ffc94d', '#7bd88f', '#4fd1c5', '#6aa9ff', '#a78bfa', '#f472b6'];
const FLOATING: IconName[] = ['pizza', 'beer', 'wine', 'music', 'party', 'cake', 'popcorn', 'soda', 'star', 'heart', 'moon', 'zap'];

type Bit = { x: number; y: number; vx: number; vy: number; spin: number; angle: number; size: number; color: string; life: number };

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)]!;

function countdown(): string {
  const days = Math.round((parse(fridays(1)[0]!).getTime() - parse(today()).getTime()) / 86_400_000);
  if (days === 0) return "C'est vendredi !";
  return days === 1 ? "Vendredi, c'est demain" : `Plus que ${days} jours avant vendredi`;
}

export function confetti(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')!;
  const bits: Bit[] = [];
  let frame = 0;

  const resize = () => {
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = innerWidth * ratio;
    canvas.height = innerHeight * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  const tick = () => {
    context.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = bits.length - 1; i >= 0; i--) {
      const bit = bits[i]!;
      bit.vy += 0.22;
      bit.vx *= 0.985;
      bit.vy *= 0.985;
      bit.x += bit.vx;
      bit.y += bit.vy;
      bit.angle += bit.spin;
      bit.life -= 1;
      if (bit.life <= 0 || bit.y > innerHeight + 20) { bits.splice(i, 1); continue; }
      context.save();
      context.translate(bit.x, bit.y);
      context.rotate(bit.angle);
      context.globalAlpha = Math.min(1, bit.life / 40);
      context.fillStyle = bit.color;
      context.fillRect(-bit.size / 2, -bit.size / 4, bit.size, (bit.size / 2) * Math.abs(Math.cos(bit.angle * 2)) + 1);
      context.restore();
    }
    frame = bits.length ? requestAnimationFrame(tick) : 0;
  };

  resize();
  addEventListener('resize', resize);

  return {
    burst(x: number, y: number, count: number, power: number) {
      for (let i = 0; i < count; i++) {
        const direction = Math.random() * Math.PI * 2;
        const speed = Math.random() * power + 2;
        bits.push({
          x, y, vx: Math.cos(direction) * speed, vy: Math.sin(direction) * speed - power / 2,
          spin: (Math.random() - 0.5) * 0.3, angle: Math.random() * Math.PI, size: Math.random() * 8 + 6,
          color: pick(COLORS), life: 90 + Math.random() * 60,
        });
      }
      if (!frame) frame = requestAnimationFrame(tick);
    },
    stop() {
      cancelAnimationFrame(frame);
      removeEventListener('resize', resize);
    },
  };
}

export function intro(onEnter: () => void): void {
  if (sessionStorage.getItem(SEEN)) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const screen = document.createElement('div');
  screen.className = 'intro';
  screen.setAttribute('role', 'dialog');
  screen.setAttribute('aria-label', 'Bienvenue sur VendredApp');
  const floating = FLOATING.map((name, i) =>
    `<span style="--x:${(i * 37) % 92}%;--time:${7 + (i % 5)}s;--delay:-${(i * 1.7) % 9}s;--c:${COLORS[i % COLORS.length]}">${icon(name, 26 + (i % 3) * 8)}</span>`).join('');
  const letters = [...'VendredApp'].map((letter, i) => `<b style="--i:${i}">${letter}</b>`).join('');
  screen.innerHTML = `<div class="beams"></div><div class="floating">${floating}</div><canvas></canvas>
    <div class="stage">
      <div class="ball"><i></i><i></i><i></i>${POPPER}</div>
      <h1 aria-label="VendredApp">${letters}</h1>
      <p>${countdown()}</p>
      <button>Entrez dans votre Vendrespace</button>
    </div>`;
  document.body.append(screen);
  document.body.classList.add('locked');

  const effects = confetti(screen.querySelector('canvas')!);
  const schedule = () => calm ? [] : [
    window.setTimeout(() => effects.burst(innerWidth / 2, innerHeight * 0.35, 140, 12), 650),
    window.setTimeout(() => effects.burst(innerWidth * 0.15, innerHeight * 0.6, 50, 9), 1500),
    window.setTimeout(() => effects.burst(innerWidth * 0.85, innerHeight * 0.55, 50, 9), 1850),
  ];
  let timers = schedule();
  const leaveSound = sounds(screen, () => {
    timers.forEach(clearTimeout);
    screen.getAnimations({ subtree: true }).forEach((a) => { a.currentTime = 0; });
    timers = schedule();
  });
  screen.addEventListener('pointerdown', (e) => {
    if (!calm && !(e.target as HTMLElement).closest('button')) effects.burst(e.clientX, e.clientY, 40, 7);
  });

  const button = screen.querySelector('button')!;
  button.focus({ preventScroll: true });
  button.addEventListener('click', () => {
    button.disabled = true;
    sessionStorage.setItem(SEEN, '1');
    leaveSound();
    timers.forEach(clearTimeout);
    const box = button.getBoundingClientRect();
    if (!calm) effects.burst(box.left + box.width / 2, box.top, 180, 15);
    navigator.vibrate?.(30);
    screen.style.setProperty('--from', `${box.top + box.height / 2}px`);
    window.setTimeout(() => { screen.classList.add('leaving'); onEnter(); }, calm ? 0 : 450);
    window.setTimeout(() => {
      effects.stop();
      screen.remove();
      document.body.classList.remove('locked');
    }, calm ? 50 : 1250);
  });
}
