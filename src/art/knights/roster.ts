// src/art/knights/roster.ts — the eight named knights: who they are and how they are drawn.
//
// Names, orders, traits and six of the stat lines come from the standalone prototype
// (src/domain/knights.ts there). Pip and Iri never had any, so theirs are
// marked `draft`: bible section 7 (Knights) is still open.
import type { Badge, Pattern } from './arms';
import type { HouseId } from './palette';
import type { Face } from './people/face';
import { telltalesOf } from './people/telltales';

export const KNIGHT_IDS = ['torra', 'cael', 'pip', 'iri', 'hesper', 'bram', 'osric', 'aldous'] as const;
export type KnightId = (typeof KNIGHT_IDS)[number];

/** Bible section 6: the six stats on the chibi sheet, in the prototype's order. */
export const STAT_IDS = ['strength', 'speed', 'defense', 'melee', 'archery', 'piety'] as const;
export type StatId = (typeof STAT_IDS)[number];

export const STAT_NAMES: Readonly<Record<StatId, string>> = {
  strength: 'Strength', speed: 'Speed', defense: 'Defense', melee: 'Melee', archery: 'Archery', piety: 'Piety',
};

export const GEAR_IDS = [
  'sword', 'shield', 'lance', 'crossbow', 'helm', 'gauntlet', 'chalice', 'potion', 'key', 'horn', 'horseshoe',
] as const;
export type GearId = (typeof GEAR_IDS)[number];

/** The sheet's four positional body types. */
export type Build = 'heavy' | 'balanced' | 'nimble' | 'compact';
export type Head = 'bascinet' | 'hood' | 'cap' | 'winged' | 'greatHelm' | 'horned' | 'tonsure' | 'crowned';
export type Weapon = 'broadsword' | 'longsword' | 'shortsword' | 'dagger' | 'axe' | 'mace' | 'spear' | 'net';
export type Shield = 'tower' | 'kite' | 'heater' | 'round' | 'buckler';
export type LanceKind = 'long' | 'oak' | 'hollow';
export type SaddleKind = 'high' | 'straps';
export type ArmourKind = 'light' | 'mail' | 'plate';
export type Made = Readonly<Partial<Record<'horse' | 'armour' | 'shield' | 'lance' | 'saddle', 1 | 2>>>;
export type Emblem = Badge;
export type Metal = 'steel' | 'iron' | 'silver';
export type Coat = 'bay' | 'dun' | 'grey' | 'black' | 'chestnut' | 'white' | 'roan' | 'palomino';

export interface Look {
  build: Build;
  head: Head;
  /** A hired knight's own head, drawn instead of `head`. `head` then only picks the clothes under it. */
  face?: Face;
  /** A view-only expression after a result is revealed. Never stored on the knight. */
  reaction?: 'victory' | 'defeat';
  /** Theirs stays on through any fall, because nobody is to see who it is. */
  keepsHat?: true;
  metal: Metal;
  weapon: Weapon;
  /** Nobody who fights: a portrait leaves the weapon out. */
  unarmed?: true;
  shield?: Shield;
  /** What they are armoured in for the day. Missing means whatever `head` and `metal` have them in. */
  armour?: ArmourKind;
  /** What they joust with. Missing means the plain striped one. */
  lance?: LanceKind;
  /** What keeps them on the horse. Missing means the plain one. */
  saddle?: SaddleKind;
  /** Which of it is better than plain: 1 has a trim in the house's colours, 2 has metalwork that catches the light. */
  made?: Made;
  emblem: Emblem;
  /** How their house divides its cloth. Missing means plain. */
  pattern?: Pattern;
  /** Undyed surcoat with house-coloured borders, for the Templar. */
  creamSurcoat?: true;
  cape?: true;
  fur?: true;
  quiver?: true;
  robe?: true;
  /** What goes up in the air when they win. */
  raises: 'weapon' | 'banner';
}

export interface Mount {
  /** Only the three horses the prototype names have one. */
  name?: string;
  coat: Coat;
}

/** All the drawing code needs to know about someone. */
export interface Figure {
  look: Look;
  mount: Mount;
  /** Ids into src/knights/people/traits.ts. Some can be seen: people/telltales.ts. */
  traits?: readonly string[];
}

export interface Knight extends Figure {
  id: KnightId;
  name: string;
  title: string;
  order: string;
  trait: string;
  stats: Readonly<Record<StatId, number>>;
  /** The prototype never gave them a trait or stats: these are placeholders, not a design decision. */
  draft?: true;
  gear: readonly GearId[];
  /** The colours they are shown in first. Any knight can wear any house. */
  house: HouseId;
}

const sheet = (strength: number, speed: number, defense: number, melee: number, archery: number, piety: number) =>
  ({ strength, speed, defense, melee, archery, piety });

