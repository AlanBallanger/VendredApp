import * as db from './db';
import type { Data, Debate, Debates } from './db';
import { icon } from './icons';
import { avatar, esc, fail, sheet } from './ui';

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
  return `<section class="card debate${debate.closed ? ' closed' : ''}">
    <header><h2>${esc(debate.question)}</h2><button class="round" data-action="edit-debate" data-id="${debate.id}" aria-label="Modifier le débat">${icon('edit', 16)}</button></header>
    <div class="sides">${side(0)}${side(1)}</div>
    ${said ? `<ul class="said">${said}</ul>` : ''}
    ${mine && !debate.closed ? `<button class="argue" data-action="argue" data-id="${debate.id}">${icon(mine.argument ? 'edit' : 'plus', 16)}Mon argument</button>` : ''}
  </section>`;
}

export function debateList(all: Debates, data: Data, me: string): string {
  const open = all.debates.filter((d) => !d.closed);
  const done = all.debates.filter((d) => d.closed);
  return `<button class="primary add" data-action="new-debate">${icon('plus')}Lancer un débat</button>
    ${open.map((d) => card(all, data, me, d)).join('') || '<p class="empty">Aucun débat en cours.</p>'}
    ${done.length ? `<h3>Terminés</h3>${done.map((d) => card(all, data, me, d)).join('')}` : ''}`;
}

export function debateForm(me: string, done: () => Promise<void>, current?: Debate): void {
  const dialog = sheet({
    title: current ? 'Modifier le débat' : 'Nouveau débat',
    body: `<label>La question<input name="question" maxlength="120" required autocomplete="off" placeholder="Ex : Pizza à l’ananas ?" value="${esc(current?.question ?? '')}"></label>
      <label>Premier camp<input name="side_a" maxlength="24" required autocomplete="off" value="${esc(current?.side_a ?? 'Pour')}"></label>
      <label>Deuxième camp<input name="side_b" maxlength="24" required autocomplete="off" value="${esc(current?.side_b ?? 'Contre')}"></label>`,
    submit: current ? 'Enregistrer' : 'Lancer',
    extra: current ? `<button type="button" data-end>${icon(current.closed ? 'back' : 'check')}${current.closed ? 'Rouvrir le débat' : 'Clore le débat'}</button>` : '',
    save: async (form) => {
      const row = { question: text(form, 'question'), side_a: text(form, 'side_a'), side_b: text(form, 'side_b') };
      if (!row.question || !row.side_a || !row.side_b) throw new Error('Il manque quelque chose');
      if (current) await db.update('debates', current.id, row);
      else await db.insert('debates', { ...row, profile_id: me });
      await done();
    },
    danger: current && { label: 'Supprimer', confirm: 'Supprimer ce débat et ses votes ?', run: async () => { await db.remove('debates', current.id); await done(); } },
  });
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
