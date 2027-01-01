// Têtes rondes dessinées pour l'app. Un profil les range dans `icon` (« bot:<yeux>:<accessoires>:<surnom>:<humeur> »),
// la couleur de la tête reste dans `color` : rien à changer dans la base.
export const EYES = ['#fffaf0', '#ffcf24', '#ff5533', '#3fd69b', '#5fd4f0', '#ff8ecb', '#a78bfa', '#170f33'];

type Slot = 'cheveux' | 'tete' | 'yeux' | 'bouche' | 'cou' | 'oreilles';
const INK = '#170f33';
const WHITE = '#fffaf0';
// « %h » dans un dessin = couleur des cheveux choisie
export const HAIR = '#2b2350';
export const HAIRS = [HAIR, '#170f33', '#7a4a24', '#b7652f', '#e8432a', '#ffcf24', '#fff1b8', '#c9c6d6', '#ff8ecb', '#5fd4f0'];
const p = (d: string, fill = 'none', width = 2.2) => `<path d="${d}" fill="${fill}" stroke-width="${width}"/>`;
const c = (x: number, y: number, r: number, fill = 'none', width = 2.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke-width="${width}"/>`;

// cordon : un trait de couleur cerné de noir
const rope = (d: string, color: string, w: number) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 3.4}"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
const CROP = 'M10 30C12 17 21 11 32 11S52 17 54 30C48 22 40 20 32 20S16 22 10 30Z';
const star = (x: number, y: number) => p(`M${x} ${y - 6}l1.800 4 4.400.500-3.300 3 1 4.300-3.900-2.300-3.900 2.300 1-4.300-3.300-3 4.400-.500z`, '#ffcf24', 1.6);

// repères : tête centrée en (32,38) de rayon 25, yeux en (24.5,34) et (39.5,34)
/** Contour bouclé : un petit arrondi vers l'extérieur entre deux points. */
const cloud = (points: [number, number][]) => points.map(([x, y], i) => {
  if (!i) return `M${x} ${y}`;
  const [px, py] = points[i - 1]!;
  const r = Math.hypot(x - px, y - py) * 0.6;
  return `A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${x} ${y}`;
}).join('');

export const ACCESSORIES: Record<string, { label: string; slot: Slot; art: string; back?: string }> = {
  melon: { label: 'Melon', slot: 'tete', art: p('M20 18Q19 1 32 1T44 18Z', HAIR) + p('M11 21Q32 10 53 19Q55 24 49 24Q32 17 15 25Q9 26 11 21Z', HAIR) },
  plaque: { label: 'Plaquée sur le côté', slot: 'cheveux', art: p('M8 36C5 19 17 10 32 10C49 10 60 21 57 37C54 29 51 26 46 24C37 25 28 23 22 17C19 22 15 25 12 27Q10 31 8 36Z', '%h') + `<path d="M22 17Q20 14 23 11M28 17Q40 21 51 22M27 13Q42 13 52 20" fill="none" stroke="#fff" stroke-width="1.3" opacity=".45"/>` },
  houppette: { label: 'Houppette', slot: 'cheveux', art: p('M11 31C7 15 20 9 30 11C35 2 48 0 50 4C46 6 46 8 48 10C55 12 58 21 55 29C49 20 41 18 33 19C23 20 15 22 11 31Z', '%h') },
  court: { label: 'Courte', slot: 'cheveux', art: p('M10 30C12 17 21 11 32 11S52 17 54 30C48 22 40 20 32 20S16 22 10 30Z', '%h') },
  carre: { label: 'Carré', slot: 'cheveux', back: p('M5 40C2 17 15 9 32 9S62 17 59 40L61 55H45V30H19V55H3Z', '%h'), art: p('M9 31C10 17 20 11 32 11S54 17 55 31C44 23 20 23 9 31Z', '%h') },
  longue: { label: 'Longue', slot: 'cheveux', back: p('M6 36C4 17 16 9 32 9S60 17 58 36C58 52 66 58 60 66Q50 70 44 62H20Q14 70 4 66C-2 58 6 52 6 36Z', '%h'), art: p('M8 36C7 18 18 11 32 11S57 18 56 36C50 25 39 22 32 14C25 22 14 25 8 36Z', '%h') },
  chignon: { label: 'Chignon', slot: 'cheveux', art: c(32, 7, 8, '%h') + p('M10 30C12 17 21 11 32 11S52 17 54 30C48 22 40 20 32 20S16 22 10 30Z', '%h') },
  iroquois: { label: 'Iroquoise', slot: 'cheveux', art: p('M25 27C22 20 21 15 22 12L12 6L24 6L20 -5L30 2L33 -10L37 2L47 -5L42 7L54 7L43 13C43 18 41 23 39 27Q32 22 25 27Z', '%h') + p('M28 22L27 9M33 20V4M37 22L39 10', 'none', 1.3) },
  interminable: { label: 'Très longue', slot: 'cheveux', back: p('M7 34C5 14 17 9 32 9S59 14 57 34C58 48 66 54 63 62C61 68 66 70 68 73Q57 77 50 71Q44 75 40 68H24Q20 75 14 71Q7 77 -4 73C-2 70 3 68 1 62C-2 54 6 48 7 34Z', '%h') + p('M8 46Q10 60 5 70M56 46Q54 60 59 70', 'none', 1.3), art: p('M7 40C5 18 17 11 32 11S59 18 57 40C54 28 46 24 40 16C32 24 18 25 12 29Q9 33 7 40Z', '%h') },
  ondulee: { label: 'Ondulée', slot: 'cheveux', back: p('M8 34C6 15 18 9 32 9S58 15 56 34Q64 40 58 46Q52 52 59 58Q52 66 44 60H20Q12 66 5 58Q12 52 6 46Q0 40 8 34Z', '%h'), art: p('M8 36C7 18 18 11 32 11S57 18 56 36Q52 28 46 29Q42 20 34 24Q28 17 22 25Q13 24 8 36Z', '%h') },
  meche: { label: 'Grande mèche', slot: 'cheveux', art: p('M9 33C6 16 19 9 33 10C49 9 58 19 55 33C52 27 49 24 46 23C43 31 30 38 13 42Q17 35 17 28Q12 29 9 33Z', '%h') + p('M42 17Q34 29 21 36', 'none', 1.4) },
  rasee: { label: 'Rasée', slot: 'cheveux', art: p('M11 29C13 17 21 12.500 32 12.500S51 17 53 29C46 21 39 20 32 20S18 21 11 29Z', '%h') + p('M22 17h.1M28 15h.1M36 15h.1M42 17h.1M32 17.500h.1', 'none', 1.6) },
  crotte: { label: 'Petite crotte', slot: 'tete', art: p('M18 19Q11 12 22 11Q18 4 29 4Q29 -1 37 -3Q34 2 39 5Q49 6 43 11Q55 12 46 19Q32 15 18 19Z', '#8a5427') + p('M23 11Q33 13 43 11M29 4.500Q34 7 39 5', 'none', 1.6) },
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
  fauxnez: { label: 'Faux nez à lunettes', slot: 'yeux', art: c(23.5, 33, 9.6, 'none', 3) + c(40.5, 33, 9.6, 'none', 3) + p('M14 32l-6 3M50 32l6-3') + p('M29 33C29 39 24 42 25 46Q27 50 32 48Q37 50 39 46C40 42 35 39 35 33Z', '#ffb199', 2) },
  dents: { label: 'Dents de lapin', slot: 'bouche', art: p('M27.500 50.500h9v6.500q-2.200 2-4.500 0q-2.300 2-4.500 0z', WHITE, 1.6) + p('M32 51v6', 'none', 1.3) },
  moustache: { label: 'Moustache', slot: 'bouche', art: p('M32 46q-5-5-11 0-4 3-7-1 1 11 11 9 5-1 7-4 2 3 7 4 10 2 11-9-3 4-7 1-6-5-11 0z', '%h', 1.8) },
  charlot: { label: 'Moustache Charlot', slot: 'bouche', art: p('M28 42h8l2 7q-6 2-12 0z', '%h', 1.6) },
  tetine: { label: 'Tétine', slot: 'bouche', art: `<circle cx="32" cy="57" r="6.500" fill="none" stroke="${INK}" stroke-width="6.500"/><circle cx="32" cy="57" r="6.500" fill="none" stroke="#ffcf24" stroke-width="2.800"/>` + p('M18 47C18 41 24 41 32 43C40 41 46 41 46 47C46 54 41 56 36 54Q32 52 28 54C23 56 18 54 18 47Z', '#5fd4f0', 2) + c(23, 48, 1.6, INK, 0) + c(41, 48, 1.6, INK, 0) + c(32, 49, 5.2, '#ff8ecb', 2) + p('M29 48q1-2.500 3.500-2.500', 'none', 1.2) },
  noeud: { label: 'Nœud pap', slot: 'cou', art: p('M32 60L19 54v12zM32 60l13-6v12z', '#ff5533') + c(32, 60, 3.5, '#ff5533') },
  casque: { label: 'Casque audio', slot: 'oreilles', art: p('M8 36Q6 9 32 9t24 27', 'none', 4) + p('M3 32h9v16H3zM52 32h9v16h-9z', '#a78bfa') },
  oeuf: { label: 'Œuf au plat', slot: 'tete', art: p('M11 24C5 17 14 12 20 13C22 4 40 2 43 11C52 8 62 17 53 22C55 28 45 27 42 22C34 16 24 18 20 24C18 30 11 30 11 24Z', WHITE) + c(32, 11, 7, '#ffcf24', 2) + p('M28 9q1-2.500 4-2.500', 'none', 1.3) },
  champignon: { label: 'Champignon', slot: 'tete', art: p('M8 23C6 8 18 -2 32 -2S58 8 56 23Q44 17 32 17T8 23Z', '#ff3d3d') + c(20, 9, 4, WHITE, 1.6) + c(36, 4, 4.5, WHITE, 1.6) + c(47, 14, 3.5, WHITE, 1.6) },
  grenouille: { label: 'Grenouille', slot: 'tete', art: p('M13 23C13 10 22 7 32 9C42 7 51 10 51 23Q32 16 13 23Z', '#56c94b') + c(21, 7, 6.5, '#56c94b') + c(43, 7, 6.5, '#56c94b') + c(21, 7, 2.6, INK, 0) + c(43, 7, 2.6, INK, 0) + p('M27 15q5 3 10 0', 'none', 1.6) },
  // clé « cactus » gardée : les profils qui le portaient ont maintenant le chapeau de fête
  cactus: { label: 'Chapeau de fête', slot: 'tete', art: p('M21 16L32 -7L43 16Q32 11 21 16Z', '#ff5533') + c(32, 1, 2.2, '#ffcf24', 1.3) + c(28.5, 9, 2.2, '#5fd4f0', 1.3) + c(36, 8, 2.2, WHITE, 1.3) + c(32, -8, 3.5, '#ffcf24', 1.8) },
  ampoule: { label: 'Idée', slot: 'tete', art: p('M32 -2a8 8 0 0 1 4.500 14.600V16h-9v-3.400A8 8 0 0 1 32 -2z', '#ffe45c') + p('M28 16h8v4h-8z', '#c9c6d6', 1.8) + p('M19 4l-5-2M45 4l5-2M20 14l-5 2M44 14l5 2', 'none', 2.2) },
  poulpe: { label: 'Poulpe', slot: 'tete', art: `<g transform="translate(0 -3)">` + p('M18 16C16 -2 48 -2 46 16C52 17 58 22 56 30Q51 32 51 26Q49 22 44 22Q45 29 39 30Q36 27 39 23Q32 20 25 23Q28 27 25 30Q19 29 20 22Q15 22 13 26Q13 32 8 30C6 22 12 17 18 16Z', '#b56cf0') + c(26, 10, 2.4, INK, 0) + c(38, 10, 2.4, INK, 0) + p('M29 16q3 2 6 0', 'none', 1.5) + '</g>' },
  entonnoir: { label: 'Entonnoir', slot: 'tete', art: p('M28 0h8v7l12 14H16L28 7z', '#c9c6d6') + p('M14 21h36', 'none', 3.2) + p('M27 13l-4 5', 'none', 1.6) },
  etoiles: { label: 'Lunettes étoiles', slot: 'yeux', art: [23, 41].map((x) => p(`M${x} 22l3.500 8 8.500 .8-6.500 5.700 2 8.500-7.500-4.500-7.500 4.500 2-8.500-6.500-5.700 8.500-.8z`, '#ffcf24', 2) + c(x, 34, 4, INK, 0)).join('') },
  pirate: { label: 'Cache-œil', slot: 'yeux', art: p('M9 24L56 40', 'none', 2.4) + p('M31 28h16q1 14-8 15q-9-1-8-15z', INK) },
  plongee: { label: 'Masque de plongée', slot: 'yeux', art: p('M55 36q7 0 6-10V4', 'none', 6) + `<path d="M55 36q7 0 6-10V4" fill="none" stroke="#ff8a3d" stroke-width="2.600"/>` + `<path d="M13 30q0-6 8-6h22q8 0 8 6v7q0 7-9 7q-6 0-7-4q-3-3-6 0q-1 4-7 4q-9 0-9-7z" fill="#5fd4f0" fill-opacity=".45" stroke-width="3.400"/>` + p('M13 31l-6-2', 'none', 3) },
  clown: { label: 'Nez de clown', slot: 'bouche', art: c(32, 43, 6.5, '#ff3d3d', 2) + p('M28.500 41q1-2.500 3.500-2.500', 'none', 1.4) },
  rose: { label: 'Rose', slot: 'bouche', art: p('M24 50Q38 55 54 46', 'none', 2.6) + p('M38 53q5 6 10 1q-6-4-10-1z', '#2fae6a', 1.6) + c(54, 45, 6, '#ff3d6e', 1.8) + p('M52 45q2-3 4 0t-3 2', 'none', 1.3) },
  cravate: { label: 'Cravate', slot: 'cou', art: p('M18 55l14 4-7 8zM46 55l-14 4 7 8z', WHITE, 1.8) + p('M28.500 57h7l-2 4 3.500 4.500-5 3-5-3 3.500-4.500z', '#3b5bff', 2) },
  cerises: { label: 'Boucles cerises', slot: 'oreilles', art: [8, 56].map((x) => p(`M${x} 37q-1 6-4 9M${x} 37q1 6 4 10`, 'none', 1.6) + c(x - 3.5, 48, 4, '#e8243c', 1.6) + c(x + 3.5, 49, 4, '#e8243c', 1.6)).join('') },
  afro: { label: 'Afro', slot: 'cheveux', back: c(32, 29, 29, '%h'), art: p('M10 30C10 16 20 10 32 10S54 16 54 30Q48 21 43 24Q37 18 32 22Q27 18 21 24Q16 21 10 30Z', '%h') },
  tresses: { label: 'Tresses', slot: 'cheveux', back: [8, 56].map((x) => [34, 42, 50, 58].map((y) => c(x, y, 5, '%h')).join('') + c(x, 63, 2.6, '#ff5533', 1.6)).join(''), art: p('M8 36C7 18 18 11 32 11S57 18 56 36C50 25 39 22 32 14C25 22 14 25 8 36Z', '%h') },
  couettes: { label: 'Couettes', slot: 'cheveux', back: c(8, 20, 9, '%h') + c(56, 20, 9, '%h'), art: p(CROP, '%h') + c(14, 21, 3, '#ff5533', 1.6) + c(50, 21, 3, '#ff5533', 1.6) },
  queue: { label: 'Queue de cheval', slot: 'cheveux', back: p('M44 15C62 6 66 24 62 36C60 46 62 52 66 57C54 60 48 50 52 36C53 28 48 24 42 22Z', '%h'), art: p(CROP, '%h') + c(49, 17, 3, '#ff5533', 1.6) },
  banane: { label: 'Banane', slot: 'cheveux', art: p('M11 30C4 10 20 -2 38 1C54 2 60 13 49 14C58 17 57 25 54 31C46 20 34 19 24 21Q16 23 11 30Z', '%h') + `<path d="M18 13Q30 3 46 7" fill="none" stroke="#fff" stroke-width="1.5" opacity=".45"/>` },
  // clé « dreads » gardée : les profils qui les portaient passent à l'afro bouclée
  dreads: { label: 'Afro bouclée', slot: 'cheveux', back: p(cloud([[9,45],[5,37],[4,28],[7,19],[13,11],[22,6],[32,4],[42,6],[51,11],[57,19],[60,28],[59,37],[55,45]]) + 'Q32 56 9 45Z', '%h'), art: p(cloud([[9,34],[11,27],[16,23],[24,21],[32,20],[40,21],[48,23],[53,27],[55,34]]) + 'C62 18 50 7 32 7S2 18 9 34Z', '%h') + p([[13,19],[21,13],[31,11],[42,13],[50,19],[27,17],[38,17],[9,29],[55,29]].map(([x, y]) => `M${x! - 2} ${y!}a2 2 0 1 1 2 2`).join(''), 'none', 1.2) },
  meches: { label: 'Trois poils', slot: 'cheveux', art: rope('M31 14Q29 2 20 4M32 14Q32 1 39 0M34 14Q40 6 47 10', '%h', 1.6) },
  echarpe: { label: 'Écharpe', slot: 'cou', art: p('M11 51Q32 66 53 51L56 58Q32 74 8 58Z', '#ff5533') + p('M39 62l8-3 4 9h-9z', '#ff5533') },
  perles: { label: 'Perles', slot: 'cou', art: [[12, 51], [16, 56], [21, 59.5], [26.5, 61.5], [32, 62], [37.5, 61.5], [43, 59.5], [48, 56], [52, 51]].map(([x, y]) => c(x!, y!, 3, WHITE, 1.6)).join('') },
  medaille: { label: 'Médaille', slot: 'cou', art: rope('M17 54L32 62L47 54', '#3b5bff', 2.6) + c(32, 62, 5.5, '#ffcf24', 2) + star(32, 62.5) },
  bavoir: { label: 'Bavoir', slot: 'cou', art: p('M18 54Q32 62 46 54Q50 68 32 68T18 54Z', WHITE, 2) + p('M32 66Q25 61 29 59Q32 59 32 61Q32 59 35 59Q39 61 32 66Z', '#ff3d6e', 1.2) },
  grelot: { label: 'Grelot', slot: 'cou', art: rope('M13 52Q32 68 51 52', '#e8243c', 3) + c(32, 62, 5.5, '#ffcf24', 2) + p('M28 63h8M32 63v3', 'none', 1.4) },
  anneaux: { label: 'Créoles', slot: 'oreilles', art: rope('M8 40a5.500 5.500 0 1 0 .1 0M56 40a5.500 5.500 0 1 0 .1 0', '#ffcf24', 2) },
  etoilesoreilles: { label: 'Boucles étoiles', slot: 'oreilles', art: p('M8 39v6M56 39v6', 'none', 1.4) + star(8, 49) + star(56, 49) },
  ailes: { label: 'Petites ailes', slot: 'oreilles', art: '', back: p('M14 36C2 18 -2 30 3 35C-2 37 0 45 6 45C3 51 10 55 18 48ZM50 36C62 18 66 30 61 35C66 37 64 45 58 45C61 51 54 55 46 48Z', WHITE) },
  micro: { label: 'Micro-casque', slot: 'oreilles', art: rope('M9 36Q8 10 32 10T55 36', '#6b6590', 2.4) + p('M4 33h8v13H4z', '#5fd4f0') + rope('M9 45Q11 56 23 54', '#6b6590', 1.8) + c(24, 54, 3.5, INK) },
  crayon: { label: 'Petit nœud', slot: 'oreilles', art: '<g transform="rotate(28 49 19)">' + p('M49 19L38 11q-4 8 0 16zM49 19l11-8q4 8 0 16z', '#ff3d6e') + p('M41 16l4 2M57 16l-4 2', 'none', 1.4) + c(49, 19, 4, '#ff3d6e') + '</g>' },
  hawai: { label: 'Collier de fleurs', slot: 'cou', art: [[11, 50, '#ff3d6e'], [16, 56, '#ffcf24'], [23.5, 60, '#5fd4f0'], [32, 61.5, '#ff8ecb'], [40.5, 60, '#ffcf24'], [48, 56, '#3fd69b'], [53, 50, '#ff3d6e']].map(([x, y, f]) => c(x as number, y as number, 4.8, f as string, 1.8) + c(x as number, y as number, 1.3, WHITE, 0)).join('') },
  chaine: { label: 'Chaîne en or', slot: 'cou', art: rope('M11 50Q32 70 53 50', '#ffcf24', 3.4) + p('M25 58h14v11H25z', '#ffcf24', 2) + p('M34.500 61q-5-1.500-5 1t2.500 1.500t2.500 1.500t-5 1M32 59.500v8', 'none', 1.4) },
  fleur: { label: 'Fleur à l’oreille', slot: 'oreilles', art: [[54, 19], [60, 23], [58, 30], [50, 30], [48, 23]].map(([x, y]) => c(x!, y!, 4.5, WHITE, 1.8)).join('') + c(54, 25, 4, '#ffcf24', 1.8) },
  // vus de face : les coques sont de profil, bombées vers l'extérieur, le coussinet contre la tête
  cacheoreilles: { label: 'Cache-oreilles', slot: 'oreilles', art: rope('M7 32C7 3 57 3 57 32', '#6b6590', 3) + [1, -1].map((side) => `<g transform="translate(${side === 1 ? 0 : 64} 0) scale(${side} 1)">` + p('M9 28C-2 28-2 50 9 50Z', '#ff8ecb') + p('M9 27h3q3 0 3 4v16q0 4-3 4H9z', WHITE, 1.8) + p('M5 33q-2 3-1.500 7', 'none', 1.4) + '</g>').join('') },
  coeurs: { label: 'Lunettes aviateur', slot: 'yeux', art: [1, -1].map((side) => `<g transform="translate(${side === 1 ? 0 : 64} 0) scale(${side} 1)">` + `<path d="M14 28Q22 26 30 29Q31 45 22 45Q13 44 14 28Z" fill="#3bb8ff" fill-opacity=".55" stroke-width="2.6"/>` + p('M18 31l5-1', 'none', 1.6) + p('M14 30l-6 3') + '</g>').join('') + p('M29 30q3-3 6 0M28 27h8') },
  troisd: { label: 'Lunettes 3D', slot: 'yeux', art: p('M11 26h42v15H36l-4-5-4 5H11z', WHITE) + p('M15 29h13v9H15z', '#ff3d3d', 1.6) + p('M36 29h13v9H36z', '#3bb8ff', 1.6) + p('M11 29l-4 3M53 29l4 3') },
  barbe: { label: 'Barbe', slot: 'bouche', art: p('M8 39Q13 47 22 44Q32 40 42 44Q51 47 56 39Q60 58 46 66Q40 72 32 69Q24 72 18 66Q4 58 8 39ZM32 46a8.500 5.500 0 1 0 .1 0Z', '%h') },
  bulle: { label: 'Bulle de chewing-gum', slot: 'bouche', art: c(34, 55, 10, '#ff8ecb') + p('M28 52q1-4 5-5', 'none', 1.8) },
  pansement: { label: 'Pansement', slot: 'bouche', art: '<g transform="rotate(-35 46 46)">' + p('M39 42.500h14a3.500 3.500 0 0 1 0 7H39a3.500 3.500 0 0 1 0-7z', '#ffcf9e', 1.6) + p('M43 42.500v7M49 42.500v7', 'none', 1.2) + p('M45 45h.1M47 47h.1', 'none', 1.4) + '</g>' },
};

// Les chapeaux sont remontés pour ne pas manger le haut de la tête (qui culmine à y = 13).
// Toque, cône et ampoule ont une base plate : ils sont posés tout en haut.
const LIFT: Record<string, string> = {
  toque: 'translate(0 -4.5)', cone: 'translate(0 -6)', ampoule: 'translate(0 -5.5)',
  ...Object.fromEntries(['melon', 'crotte', 'casquette', 'helice', 'couronne', 'cowboy', 'canard', 'diable', 'oeuf', 'champignon', 'grenouille', 'poulpe', 'entonnoir']
    .map((k) => [k, 'translate(0 -2)'])),
};
for (const [key, move] of Object.entries(LIFT)) ACCESSORIES[key]!.art = `<g transform="${move}">${ACCESSORIES[key]!.art}</g>`;
// Les cheveux enveloppent la tête ronde : remontés et un peu élargis autour de son centre.
// La crête et les trois poils partent déjà du sommet : on les remonte seulement.
for (const [key, hairdo] of Object.entries(ACCESSORIES).filter(([, x]) => x.slot === 'cheveux')) {
  const wrap = key === 'iroquois' || key === 'meches' ? 'translate(0 -2)' : 'translate(32 38) scale(1.06) translate(-32 -40)';
  hairdo.art = `<g transform="${wrap}">${hairdo.art}</g>`;
  if (hairdo.back) hairdo.back = `<g transform="${wrap}">${hairdo.back}</g>`;
}
// Ce qui se porte au cou descend au contraire, pour épouser le bas arrondi de la tête (y = 63).
for (const item of Object.values(ACCESSORIES).filter((x) => x.slot === 'cou')) item.art = `<g transform="translate(0 3)">${item.art}</g>`;

export type Robot = { eyes: string; wears: string[]; mood?: string; hair?: string };

const EYE_X = [24.5, 39.5] as const;
// un œil : blanc, iris à la couleur choisie (noir si blanc), pupille et éclat, regard de côté
const tint = (color: string) => (color === WHITE ? INK : color);
// iris à la couleur choisie, pupille et éclat
const iris = (x: number, y: number, color: string, r: number) => `<g stroke="none"><circle cx="${x}" cy="${y}" r="${r}" fill="${tint(color)}"/><circle cx="${x}" cy="${y}" r="${r * 0.5}" fill="${INK}"/><circle cx="${x + 1.1}" cy="${y - 1.3}" r="1.1" fill="#fff"/></g>`;
const white = (x: number) => `<ellipse cx="${x}" cy="34" rx="7" ry="8" fill="${WHITE}" stroke-width="1.6"/>`;
const eye = (x: number, color: string, r = 4.2, y = 33) => white(x) + iris(x + 2.4, y, color, r);
// paupière : le haut de l'œil au-dessus d'une ligne (hauteurs à gauche et à droite)
const lid = (x: number, left: number, right: number, head: string) => {
  const side = (y: number) => 7 * Math.sqrt(1 - ((y - 34) / 8) ** 2);
  return `<path d="M${x - side(left)} ${left}A7 8 0 ${(left + right) / 2 > 34 ? 1 : 0} 1 ${x + side(right)} ${right}Z" fill="${head}" stroke-width="1.6"/>`;
};
const closed = (x: number) => p(`M${x - 5.500} 34q5.500 5 11 0`);
const BROWS = p('M17 23L30 28M35 26L46 21', 'none', 3.6);

export const MOODS: Record<string, { label: string; lids?: [number, number][]; brows?: string; eyes?: (color: string) => string; mouth: string; extra?: string }> = {
  content: { label: 'Content', mouth: 'M27 50q5 4.500 10 0' },
  malin: { label: 'Malin', brows: BROWS, mouth: 'M27 50q6 4 11-2' },
  fache: { label: 'Fâché', lids: [[29, 33], [33, 29]], brows: p('M17 24L30 29M34 29L47 24', 'none', 3.6), mouth: 'M27 52q5-4 10 0' },
  triste: { label: 'Triste', lids: [[34, 29], [29, 34]], mouth: 'M28 53q4-5 8 0' },
  blase: { label: 'Blasé', lids: [[33, 33], [33, 33]], mouth: 'M27 51h10' },
  surpris: { label: 'Surpris', eyes: (color) => EYE_X.map((x) => eye(x, color, 2.6)).join(''), mouth: 'M32 47.500a3 3.800 0 1 0 .1 0Z' },
  langue: { label: 'Tire la langue', mouth: 'M25 48q7 5 14 0', extra: p('M28 50v6q4 8 9 0v-6q-4 2-9 0z', '#ff6fa5', 1.8) + p('M32.500 52v5', 'none', 1.2) },
  louche: { label: 'Louche', eyes: (color) => EYE_X.map((x, i) => white(x) + iris(x + (i ? -2.8 : 2.8), i ? 37 : 32, color, 3.8)).join(''), mouth: 'M27 51q3-4 5 0t5 0' },
  hypno: { label: 'Hypnotisé', eyes: (color) => EYE_X.map((x) => white(x) + `<g stroke="${tint(color)}">` + p(`M${x} 34a1.200 1.200 0 0 1 2.400 0a2.400 2.400 0 0 1-4.800 0a3.600 3.600 0 0 1 7.200 0a4.800 4.800 0 0 1-9.600 0`, 'none', 1.6) + '</g>').join(''), mouth: 'M26 49h12q-1 8-6 8t-6-8z' },
  amour: { label: 'Amoureux', eyes: (color) => EYE_X.map((x) => p(`M${x + (x < 32 ? -1 : 1)} 40c-11-7-6.5-15 0-9c6.5-6 11 2 0 9Z`, color === WHITE ? '#ff3d6e' : color, 1.8)).join(''), mouth: 'M26 48q6 10 12 0z' },
  clin: { label: 'Clin d’œil', eyes: (color) => eye(EYE_X[0], color) + p(`M${EYE_X[1] - 5.5} 35q5.5-6 11 0`, 'none', 2.6), mouth: 'M26 49q6 6 12-1' },
  rire: { label: 'Mort de rire', eyes: () => EYE_X.map((x) => p(`M${x - 5.5} 36q5.5-8 11 0`, 'none', 2.8)).join(''), mouth: 'M23 47h18q-1 11-9 11t-9-11z', extra: p('M27 55q5-4 10 0q-5 4-10 0z', '#ff6fa5', 1.2) },
  pleure: { label: 'En larmes', lids: [[34, 29], [29, 34]], mouth: 'M27 54q5-7 10 0', extra: [19, 45].map((x) => p(`M${x} 40q-7 9 0 11q7-2 0-11z`, '#5fd4f0', 1.6)).join('') },
  ko: { label: 'K.O.', eyes: () => EYE_X.map((x) => p(`M${x - 4.5} 30l9 9M${x + 4.5} 30l-9 9`, 'none', 2.8)).join(''), mouth: 'M26 52q3-3 6 0t6 0' },
  etoile: { label: 'Des étoiles plein les yeux', eyes: () => EYE_X.map((x) => star(x + (x < 32 ? -0.5 : 0.5), 34)).join(''), mouth: 'M24 48q8 12 16 0z' },
  bisou: { label: 'Bisou', eyes: () => closed(EYE_X[0]) + closed(EYE_X[1]), mouth: 'M30 47q6 1 1 3.500q5 2.500-1 3.500', extra: p('M45 52c-7-4.500-4-10 0-6c4-4 7 1.500 0 6z', '#ff3d6e', 1.4) },
  timide: { label: 'Timide', lids: [[31, 31], [31, 31]], mouth: 'M29 51q3 2.500 6 0', extra: [17, 47].map((x) => `<ellipse cx="${x}" cy="45" rx="5" ry="3" fill="#ff3d6e" opacity=".6" stroke="none"/>`).join('') },
  dents: { label: 'Grand sourire', mouth: 'M22 47h20q-2 10-10 10t-10-10z', extra: p('M22 47h20l-1 4H23z', WHITE, 1.6) + p('M28 47v4M32 47v4M36 47v4', 'none', 1) },
};

export function parseRobot(icon: string): Robot | undefined {
  const [kind, eyes, wears, , mood, hair] = icon.split(':');
  if (kind !== 'bot') return;
  return { eyes: /^#[0-9a-f]{6}$/i.test(eyes ?? '') ? eyes! : EYES[0]!, wears: (wears ?? '').split(',').filter((k) => Object.keys(ACCESSORIES).includes(k)), mood: Object.keys(MOODS).includes(mood ?? '') ? mood : 'content', hair: /^#[0-9a-f]{6}$/i.test(hair ?? '') ? hair! : HAIR };
}

export const encodeRobot = ({ eyes, wears, mood = 'content', hair = HAIR }: Robot) => `bot:${eyes}:${wears.join(',')}::${mood}:${hair}`;

// surnom facultatif de 4 lettres, pour les étiquettes du menu
export const nickname = (icon: string) => (icon.startsWith('bot:') ? icon.split(':')[3] ?? '' : '');
export const withNickname = (icon: string, nick: string) => {
  const parts = icon.split(':');
  if (parts[0] !== 'bot') return icon;
  parts[3] = [...nick.replace(/:/g, '').trim()].slice(0, 4).join('');
  return parts.join(':');
};

export function robot({ eyes, wears, mood = 'content', hair = HAIR }: Robot, head: string, size: number): string {
  // « dodo » n'est pas proposée dans l'éditeur : elle sert au réveil en sursaut
  const face = mood === 'dodo' ? { mouth: 'M30 50a2.5 3 0 1 0 5 0a2.5 3 0 1 0-5 0Z', eyes: () => closed(EYE_X[0]) + closed(EYE_X[1]), lids: undefined, brows: '', extra: '' } : MOODS[mood] ?? MOODS.content!;
  const worn = (slots: Slot[]) => wears.map((k) => ACCESSORIES[k]!).filter((a) => slots.includes(a.slot)).map((a) => a.art).join('').split('%h').join(hair).split('%t').join(head);
  const back = wears.map((k) => ACCESSORIES[k]!.back ?? '').join('').split('%h').join(hair);
  // tête ronde à plat : ombre portée de l'app, croissant d'ombre et reflet par-dessus la couleur choisie
  return `<svg viewBox="0 -4 64 72" width="${size}" height="${size}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
    ${back}
    <circle cx="34.5" cy="40.5" r="25" fill="${INK}" stroke="none"/>
    <circle cx="32" cy="38" r="25" fill="${head}"/>
    <path d="M50 21C62 36 56 60 34 62C28 62 23 61 19 59C40 62 55 45 50 21Z" fill="${INK}" opacity=".18" stroke="none"/>
    <path d="M12 33C13 25 18 20 25 17" fill="none" stroke="#fff" stroke-width="3" opacity=".45"/>
    ${face.eyes ? face.eyes(eyes) : EYE_X.map((x, i) => eye(x, eyes, 4.2, face.lids ? 36.5 : 33) + (face.lids ? lid(x, ...face.lids[i]!, head) : '')).join('')}
    <path d="${face.mouth}" fill="none"/>${face.extra ?? ''}
    ${worn(['cheveux'])}${worn(['cou'])}${worn(['bouche'])}${worn(['yeux'])}${worn(['tete'])}${worn(['oreilles'])}${face.brows ?? ''}</svg>`;
}