export const KNIGHTS: Readonly<Record<KnightId, Knight>> = {
  torra: {
    id: 'torra', name: 'Torra', title: 'Dame Torra Flint', order: 'Crusader', trait: 'Comet',
    stats: sheet(55, 45, 55, 60, 20, 40), gear: ['sword', 'shield', 'lance', 'helm'], house: 'lastlight-teal',
    look: { build: 'heavy', head: 'bascinet', metal: 'steel', weapon: 'broadsword', shield: 'tower', emblem: 'cross', raises: 'weapon' },
    mount: { name: 'Bramble', coat: 'bay' },
  },
  cael: {
    id: 'cael', name: 'Cael', title: 'Sir Cael Reed', order: 'Archer', trait: 'Bloom',
    stats: sheet(45, 55, 50, 35, 70, 45), gear: ['crossbow', 'sword', 'lance', 'horn'], house: 'emerald',
    look: { build: 'nimble', head: 'hood', metal: 'steel', weapon: 'shortsword', emblem: 'leaf', quiver: true, raises: 'weapon' },
    mount: { name: 'Pudding', coat: 'dun' },
  },
  pip: {
    id: 'pip', name: 'Pip', title: 'Pip', order: 'Squire', trait: 'In training',
    stats: sheet(25, 50, 25, 25, 35, 40), draft: true, gear: ['shield', 'lance', 'horseshoe', 'key'], house: 'lastlight-azure',
    look: { build: 'compact', head: 'cap', metal: 'steel', weapon: 'dagger', shield: 'buckler', emblem: 'star', raises: 'weapon' },
    mount: { coat: 'palomino' },
  },
  iri: {
    id: 'iri', name: 'Iri', title: 'Iri Vale', order: 'Paladin', trait: 'Violet petals',
    stats: sheet(55, 60, 50, 55, 45, 60), draft: true, gear: ['sword', 'lance', 'helm', 'potion'], house: 'silverwind',
    look: { build: 'nimble', head: 'winged', metal: 'silver', weapon: 'longsword', shield: 'round', emblem: 'wing', cape: true, raises: 'weapon' },
    mount: { name: 'Mist', coat: 'grey' },
  },
  hesper: {
    id: 'hesper', name: 'Hesper', title: 'Dame Hesper Crane', order: 'Templar', trait: 'Vigil',
    stats: sheet(50, 50, 55, 55, 25, 60), gear: ['sword', 'shield', 'lance', 'chalice'], house: 'sun-templar',
    look: { build: 'balanced', head: 'greatHelm', metal: 'steel', weapon: 'longsword', shield: 'kite', emblem: 'sun', creamSurcoat: true, raises: 'weapon' },
    mount: { coat: 'white' },
  },
  bram: {
    id: 'bram', name: 'Bram', title: 'Bram Oxley', order: 'Berserker', trait: 'Thunder',
    stats: sheet(65, 50, 35, 70, 15, 10), gear: ['gauntlet', 'lance', 'horn', 'potion'], house: 'dragon',
    look: { build: 'heavy', head: 'horned', metal: 'iron', weapon: 'axe', emblem: 'claw', fur: true, raises: 'weapon' },
    mount: { coat: 'black' },
  },
  osric: {
    id: 'osric', name: 'Osric', title: 'Brother Osric Ashby', order: 'Cleric', trait: 'Blessing',
    stats: sheet(45, 50, 60, 40, 20, 80), gear: ['gauntlet', 'lance', 'chalice', 'potion'], house: 'royal-guard',
    look: { build: 'balanced', head: 'tonsure', metal: 'steel', weapon: 'mace', emblem: 'cross', robe: true, raises: 'weapon' },
    mount: { coat: 'roan' },
  },
  aldous: {
    id: 'aldous', name: 'Aldous', title: 'Sir Aldous Thorne', order: 'Commander', trait: 'Banner',
    stats: sheet(55, 55, 55, 60, 40, 35), gear: ['sword', 'shield', 'lance', 'horn'], house: 'lionheart',
    look: { build: 'balanced', head: 'crowned', metal: 'steel', weapon: 'longsword', shield: 'heater', emblem: 'lion', cape: true, raises: 'banner' },
    mount: { coat: 'chestnut' },
  },
};

export function isKnightId(id: unknown): id is KnightId {
  return typeof id === 'string' && (KNIGHT_IDS as readonly string[]).includes(id);
}

/** Anyone who can be drawn: one of the eight by id, or whoever has a look and a horse, such as a hired knight or a rival. */
export type Someone = KnightId | Figure;
export const figureOf = (who: Someone): Figure => (typeof who === 'string' ? KNIGHTS[who] : who);

const keys = new WeakMap<Figure, string>();
/**
 * Names a picture of them for a cache. It is made from everything that is drawn and nothing else, so two
 * people never share one, even if a rival house and a hiring board have given them the same id.
 */
export function figureKey(who: Someone): string {
  if (typeof who === 'string') return who;
  let key = keys.get(who);
  if (key === undefined) { const { face, made, ...look } = who.look, parts = (o: object): string => Object.entries(o).sort().map((e) => e.join('=')).join(','); key = `${who.mount.coat};${parts(look)};${face ? parts(face) : ''}${made ? `;${parts(made)}` : ''};${telltalesOf(who).join()}`; keys.set(who, key); }
  return key;
}
