import {
  Archive, ArrowLeft, ArrowRight, Beer, Bell, CakeSlice, CalendarDays, CalendarPlus, Cat, Check, CircleQuestionMark, Clock, Crown, CupSoda,
  Dog, Flame, Ghost, Hand, Heart, House, Image, Info, MapPin, Scale, Minus, Moon, Music, Package, Palette, PartyPopper, Pencil, Pizza, Plus,
  Popcorn, Rocket, Settings, Share2, Star, Sun, Trash2, Users, UtensilsCrossed, Volume2, VolumeX, LogOut, Weight, Wine, X, Zap, type IconNode,
} from 'lucide';

const icons = {
  image: Image, palette: Palette, archive: Archive, debate: Scale, bell: Bell, settings: Settings, back: ArrowLeft, sound: Volume2, mute: VolumeX, out: LogOut, next: ArrowRight, beer: Beer, cake: CakeSlice, calendar: CalendarDays, add_date: CalendarPlus,
  cat: Cat, check: Check, maybe: CircleQuestionMark, clock: Clock, crown: Crown, soda: CupSoda, dog: Dog, flame: Flame,
  ghost: Ghost, hand: Hand, heart: Heart, house: House, info: Info, pin: MapPin, minus: Minus, moon: Moon, music: Music,
  box: Package, party: PartyPopper, edit: Pencil, pizza: Pizza, plus: Plus, popcorn: Popcorn, rocket: Rocket,
  share: Share2, star: Star, sun: Sun, trash: Trash2, users: Users, meal: UtensilsCrossed, wine: Wine, weight: Weight, close: X, zap: Zap,
} satisfies Record<string, IconNode>;

export type IconName = keyof typeof icons;

export const AVATARS: IconName[] = ['cat', 'dog', 'pizza', 'beer', 'wine', 'music', 'rocket', 'ghost', 'crown', 'flame', 'star', 'heart', 'zap', 'moon', 'sun', 'party'];

export function icon(name: string, size = 20): string {
  const node: IconNode = icons[name as IconName] ?? icons.star;
  const body = node.map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('');
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
