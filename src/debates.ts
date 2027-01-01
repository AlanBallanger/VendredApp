import * as db from './db';
import type { Data, Debate, Debates } from './db';
import { icon } from './icons';
import { avatar, esc, fail, sheet } from './ui';
import { chooseColor } from './wheel';

const MINT = '#3fd69b';
const SKY = '#5fd4f0';
const hex = (value: string | undefined, other: string) => (/^#[0-9a-f]{6}$/i.test(value ?? '') ? value! : other);
/** Écriture foncée sur une couleur claire, claire sur une couleur foncée : ça reste lisible quoi qu'on choisisse. */
const on = (color: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as [number, number, number];
  return 0.299 * r + 0.587 * g + 0.114 * b > 130 ? '#170f33' : '#fffaf0';
};
const tints = (d: Debate) => {
  const a = hex(d.color_a, MINT);
  const b = hex(d.color_b, SKY);
  return `--ca:${a};--cb:${b};--ta:${on(a)};--tb:${on(b)}`;
};

const text = (form: FormData, name: string) => String(form.get(name) ?? '').trim();

function card(all: Debates, data: Data, me: string, debate: Debate): string {
  const votes = all.votes.filter((v) => v.debate_id === debate.id);
  const mine = votes.find((v) => v.profile_id === me);
  const who = (id: string) => data.profiles.find((p) => p.id === id);
  const counts = [0, 1].map((side) => votes.filter((v) => v.side === side).length);
  const side = (n: 0 | 1) => {
    const name = esc(n ? debate.side_b : debate.side_a);
    const inside = `<strong>${name}</strong><b>${counts[n]}</b>
      <span class="voters">${votes.filter((v) => v.side === n).map((v) => { const p = who(v.profile_id); return p ? avatar(p, 30) : ''; }).join('')}</span>`;
    const look = `side s${n}${mine?.side === n ? ' on' : ''}${debate.closed && counts[n]! > counts[1 - n]! ? ' won' : ''}`;
    return debate.closed ? `<div class="${look}">${inside}</div>`
      : `<button class="${look}" data-action="vote" data-id="${debate.id}" data-side="${n}" aria-pressed="${mine?.side === n}">${inside}</button>`;
  };
  const said = votes.filter((v) => v.argument).map((v) => {
    const p = who(v.profile_id);
    return p ? `<li class="s${v.side}">${avatar(p, 32)}<p>${esc(v.argument)}</p></li>` : '';
  }).join('');
  return `<section class="card debate${debate.closed ? ' closed' : ''}" style="${tints(debate)}">
    <header><h2>${esc(debate.question)}</h2><button class="round" data-action="edit-debate" data-id="${debate.id}" aria-label="Modifier le débat">${icon('edit', 16)}</button></header>
    <div class="sides">${side(0)}${side(1)}</div>
    ${said ? `<ul class="said">${said}</ul>` : ''}
    ${mine && !debate.closed ? `<button class="argue" data-action="argue" data-id="${debate.id}">${icon(mine.argument ? 'edit' : 'plus', 16)}Mon argument</button>` : ''}
  </section>`;
}

/** Une petite carte par débat : l'affiche du duel (la frontière suit le score), puis la question. */
function tile(all: Debates, data: Data, me: string, debate: Debate): string {
  const votes = all.votes.filter((v) => v.debate_id === debate.id);
  const [a, b] = [0, 1].map((side) => votes.filter((v) => v.side === side).length) as [number, number];
  const cut = a + b ? Math.round(30 + (40 * a) / (a + b)) : 50;
  const faces = votes.flatMap((v) => data.profiles.find((p) => p.id === v.profile_id) ?? []);
  return `<a class="card tile${debate.closed ? ' closed' : ''}" href="#/debats/${debate.id}" style="${tints(debate)};--cut:${cut}%">
    <span class="duel"><span><b>${a}</b><small>${esc(debate.side_a)}</small></span><i>VS</i><span><b>${b}</b><small>${esc(debate.side_b)}</small></span></span>
    <strong>${esc(debate.question)}</strong>
    <span class="crowd">${faces.slice(0, 5).map((p) => avatar(p, 26)).join('')}${faces.length > 5 ? `<small>+${faces.length - 5}</small>` : ''}
      ${votes.some((v) => v.profile_id === me) ? `<i class="voted" aria-label="Tu as voté">${icon('check', 14)}</i>` : ''}</span>
  </a>`;
}

export function debateList(all: Debates, data: Data, me: string): string {
  const open = all.debates.filter((d) => !d.closed);
  const done = all.debates.filter((d) => d.closed);
  const grid = (list: Debate[]) => `<div class="tiles">${list.map((d) => tile(all, data, me, d)).join('')}</div>`;
  return `<button class="primary add" data-action="new-debate">${icon('plus')}Lancer un débat</button>
    ${open.length ? grid(open) : '<p class="empty">Aucun débat en cours.</p>'}
    ${done.length ? `<h3>Terminés</h3>${grid(done)}` : ''}`;
}

/** Un débat en plein écran ; rien s'il n'existe plus. */
export function debatePage(all: Debates, data: Data, me: string, id: string): string | undefined {
  const debate = all.debates.find((d) => d.id === id);
  return debate && card(all, data, me, debate);
}

/** Une réponse : son texte, et à côté la pastille qui ouvre le sélecteur de couleur. */
function answerField(n: 0 | 1, value: string, color: string): string {
  return `<div class="answer" style="--c:${color};--t:${on(color)}">
    <input name="${n ? 'side_b' : 'side_a'}" aria-label="Réponse ${n + 1}" placeholder="Réponse ${n + 1}" maxlength="24" required autocomplete="off" value="${esc(value)}">
    <button type="button" class="picker-dot" data-tint aria-label="Couleur de la réponse ${n + 1}">${icon('palette', 22)}</button>
    <input type="hidden" name="${n ? 'color_b' : 'color_a'}" value="${color}">
  </div>`;
}

export function debateForm(me: string, done: () => Promise<void>, current?: Debate): void {
  const dialog = sheet({
    title: current ? 'Modifier le débat' : 'Nouveau débat',
    body: `<input name="question" aria-label="Question" maxlength="120" required autocomplete="off" placeholder="Ex : Pizza à l’ananas ?" value="${esc(current?.question ?? '')}">
      ${answerField(0, current?.side_a ?? '', hex(current?.color_a, MINT))}
      ${answerField(1, current?.side_b ?? '', hex(current?.color_b, SKY))}`,
    submit: current ? 'Enregistrer' : 'Lancer',
    extra: current ? `<button type="button" data-end>${icon(current.closed ? 'back' : 'check', 18)}${current.closed ? 'Rouvrir' : 'Clore'}</button>` : '',
    save: async (form) => {
      const row = { question: text(form, 'question'), side_a: text(form, 'side_a'), side_b: text(form, 'side_b'), color_a: text(form, 'color_a'), color_b: text(form, 'color_b') };
      if (!row.question || !row.side_a || !row.side_b) throw new Error('Il manque quelque chose');
      if (current) await db.update('debates', current.id, row);
      else await db.insert('debates', { ...row, profile_id: me });
      await done();
    },
    danger: current && { label: 'Supprimer', confirm: 'Supprimer ce débat et ses votes ?', run: async () => { await db.remove('debates', current.id); await done(); } },
  });
  dialog.classList.add('debateform');
  dialog.querySelectorAll<HTMLButtonElement>('[data-tint]').forEach((dot, n) => dot.addEventListener('click', () => {
    const row = dot.closest<HTMLElement>('.answer')!;
    const field = row.querySelector<HTMLInputElement>('input[type=hidden]')!;
    const name = row.querySelector('input')!.value.trim() || `Réponse ${n + 1}`;
    chooseColor(dialog, `Couleur de la réponse ${n + 1}`, field.value, `<span class="sample">${esc(name)}</span>`, (color) => {
      field.value = color;
      for (const el of [row, dialog.querySelector<HTMLElement>('.wheelbox .sample')!]) {
        el.style.setProperty('--c', color);
        el.style.setProperty('--t', on(color));
      }
    });
  }));
  dialog.querySelector('[data-end]')?.addEventListener('click', () => {
    db.update('debates', current!.id, { closed: !current!.closed }).then(() => { dialog.remove(); return done(); }).catch(fail);
  });
}

/** Vote, ou retire sa voix en retouchant le même camp. Changer de camp efface l'argument. */
export async function vote(all: Debates, me: string, id: string, side: 0 | 1): Promise<void> {
  const mine = all.votes.find((v) => v.debate_id === id && v.profile_id === me);
  if (mine?.side === side) await db.unvote(id, me);
  else await db.vote({ debate_id: id, profile_id: me, side, argument: '' });
}

export function argueForm(all: Debates, me: string, id: string, done: () => Promise<void>): void {
  const mine = all.votes.find((v) => v.debate_id === id && v.profile_id === me);
  if (!mine) return;
  sheet({
    title: 'Mon argument',
    body: `<label>En une phrase<textarea name="argument" maxlength="200">${esc(mine.argument)}</textarea></label>`,
    submit: 'Enregistrer',
    save: async (form) => { await db.vote({ ...mine, argument: text(form, 'argument') }); await done(); },
  });
}
