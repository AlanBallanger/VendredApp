// Têtes de robot dessinées pour l'app. Un profil les range dans `icon` (« bot:<yeux>:<accessoires>:<surnom> »),
// la couleur de la tête reste dans `color` : rien à changer dans la base.
export const EYES = ['#fffaf0', '#ffcf24', '#ff5533', '#3fd69b', '#5fd4f0', '#ff8ecb', '#a78bfa', '#170f33'];

type Slot = 'tete' | 'yeux' | 'bouche' | 'cou' | 'oreilles';
const INK = '#170f33';
const p = (d: string, fill = 'none', width = 2.5) => `<path d="${d}" fill="${fill}" stroke-width="${width}"/>`;
const c = (x: number, y: number, r: number, fill = 'none') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

export const ACCESSORIES: Record<string, { label: string; slot: Slot; art: string }> = {
  casquette: { label: 'Casquette', slot: 'tete', art: p('M17 20q0-13 15-13t15 13z', '#ff5533') + p('M40 20h18q-2-6-12-6z', '#ff5533') },
  helice: { label: 'Hélice', slot: 'tete', art: p('M18 20q0-11 14-11t14 11z', '#ffcf24') + p('M32 9V4') + p('M32 4q-12-5-12 0t12 0q12-5 12 0t-12 0', '#5fd4f0', 2) },
  couronne: { label: 'Couronne', slot: 'tete', art: p('M18 20L15 5l10 8 7-11 7 11 10-8-3 15z', '#ffcf24') },
  cowboy: { label: 'Cow-boy', slot: 'tete', art: p('M20 18q-1-17 12-12 13-5 12 12z', '#b7773f') + p('M5 15q8 10 27 7t27-7q-3 12-27 12T5 15z', '#b7773f') },
  toque: { label: 'Toque', slot: 'tete', art: p('M22 20v-7q-10-1-6-9 5-5 10 0 6-7 12 0 6-5 10 1 3 8-6 8v7z', '#fffaf0') },
  canard: { label: 'Canard', slot: 'tete', art: p('M20 19q-2-10 12-8 0-10 10-8 6 3 2 9 8 8-6 9z', '#ffcf24') + p('M45 6l9 1-8 5z', '#ff7a59', 2) + c(39, 7, 1.3, INK) },
  cone: { label: 'Cône', slot: 'tete', art: p('M22 19L30 1h4l8 18z', '#ff7a59') + p('M26 10h12', 'none', 3) + p('M17 19h30v4H17z', '#ff7a59') },
  diable: { label: 'Cornes', slot: 'tete', art: p('M17 22Q7 14 12 4q3 10 14 11z', '#ff5533') + p('M47 22q10-8 5-18-3 10-14 11z', '#ff5533') },
  aureole: { label: 'Auréole', slot: 'tete', art: `<ellipse cx="32" cy="8" rx="15" ry="5" fill="none" stroke="#ffcf24" stroke-width="5"/>` },
  lunettes: { label: 'Lunettes noires', slot: 'yeux', art: p('M14 29h15v6q-7 7-13 0zM35 29h15l-2 6q-6 7-13 0z', INK) + p('M29 31h6M14 31l-4-2M50 31l4-2') },
  monocle: { label: 'Monocle', slot: 'yeux', art: c(40, 34, 9) + p('M46 41q6 8 2 16', 'none', 1.6) },
  moustache: { label: 'Moustache', slot: 'bouche', art: p('M32 45q-6-6-12 0-4 3-8-1 2 11 12 9 6-1 8-5 2 4 8 5 10 2 12-9-4 4-8 1-6-6-12 0z', '#6b3f23', 2) },
  tetine: { label: 'Tétine', slot: 'bouche', art: `<ellipse cx="32" cy="49" rx="10" ry="6" fill="#ff8ecb"/>` + c(32, 49, 3, '#fffaf0') + p('M28 55q4 7 8 0') },
  noeud: { label: 'Nœud pap', slot: 'cou', art: p('M32 58L19 52v12zM32 58l13-6v12z', '#ff5533') + c(32, 58, 3.5, '#ff5533') },
  casque: { label: 'Casque audio', slot: 'oreilles', art: p('M10 34Q8 8 32 10t22 24', 'none', 4) + p('M4 30h9v16H4zM51 30h9v16h-9z', '#a78bfa') },
};

export type Robot = { eyes: string; wears: string[] };

export function parseRobot(icon: string): Robot | undefined {
  const [kind, eyes, wears] = icon.split(':');
  if (kind !== 'bot') return;
  return { eyes: EYES.includes(eyes!) ? eyes! : EYES[0]!, wears: (wears ?? '').split(',').filter((k) => Object.keys(ACCESSORIES).includes(k)) };
}

export const encodeRobot = ({ eyes, wears }: Robot) => `bot:${eyes}:${wears.join(',')}`;

// surnom facultatif de 4 lettres, pour les étiquettes du menu
export const nickname = (icon: string) => (icon.startsWith('bot:') ? icon.split(':')[3] ?? '' : '');
export const withNickname = (icon: string, nick: string) => {
  const short = [...nick.replace(/:/g, '').trim()].slice(0, 4).join('');
  return short ? `${icon.split(':').slice(0, 3).join(':')}:${short}` : icon;
};

export function robot({ eyes, wears }: Robot, head: string, size: number): string {
  const worn = (slots: Slot[]) => wears.map((k) => ACCESSORIES[k]!).filter((a) => slots.includes(a.slot)).map((a) => a.art).join('');
  // petit bonhomme tout rond, en volume mat : ombres et creux posés par-dessus la couleur choisie
  const body = 'M32 17C45 16 53 25 53 37C53 45 57 51 53 57C47 65 18 65 11 58C7 52 11 45 11 38C10 26 19 18 32 17Z';
  return `<svg viewBox="0 0 64 68" width="${size}" height="${size}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
    <ellipse cx="32" cy="64.5" rx="21" ry="3" fill="${INK}" opacity=".18" stroke="none"/>
    <ellipse cx="23" cy="62" rx="7" ry="4" fill="${head}"/><ellipse cx="42" cy="62.5" rx="7" ry="4" fill="${head}"/>
    <path d="${body}" fill="${head}"/>
    <path d="M44 20C52 26 53 33 53 37C53 45 57 51 53 57C49 62 37 64 26 63C41 59 49 52 48 41C47 32 48 27 44 20Z" fill="${INK}" opacity=".2" stroke="none"/>
    <path d="M16 31C18 25 22 22 27 21" fill="none" stroke="#fff" stroke-width="3" opacity=".35"/>
    <path d="M17 34C17 27 24 27 32 28C40 27 48 27 48 35C48 43 41 43 32 42C23 43 17 42 17 34Z" fill="${eyes === INK ? '#fffaf0' : '#3b3357'}" stroke-width="1.6"/>
    <ellipse cx="24.5" cy="34.8" rx="4.4" ry="5" fill="${eyes}" stroke="none"/><ellipse cx="39.5" cy="34.4" rx="4.4" ry="5" fill="${eyes}" stroke="none"/>
    <path d="M27 49q5 4 10 0" fill="none"/>
    <path d="M11 47C4 48 4 57 10 56C14 55 14 50 11 47ZM54 46C61 46 61 56 55 55C51 54 51 49 54 46Z" fill="${head}"/>
    ${worn(['cou'])}${worn(['bouche'])}${worn(['yeux'])}${worn(['oreilles'])}${worn(['tete'])}</svg>`;
}
