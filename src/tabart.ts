// icônes d'onglets façon autocollants : aplats, contour épais et ombre portée, comme le reste de l'app
import { robot } from './robot';

const INK = '#170f33';
const art = (body: string) => `<svg viewBox="0 0 64 64" width="38" height="38" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${body}</svg>`;
const shape = (d: string, fill: string, width = 3.6) => `<path d="${d}" fill="${fill}" stroke-width="${width}"/>`;
const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke-width="3"/>`;
const shadowed = (body: string) => `<g transform="translate(3 3)" fill="${INK}">${body.replace(/fill="[^"]*"/g, `fill="${INK}"`)}</g>${body}`;

// Infos : une liste
const sheet = shape('M11 6H51V56H11Z', '#e9806e');
const list = [18, 31, 44].map((y, i) => dot(21, y, 3.8, ['#ffcf24', '#3fd69b', '#5fd4f0'][i]!) + `<path d="M30 ${y}H42" fill="none" stroke="#fffaf0" stroke-width="4.500"/>`).join('');
// Menu : une part de pizza trois fromages
const slice = shape('M9 17Q32 6 55 17L32 59Z', '#e8432a');
const toppings = shape('M8 17C18 4 46 4 56 17L52 23Q32 12 12 23Z', '#e08b30') + dot(24, 27, 5.5, '#fffaf0') + dot(41, 28, 5, '#fffaf0') + dot(32, 43, 4.5, '#fffaf0');
// Participants : trois têtes comme celles des profils
const head = (color: string, mood: string, x: number, y: number) => robot({ eyes: '#fffaf0', wears: [], mood }, color, 34).replace('<svg ', `<svg x="${x}" y="${y}" `);

// Photos : un polaroïd avec soleil et colline
const polaroid = shape('M10 8H54V56H10Z', '#fffaf0');
const view = shape('M16 14H48V42H16Z', '#5fd4f0') + dot(39, 22, 4.5, '#ffcf24') + shape('M16 42L27 27L35 36L40 32L48 42Z', '#3fd69b');

export const TAB_ART = {
  photos: art(`<g transform="rotate(7 32 32)">${shadowed(polaroid)}${view}</g>`),
  infos: art(`<g transform="rotate(-7 32 32)">${shadowed(sheet)}${list}</g>`),
  menu: art(shadowed(slice) + toppings),
  guests: `<svg viewBox="0 0 76 46" width="63" height="38" aria-hidden="true">${head('#6aa9ff', 'content', -1, 9)}${head('#f472b6', 'content', 43, 9)}${head('#7bd88f', 'content', 21, 1)}</svg>`,
};

// lignes de l'onglet Infos : mêmes autocollants, un seul fond (jaune) et des détails crème
const sticker = (turn: number, body: string) => `<svg viewBox="0 0 64 64" width="42" height="42" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><g transform="rotate(${turn} 32 32)">${body}</g></svg>`;
const SUN = '#ffcf24', CREAM = '#fffaf0';
const line = (d: string) => `<path d="${d}" fill="none"/>`;

export const FACT_ART = {
  calendar: sticker(-7, shadowed(shape('M9 12H55V56H9Z', SUN)) + line('M9 26H55M21 6V17M43 6V17') + [21, 32, 43].map((x) => [36, 46].map((y) => `<circle cx="${x}" cy="${y}" r="2.600" fill="${INK}" stroke="none"/>`).join('')).join('')),
  pin: sticker(6, shadowed(shape('M32 6C9 6 8 32 32 58C56 32 55 6 32 6Z', SUN)) + dot(32, 25, 8, CREAM)),
  clock: sticker(-6, shadowed(`<circle cx="32" cy="32" r="25" fill="${SUN}"/>`) + dot(32, 32, 17, CREAM) + line('M32 21V32L40 37')),
  info: sticker(-5, shadowed(`<circle cx="32" cy="32" r="25" fill="${SUN}"/>`) + line('M32 30V45') + dot(32, 19, 2.5, INK)),
  edit: sticker(6, shadowed(shape('M11 8H53V42L39 56H11Z', SUN)) + shape('M53 42H39V56Z', CREAM) + line('M20 21H44M20 31H44M20 41H31')),
};

// catégories de l'éditeur de profil : mêmes autocollants, fond jaune et détails crème
const cat = (turn: number, body: string) => sticker(turn, body).replace('width="42" height="42"', 'width="32" height="32"');
export const CAT_ART = {
  // chapeau de fête à pompon
  chapeaux: cat(-8, shadowed(shape('M32 12L53 55H11Z', SUN)) + line('M24 29L42 35M18 42L46 52') + dot(32, 11, 7, CREAM)),
  // faux nez à lunettes et moustache
  visage: cat(5, shadowed(shape('M32 44C26 37 9 40 8 54C17 60 28 57 32 50C36 57 47 60 56 54C55 40 38 37 32 44Z', SUN)) + dot(18, 20, 11, CREAM) + dot(46, 20, 11, CREAM) + line('M29 18Q32 14 35 18') + `<circle cx="19" cy="21" r="3" fill="${INK}" stroke="none"/><circle cx="45" cy="21" r="3" fill="${INK}" stroke="none"/>`),
  // banane gominée
  cheveux: cat(-5, shadowed(shape('M9 55C5 30 16 13 34 13C40 4 56 6 58 18C54 14 48 15 46 19C55 25 57 38 55 55L46 55C46 42 42 35 34 33C26 37 18 36 18 36L18 55Z', SUN)) + line('M17 28Q25 19 37 21')),
  // nœud papillon
  style: cat(-7, shadowed(shape('M28 27L8 15V49L28 37Z', SUN) + shape('M36 27L56 15V49L36 37Z', SUN)) + shape('M25 24H39V40H25Z', CREAM)),
  // grimace : clin d'œil et langue tirée
  humeur: cat(6, shadowed(`<circle cx="32" cy="32" r="25" fill="${SUN}"/>`) + line('M19 25Q23 20 27 25') + `<circle cx="42" cy="24" r="4" fill="${INK}" stroke="none"/>` + shape('M27 40V47C27 57 41 57 41 47V40Z', '#ff8ecb') + line('M18 39Q32 44 47 38')),
};

// boutons de la fiche d'ajout ; le fond passe en crème sur les boutons jaunes (--sticker)
const FILL = 'var(--sticker, #ffcf24)';
const btn = (turn: number, body: string) => sticker(turn, body).replace('width="42" height="42"', 'width="30" height="30"');
const STAR = 'M32 6L40 23L58 25L45 38L48 57L32 48L16 57L19 38L6 25L24 23Z';

export const BTN_ART = {
  // sac de courses
  bring: btn(-7, line('M22 24V17C22 4 42 4 42 17V24') + shadowed(shape('M11 22H53L49 57H15Z', FILL)) + line('M22 31Q32 42 42 31')),
  // deux copains
  ask: btn(4, shadowed(`<circle cx="23" cy="37" r="18" fill="${FILL}"/>`) + shadowed(`<circle cx="44" cy="25" r="15" fill="${CREAM}"/>`) + [[17, 34], [29, 34], [39, 22], [49, 22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.8" fill="${INK}" stroke="none"/>`).join('') + line('M17 44Q23 50 29 44M39 30Q44 34 49 30')),
  classics: btn(-8, shadowed(shape(STAR, FILL))),
  keep: btn(8, shadowed(shape(STAR, FILL)) + dot(48, 48, 12, CREAM) + line('M48 42V54M42 48H54')),
  check: btn(-4, shadowed(shape('M6 33L17 23L26 32L48 10L59 21L26 54Z', FILL))),
};

// cotillons de l'écran d'accueil : cornet à rayures, serpentins et confettis
const ribbon = (d: string, color: string) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="9"/><path d="${d}" fill="none" stroke="${color}" stroke-width="3.6"/>`;
export const POPPER = `<svg viewBox="0 0 96 96" width="88" height="88" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
  ${ribbon('M40 40C34 30 46 24 38 12', '#5fd4f0')}${ribbon('M54 46C62 34 66 50 76 36S84 28 88 30', '#ff8ecb')}${ribbon('M50 42C56 32 48 24 60 16', '#3fd69b')}
  ${shape('M8 88L28 36L60 68Z', '#e9806e')}
  <path d="M21 54L42 75M15 70L27 82" fill="none" stroke="#fffaf0" stroke-width="6"/>
  <path d="M8 88L28 36L60 68Z" fill="none"/>
  <ellipse cx="44" cy="52" rx="23" ry="7" transform="rotate(45 44 52)" fill="${CREAM}"/>
  ${dot(20, 22, 4.5, SUN)}${dot(72, 16, 5, '#e9806e')}${dot(80, 58, 4.5, '#3fd69b')}${dot(66, 76, 3.5, '#5fd4f0')}
  <path d="M55 6L61 13L54 17Z" fill="#c3b4ff" stroke-width="3"/><path d="M80 45L90 43L86 52Z" fill="${SUN}" stroke-width="3"/>
</svg>`;
