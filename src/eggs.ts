// Cinq surprises cachées : boule disco, éternuement, pizza volante, dodo et pluie de bouchons.
import type { Profile } from './db';
import { hushMusic } from './music';
import { ACCESSORIES, parseRobot, robot } from './robot';
import { cork, disco, pizzaBack, snore, sneeze, splat, startle } from './sfx';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (min: number, max: number) => min + Math.random() * (max - min);

function add(className: string, html = ''): HTMLElement {
  const el = document.createElement('div');
  el.className = className;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = html;
  document.body.append(el);
  return el;
}

const done = (a: Animation) => a.finished.catch(() => {});

/** Appui long : le toucher qui suit ne compte pas comme un clic (pas de lien suivi, pas de chopes qui trinquent). */
let swallow = false;
function longPress(selector: string, run: (el: Element) => void): void {
  let timer = 0, x = 0, y = 0;
  const stop = () => clearTimeout(timer);
  addEventListener('pointerdown', (e) => {
    const el = (e.target as Element).closest?.(selector);
    stop();
    if (!el) return;
    x = e.clientX;
    y = e.clientY;
    timer = window.setTimeout(() => { swallow = true; navigator.vibrate?.(30); run(el); }, 550);
  });
  addEventListener('pointermove', (e) => { if (Math.hypot(e.clientX - x, e.clientY - y) > 12) stop(); });
  addEventListener('pointerup', stop);
  addEventListener('pointercancel', stop);
  addEventListener('contextmenu', (e) => { if ((e.target as Element).closest?.(selector)) e.preventDefault(); });
}

// 1. quatre tapes sur « VendredApp » : la boule descend
function discoBall(): void {
  let taps = 0, last = 0;
  addEventListener('click', (e) => {
    const title = (e.target as Element).closest?.('.top h1');
    if (!title || title.textContent !== 'VendredApp') return;
    taps = e.timeStamp - last < 900 ? taps + 1 : 1;
    last = e.timeStamp;
    if (taps < 4 || document.querySelector('.disco')) return;
    taps = 0;
    const tiles = Array.from({ length: 48 }, (_, i) => `<i style="--d:${(i % 7) * -0.17}s"></i>`).join('');
    const spots = Array.from({ length: 16 }, () => `<b style="left:${rand(0, 94)}%;top:${rand(8, 92)}%;--c:${['#ff3d6e', '#ffcf24', '#3fd69b', '#5fd4f0', '#a78bfa'][Math.floor(rand(0, 5))]};--d:${rand(-1, 0)}s"></b>`).join('');
    const club = add(`disco${calm() ? ' still' : ''}`, `<div class="rays"></div>${spots}<div class="mirror"><span>${tiles}</span></div>`);
    disco();
    hushMusic(3600);
    setTimeout(() => { club.classList.add('out'); setTimeout(() => club.remove(), 600); }, 3000);
  });
}

// 2. appui long sur sa propre tête : Atchoum, les accessoires s'envolent puis retombent
function achoo(link: Element, me: Profile): void {
  const head = link.querySelector<HTMLElement>('.avatar');
  if (!head || document.querySelector('.flying')) return;
  sneeze();
  if (calm()) return;
  const bot = parseRobot(me.icon);
  const box = head.getBoundingClientRect();
  head.animate([
    { transform: 'none' },
    { offset: 0.45, transform: 'scale(1.18) rotate(-12deg)' },
    { offset: 0.55, transform: 'scale(.85) rotate(16deg)' },
    { offset: 0.75, transform: 'rotate(-6deg)' },
    { transform: 'none' },
  ], 1100);
  setTimeout(() => {
    const word = add('achoo', 'Atchoum !');
    word.style.top = `${box.bottom + 4}px`;
    void done(word.animate([{ opacity: 0, transform: 'scale(.4)' }, { offset: 0.2, opacity: 1, transform: 'scale(1.15) rotate(-6deg)' }, { offset: 0.8, opacity: 1 }, { opacity: 0 }], 1300)).then(() => word.remove());
    if (!bot || !bot.wears.length) return;
    const size = box.width;
    const before = head.innerHTML;
    head.innerHTML = robot({ ...bot, wears: [] }, me.color, Math.round(size));
    const flights = bot.wears.map((key, i) => {
      const item = ACCESSORIES[key]!;
      const piece = add('flying', `<svg viewBox="0 -4 64 72" width="${size}" height="${size}" stroke="#170f33" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${`${item.back ?? ''}${item.art}`.split('%h').join(bot.hair).split('%t').join(me.color)}</svg>`);
      piece.style.left = `${box.left}px`;
      piece.style.top = `${box.top}px`;
      const dx = -rand(40, innerWidth * 0.75) + i * 20, dy = rand(90, 260), spin = rand(-540, 540);
      return done(piece.animate([
        { transform: 'none', easing: 'cubic-bezier(.1,.7,.3,1)' },
        { offset: 0.3, transform: `translate(${dx * 0.7}px, ${dy * 0.5}px) rotate(${spin * 0.6}deg) scale(1.3)`, easing: 'ease-in' },
        { offset: 0.55, transform: `translate(${dx}px, ${dy}px) rotate(${spin}deg) scale(1.3)` },
        { offset: 0.72, transform: `translate(${dx}px, ${dy}px) rotate(${spin}deg) scale(1.3)`, easing: 'ease-in-out' },
        { transform: 'none' },
      ], 2400)).then(() => piece.remove());
    });
    void Promise.all(flights).then(() => { head.innerHTML = before; });
  }, 550);
}

