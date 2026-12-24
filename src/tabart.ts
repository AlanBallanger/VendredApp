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

export const TAB_ART = {
  infos: art(`<g transform="rotate(-7 32 32)">${shadowed(sheet)}${list}</g>`),
  menu: art(shadowed(slice) + toppings),
  guests: `<svg viewBox="0 0 76 46" width="63" height="38" aria-hidden="true">${head('#6aa9ff', 'content', -1, 9)}${head('#f472b6', 'content', 43, 9)}${head('#7bd88f', 'content', 21, 1)}</svg>`,
};
