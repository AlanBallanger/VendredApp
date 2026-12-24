import type { Category, Unit } from './db';

export type Classic = {
  name: string; category: Category; qty: string | null; unit: Unit | null;
  price_min: number | null; price_max: number | null; note: string;
};

const KEY = 'vendredapp.classics';

export function classics(): Classic[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Classic[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

const same = (a: Classic, b: Classic) => a.category === b.category && a.name.toLowerCase() === b.name.toLowerCase();

export function keep(entry: Classic): void {
  const list = classics().filter((c) => !same(c, entry));
  localStorage.setItem(KEY, JSON.stringify([...list, entry]));
}

export function forget(entry: Classic): void {
  localStorage.setItem(KEY, JSON.stringify(classics().filter((c) => !same(c, entry))));
}

// change le nom sans toucher à sa place ni au reste (quantité, note)
export function rename(entry: Classic, name: string): void {
  const next = { ...entry, name };
  const list = classics().filter((c) => same(c, entry) || !same(c, next)).map((c) => (same(c, entry) ? next : c));
  localStorage.setItem(KEY, JSON.stringify(list));
}