// 3. la pizza se lance au doigt, s'écrase sur l'écran et glisse
function pizzaThrow(): void {
  let from: { x: number; y: number; t: number; el: SVGElement } | undefined;
  let ghost: HTMLElement | undefined;
  const carry = (x: number, y: number) => { ghost!.style.transform = `translate(${x - ghost!.offsetWidth / 2}px, ${y - ghost!.offsetHeight / 2}px) rotate(18deg)`; };
  // sinon le doigt fait défiler la page au lieu d'emporter la part
  addEventListener('touchstart', (e) => { if ((e.target as Element).closest?.('.decor .pizza')) e.preventDefault(); }, { passive: false });
  addEventListener('touchend', (e) => {
    // le toucher retenu ne produit plus de clic tout seul : on le rend à la pizza pour qu'on puisse toujours la croquer
    const el = e.target as Element;
    if (el.closest?.('.decor .pizza') && !swallow) el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  addEventListener('pointerdown', (e) => {
    const el = (e.target as Element).closest?.<SVGElement>('.decor .pizza');
    if (el && !el.classList.contains('gone') && !document.querySelector('.thrown')) from = { x: e.clientX, y: e.clientY, t: e.timeStamp, el };
  });
  addEventListener('pointermove', (e) => {
    if (!from) return;
    if (!ghost) {
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 14) return;
      swallow = true;
      // la copie a son propre masque de bouchées : celui de l'originale, cachée, effacerait toute la part
      ghost = add('thrown', from.el.outerHTML.replace(/id="bites"/g, 'id="bites-lancee"').replace(/#bites\b/g, '#bites-lancee'));
      from.el.style.visibility = 'hidden';
    }
    carry(e.clientX, e.clientY);
  });
  const release = (e: PointerEvent) => {
    const start = from;
    from = undefined;
    if (!start || !ghost) return;
    const piece = ghost;
    ghost = undefined;
    const ms = Math.max(120, e.timeStamp - start.t);
    const w = piece.offsetWidth, h = piece.offsetHeight;
    const x = Math.max(8, Math.min(innerWidth - w - 8, e.clientX - w / 2 + ((e.clientX - start.x) / ms) * 220));
    const y = Math.max(60, Math.min(innerHeight * 0.6, e.clientY - h / 2 + ((e.clientY - start.y) / ms) * 220));
    const begin = piece.style.transform;
    const at = (dy: number, sx: number, sy: number) => `translate(${x}px, ${y + dy}px) rotate(18deg) scale(${sx}, ${sy})`;
    const restore = () => {
      piece.remove();
      start.el.style.visibility = '';
      start.el.classList.remove('back');
      void start.el.getBoundingClientRect();
      start.el.classList.add('back');
      pizzaBack();
    };
    void done(piece.animate([{ transform: begin }, { transform: at(0, 1.5, 1.5) }], { duration: calm() ? 1 : 280, easing: 'ease-in', fill: 'forwards' })).then(() => {
      splat();
      navigator.vibrate?.(60);
      const sauce = add('sauce', Array.from({ length: 12 }, () => { const s = rand(10, 38); return `<i style="left:${rand(-40, 110)}px;top:${rand(-40, 110)}px;width:${s}px;height:${s * rand(0.8, 1.2)}px"></i>`; }).join(''));
      sauce.style.left = `${x + w / 2 - 50}px`;
      sauce.style.top = `${y + h / 2 - 50}px`;
      void done(sauce.animate([{ transform: 'scale(.3)', opacity: 1 }, { offset: 0.06, transform: 'scale(1)', opacity: 1 }, { offset: 0.75, opacity: 1 }, { opacity: 0 }], { duration: 3800 })).then(() => sauce.remove());
      const fall = innerHeight - y + h;
      void done(piece.animate([
        { transform: at(0, 1.9, 1.15) },
        { offset: 0.08, transform: at(0, 1.5, 1.5) },
        { offset: 0.25, transform: at(8, 1.5, 1.5), easing: 'ease-in' },
        { offset: 0.5, transform: at(fall * 0.22, 1.4, 1.65), easing: 'ease-out' },
        { offset: 0.62, transform: at(fall * 0.28, 1.5, 1.5), easing: 'ease-in' },
        { transform: at(fall + h, 1.4, 1.7) },
      ], { duration: 3200, fill: 'forwards' })).then(restore);
    });
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
}

// 4. téléphone face contre table : au retour, toutes les têtes dorment puis se réveillent en sursaut
function nap(people: () => Profile[]): void {
  let since = 0, busy = false;
  const heads = () => [...document.querySelectorAll<HTMLElement>('.avatar.bot')].flatMap((el) => {
    const who = people().find((p) => p.name === el.title);
    const bot = who && parseRobot(who.icon);
    return bot ? [{ el, who, bot, size: Math.round(el.getBoundingClientRect().width) || 40 }] : [];
  });
  const wake = () => {
    busy = true;
    const list = heads().map((h) => ({ ...h, before: h.el.innerHTML }));
    const zzz = list.flatMap(({ el, who, bot, size }) => {
      el.innerHTML = robot({ ...bot, mood: 'dodo' }, who.color, size);
      const box = el.getBoundingClientRect();
      if (!box.width || box.bottom < 0 || box.top > innerHeight) return [];
      const z = add('zzz', '<span>z</span><span>z</span><span>Z</span>');
      z.style.left = `${box.left + box.width * 0.6}px`;
      z.style.top = `${box.top - 14}px`;
      return [z];
    });
    snore();
    setTimeout(() => {
      zzz.forEach((z) => z.remove());
      startle();
      navigator.vibrate?.(80);
      for (const { el, who, bot, size } of list) {
        el.innerHTML = robot({ ...bot, mood: 'surpris' }, who.color, size);
        if (!calm()) el.animate([{ translate: '0 0' }, { translate: '0 -16px' }, { translate: '0 0' }, { translate: '0 -5px' }, { translate: '0 0' }], 600);
      }
      setTimeout(() => { for (const { el, before } of list) el.innerHTML = before; busy = false; }, 900);
    }, 2200);
  };
  // le capteur ne prévient que quand le téléphone bouge : posé immobile il se tait (et l'écran peut s'éteindre).
  // La durée se mesure donc au moment où on le reprend.
  addEventListener('deviceorientation', (e) => {
    if (e.beta === null) return;
    const down = Math.abs(e.beta) > 150 && Math.abs(e.gamma ?? 90) < 35;
    if (down) since ||= Date.now();
    else if (since && Math.abs(e.beta) < 110 && !document.hidden) {
      const long = Date.now() - since > 1200;
      since = 0;
      if (long && !busy) wake();
    }
  });
}

// 5. appui long sur les bières : les bouchons sautent et rebondissent partout
function corks(beers: Element): void {
  if (document.querySelector('.cork')) return;
  const box = beers.getBoundingClientRect();
  if (calm()) { cork(); return; }
  const list = Array.from({ length: 12 }, (_, i) => ({
    el: undefined as HTMLElement | undefined, wait: i * 110,
    x: box.left + box.width * 0.35, y: Math.min(box.top, innerHeight - 60),
    vx: -rand(1, 9), vy: -rand(11, 20), r: rand(0, 360), vr: rand(-16, 16),
  }));
  let begin = 0, last = 0;
  const frame = (now: number) => {
    begin ||= now;
    const step = Math.min(2.5, (now - (last || now)) / 16.7);
    last = now;
    const over = now - begin > 4200;
    let alive = false;
    for (const c of list) {
      if (!c.el) {
        if (now - begin < c.wait) { alive = true; continue; }
        c.el = add('cork');
        cork();
      }
      c.vy += 0.5 * step;
      c.x += c.vx * step;
      c.y += c.vy * step;
      c.r += c.vr * step;
      if (c.x < 0 || c.x > innerWidth - 22) { c.vx = -c.vx * 0.85; c.x = Math.max(0, Math.min(innerWidth - 22, c.x)); }
      if (c.y < 0) { c.vy = Math.abs(c.vy) * 0.6; c.y = 0; }
      // à la fin, le sol disparaît et tout tombe hors de l'écran
      if (!over && c.y > innerHeight - 30) { c.y = innerHeight - 30; c.vy = -Math.abs(c.vy) * 0.72; c.vx *= 0.95; c.vr *= 0.8; }
      c.el.style.transform = `translate(${c.x}px, ${c.y}px) rotate(${c.r}deg)`;
      if (c.y < innerHeight + 40) alive = true;
      else c.el.style.display = 'none';
    }
    if (alive) requestAnimationFrame(frame);
    else list.forEach((c) => c.el?.remove());
  };
  requestAnimationFrame(frame);
}

export function eggs(me: () => Profile | undefined, people: () => Profile[]): void {
  // après un appui long ou un lancer, le clic qui suit ne fait rien ; le toucher suivant redevient normal
  addEventListener('pointerdown', () => { swallow = false; }, true);
  addEventListener('click', (e) => { if (swallow) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  discoBall();
  longPress('.top a[href="#/profil"]:not(.round)', (link) => { const who = me(); if (who) achoo(link, who); });
  pizzaThrow();
  nap(people);
  longPress('.decor .beers', corks);
}
