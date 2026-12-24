// Têtes rondes dessinées pour l'app. Un profil les range dans `icon` (« bot:<yeux>:<accessoires>:<surnom>:<humeur> »),
// la couleur de la tête reste dans `color` : rien à changer dans la base.
export const EYES = ['#fffaf0', '#ffcf24', '#ff5533', '#3fd69b', '#5fd4f0', '#ff8ecb', '#a78bfa', '#170f33'];

type Slot = 'tete' | 'yeux' | 'bouche' | 'cou' | 'oreilles';
const INK = '#170f33';
const WHITE = '#fffaf0';
const HAIR = '#2b2350';
const p = (d: string, fill = 'none', width = 2.2) => `<path d="${d}" fill="${fill}" stroke-width="${width}"/>`;
const c = (x: number, y: number, r: number, fill = 'none', width = 2.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke-width="${width}"/>`;

// repères : tête centrée en (32,38) de rayon 25, yeux en (24.5,34) et (39.5,34)
export const ACCESSORIES: Record<string, { label: string; slot: Slot; art: string }> = {
  melon: { label: 'Melon', slot: 'tete', art: p('M20 18Q19 1 32 1T44 18Z', HAIR) + p('M11 21Q32 10 53 19Q55 24 49 24Q32 17 15 25Q9 26 11 21Z', HAIR) },
  houppette: { label: 'Houppette', slot: 'tete', art: p('M11 31C7 15 20 9 30 11C35 2 48 0 50 4C46 6 46 8 48 10C55 12 58 21 55 29C49 20 41 18 33 19C23 20 15 22 11 31Z', HAIR) },
  casquette: { label: 'Casquette', slot: 'tete', art: p('M14 23Q14 7 32 7T50 23Q32 17 14 23Z', '#ff5533') + p('M44 20Q56 18 62 25Q54 27 45 24Z', '#ff5533') + c(32, 7, 2, '#ff5533') },
  helice: { label: 'Hélice', slot: 'tete', art: p('M18 20Q18 9 32 9T46 20Q32 15 18 20Z', '#ffcf24') + p('M32 10V4') + p('M32 4q-12-5-12 0t12 0q12-5 12 0t-12 0', '#5fd4f0', 1.8) },
  couronne: { label: 'Couronne', slot: 'tete', art: p('M18 19L15 3l10 8 7-12 7 12 10-8-3 16Q32 13 18 19Z', '#ffcf24') },
  cowboy: { label: 'Cow-boy', slot: 'tete', art: '<g transform="translate(0 -3)">' + p('M20 18q-1-18 12-13 13-5 12 13z', '#b7773f') + p('M5 15q8 11 27 8t27-8q-3 13-27 13T5 15z', '#b7773f') + '</g>' },
  toque: { label: 'Toque', slot: 'tete', art: p('M21 20v-7q-10-1-6-9 5-5 11 0 6-8 12 0 6-5 11 0 4 8-6 9v7q-11-4-22 0z', WHITE) },
  canard: { label: 'Canard', slot: 'tete', art: p('M20 15q-2-10 12-8 0-10 10-8 6 3 2 9 8 8-6 9-9 1-18-2z', '#ffcf24') + p('M45 2l9 1-8 5z', '#ff7a59', 1.8) + c(39, 3, 1.3, INK) },
  cone: { label: 'Cône', slot: 'tete', art: p('M22 17L30-1h4l8 18z', '#ff7a59') + p('M26 8h12', 'none', 2.8) + p('M17 16h30v5H17z', '#ff7a59') },
  diable: { label: 'Cornes', slot: 'tete', art: p('M14 23Q6 13 11 3q3 10 15 11z', '#ff5533') + p('M50 23q8-10 3-20-3 10-15 11z', '#ff5533') },
  aureole: { label: 'Auréole', slot: 'tete', art: `<ellipse cx="32" cy="6" rx="15" ry="5" fill="none" stroke="${INK}" stroke-width="7.5"/><ellipse cx="32" cy="6" rx="15" ry="5" fill="none" stroke="#ffcf24" stroke-width="3.5"/>` },
  rondes: { label: 'Lunettes rondes', slot: 'yeux', art: c(23.5, 34, 9.6, 'none', 2) + c(40.5, 34, 9.6, 'none', 2) + p('M14 33l-6 3M50 33l6-3') },
  lunettes: { label: 'Lunettes noires', slot: 'yeux', art: p('M15 28h16v7q-8 9-15 0zM33 28h16l-1 7q-7 9-15 0z', INK) + p('M31 30h2M15 30l-7-2M49 30l7-2') },
  monocle: { label: 'Monocle', slot: 'yeux', art: c(39.5, 34, 10) + p('M46 42q6 8 2 17', 'none', 1.5) },
  moustache: { label: 'Moustache', slot: 'bouche', art: p('M32 46q-5-5-11 0-4 3-7-1 1 11 11 9 5-1 7-4 2 3 7 4 10 2 11-9-3 4-7 1-6-5-11 0z', HAIR, 1.8) },
  tetine: { label: 'Tétine', slot: 'bouche', art: `<ellipse cx="32" cy="50" rx="10" ry="6" fill="#ff8ecb"/>` + c(32, 50, 3, WHITE) + p('M28 56q4 7 8 0') },
  noeud: { label: 'Nœud pap', slot: 'cou', art: p('M32 60L19 54v12zM32 60l13-6v12z', '#ff5533') + c(32, 60, 3.5, '#ff5533') },
  casque: { label: 'Casque audio', slot: 'oreilles', art: p('M8 36Q6 9 32 9t24 27', 'none', 4) + p('M3 32h9v16H3zM52 32h9v16h-9z', '#a78bfa') },
};

export type Robot = { eyes: string; wears: string[]; mood?: string };

const EYE_X = [24.5, 39.5] as const;
// un œil : blanc, iris à la couleur choisie (noir si blanc), pupille et éclat, regard de côté
const eye = (x: number, color: string, iris = 3.9) => {
  const tint = color === WHITE ? INK : color;
  return `<ellipse cx="${x}" cy="34" rx="7" ry="8" fill="${WHITE}" stroke-width="1.6"/><g stroke="none"><circle cx="${x + 2.4}" cy="33" r="${iris}" fill="${tint}"/><circle cx="${x + 2.4}" cy="33" r="${iris * 0.6}" fill="${INK}"/><circle cx="${x + 3.5}" cy="31.7" r="1.1" fill="#fff"/></g>`;
};
// paupière : le haut de l'œil au-dessus d'une ligne (hauteurs à gauche et à droite)
const lid = (x: number, left: number, right: number, head: string) => {
  const side = (y: number) => 7 * Math.sqrt(1 - ((y - 34) / 8) ** 2);
  return `<path d="M${x - side(left)} ${left}A7 8 0 ${(left + right) / 2 > 34 ? 1 : 0} 1 ${x + side(right)} ${right}Z" fill="${head}" stroke-width="1.6"/>`;
};
const closed = (x: number) => p(`M${x - 5.500} 34q5.500 5 11 0`);
const BROWS = p('M17 23L30 28M35 26L46 21', 'none', 3.6);

export const MOODS: Record<string, { label: string; lids?: [number, number][]; brows?: string; eyes?: (color: string) => string; mouth: string }> = {
  content: { label: 'Content', mouth: 'M27 50q5 4.500 10 0' },
  calme: { label: 'Tranquille', mouth: 'M28 51h8' },
  malin: { label: 'Malin', brows: BROWS, mouth: 'M27 50q6 4 11-2' },
  fache: { label: 'Fâché', lids: [[29, 33], [33, 29]], brows: p('M17 24L30 29M34 29L47 24', 'none', 3.6), mouth: 'M27 52q5-4 10 0' },
  triste: { label: 'Triste', lids: [[34, 29], [29, 34]], mouth: 'M28 53q4-5 8 0' },
  blase: { label: 'Blasé', lids: [[33, 33], [33, 33]], mouth: 'M27 51h10' },
  dodo: { label: 'Dodo', eyes: () => closed(EYE_X[0]) + closed(EYE_X[1]), mouth: 'M30 51h4' },
  surpris: { label: 'Surpris', eyes: (color) => EYE_X.map((x) => eye(x, color, 2.6)).join(''), mouth: 'M32 47.500a3 3.800 0 1 0 .1 0Z' },
  clin: { label: 'Clin d’œil', eyes: (color) => eye(EYE_X[0], color) + closed(EYE_X[1]), mouth: 'M27 49q5 7 10 0Z' },
};

export function parseRobot(icon: string): Robot | undefined {
  const [kind, eyes, wears, , mood] = icon.split(':');
  if (kind !== 'bot') return;
  return { eyes: /^#[0-9a-f]{6}$/i.test(eyes ?? '') ? eyes! : EYES[0]!, wears: (wears ?? '').split(',').filter((k) => Object.keys(ACCESSORIES).includes(k)), mood: Object.keys(MOODS).includes(mood ?? '') ? mood : 'content' };
}

export const encodeRobot = ({ eyes, wears, mood = 'content' }: Robot) => `bot:${eyes}:${wears.join(',')}::${mood}`;

// surnom facultatif de 4 lettres, pour les étiquettes du menu
export const nickname = (icon: string) => (icon.startsWith('bot:') ? icon.split(':')[3] ?? '' : '');
export const withNickname = (icon: string, nick: string) => {
  const parts = icon.split(':');
  if (parts[0] !== 'bot') return icon;
  parts[3] = [...nick.replace(/:/g, '').trim()].slice(0, 4).join('');
  return parts.join(':');
};

export function robot({ eyes, wears, mood = 'content' }: Robot, head: string, size: number): string {
  const face = MOODS[mood] ?? MOODS.content!;
  const worn = (slots: Slot[]) => wears.map((k) => ACCESSORIES[k]!).filter((a) => slots.includes(a.slot)).map((a) => a.art).join('');
  // tête ronde à plat : ombre portée de l'app, croissant d'ombre et reflet par-dessus la couleur choisie
  return `<svg viewBox="0 -4 64 72" width="${size}" height="${size}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
    <circle cx="34.5" cy="40.5" r="25" fill="${INK}" stroke="none"/>
    <circle cx="32" cy="38" r="25" fill="${head}"/>
    <path d="M50 21C62 36 56 60 34 62C28 62 23 61 19 59C40 62 55 45 50 21Z" fill="${INK}" opacity=".18" stroke="none"/>
    <path d="M12 33C13 25 18 20 25 17" fill="none" stroke="#fff" stroke-width="3" opacity=".45"/>
    ${face.eyes ? face.eyes(eyes) : EYE_X.map((x, i) => eye(x, eyes) + (face.lids ? lid(x, ...face.lids[i]!, head) : '')).join('')}
    <path d="${face.mouth}" fill="none"/>
    ${worn(['cou'])}${worn(['bouche'])}${worn(['yeux'])}${worn(['oreilles'])}${worn(['tete'])}${face.brows ?? ''}</svg>`;
}
