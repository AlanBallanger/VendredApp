const pad = (n: number) => String(n).padStart(2, '0');

export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (day: string) => new Date(`${day}T12:00:00`);
export const today = () => iso(new Date());

export function fridays(count: number): string[] {
  const d = parse(today());
  d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7));
  return Array.from({ length: count }, () => {
    const day = iso(d);
    d.setDate(d.getDate() + 7);
    return day;
  });
}

const long = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

export function label(day: string | null): string {
  if (!day) return 'Jour à décider';
  const text = long.format(parse(day));
  const full = parse(day).getFullYear() === new Date().getFullYear() ? text : `${text} ${parse(day).getFullYear()}`;
  return full.charAt(0).toUpperCase() + full.slice(1);
}

export const hour = (time: string) => time.slice(0, 5).replace(':', ' h ');
