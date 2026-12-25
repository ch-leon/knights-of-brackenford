// src/knights/armoury/types.ts — what a house keeps in its armoury, as plain data. The save's `armoury` section is an `Armoury`.
import type { Coat } from '../../art/knights/roster';
import type { KindOf, Kit, Slot, Step } from '../../match/joust';
import type { HabitId } from './horseWords';
import type { FootKind, CartKind, PartKind } from './content';
import type { FindId, TreasureKind } from './finds';

export type { Step };

/** The kinds of everything that is kept as a thing of its own. Lances are not: they're bought by the armful, see `Armoury.lances`. */
export interface Kinds {
  horse: KindOf<'horse'>;
  armour: KindOf<'armour'>;
  shield: KindOf<'shield'>;
  saddle: KindOf<'saddle'>;
  weapon: FootKind;
  cart: CartKind;
  part: PartKind;
  /** Something odd from a quest that isn't a shield. One a rider, carried for luck. */
  treasure: TreasureKind;
}
export type ThingSlot = keyof Kinds;

/** What somebody did with a thing, for its history. */
export interface Outing {
  turn: number;
  /** The rider's name on the day. They may have left since. */
  rider: string;
  /** What the event was called. */
  at: string;
  won: boolean;
  /** What it came home with, if it did. */
  broke?: Damage;
}
/** A crack or a dent, a shield in two pieces that will be a step worse, or gone for good. */
export type Damage = 'damaged' | 'dropped' | 'lost';

/** Who a horse is. */
export interface HorseSelf {
  name: string;
  coat: Coat;
  /** The turn it was first ready to ride, which is what its age is counted from. For a horse bought grown it is before you had it, and can be below nought. */
  since: number;
  /** Ask `habitOf`, which knows what to say when this is missing. */
  habit?: HabitId;
  /** How tired it is, as a number nobody is shown. Ask `horseLegs` for the word. */
  tired?: number;
  /** Events with each rider, by id. Ask `knowsRider`. */
  together?: Readonly<Record<string, number>>;
  /** You told this knight it is theirs, up to and including this turn. */
  promised?: { to: string; until: number };
}

/** A horse nobody rides any more: at grass, or under a stone. */
export interface FieldHorse { /** What its id was in the stable. */ id: string; name: string; coat: Coat; /** When it left the stable. */ turn: number; died?: boolean }
/** A horse the dealer has with him, and what he is asking. */
export interface ForSale { id: string; kind: KindOf<'horse'>; horse: HorseSelf; crowns: number }

export interface Thing<S extends ThingSlot = ThingSlot> {
  /** Never used twice in one house, even once the thing is gone. */
  id: string;
  slot: S;
  kind: Kinds[S];
  step: Step;
  /** Crowns put into it so far, upgrades included. Nothing for a horse who was here before there was an armoury. */
  paid: number;
  /** Horses only. */
  horse?: HorseSelf;
  /** Which one of the finds this is (finds.ts), if a quest brought it home. */
  find?: FindId;
  /** Who brought it home, and when. They may have left since. */
  found?: { by: string; name: string; turn: number };
  /** What mending it will cost. Until that's done nobody can use it. */
  mend?: number;
  /** You told the smith to start with this one. */
  first?: true;
  /** Not here, and usable again from this turn. */
  away?: { why: 'mending' | 'upgrading' | 'lame' | 'lent'; until: number };
  /** The last turn it went to an event. */
  used?: number;
  /** The latest few, oldest first. */
  outings: readonly Outing[];
}

/** What one rider has on: things by id, and which lances. Anything left out comes from the old set. */
export type Wearing = { readonly [S in 'horse' | 'armour' | 'shield' | 'saddle' | 'weapon' | 'treasure']?: string } & { readonly lance?: KindOf<'lance'>; readonly spare?: Packed; /** Nobody picked this horse for today: it is only their usual one, so if it's Tired it stays at home. */ readonly rests?: true };
/** The one spare thing: which of the house's, or which lances. With neither, it is the old set's. */
export interface Packed { slot: Slot; id?: string; lance?: KindOf<'lance'> }

/** What a rival rode in the last time anybody of yours was there to see it. */
export interface Seen { turn: number; at: string; kit: Kit }

export interface Armoury {
  things: readonly Thing[];
  /** How good the house's lances are: the fletcher does them all at once. */
  lances: Step;
  /** The fletcher is making them a step better, ready from this turn. Until then everybody has the ones they had. */
  fletching?: number;
  /** What each knight last had on, by knight. It's what they put on again unless somebody says otherwise. */
  wearing: Readonly<Record<string, Wearing>>;
  /** The field by the village, oldest first. Missing means empty. */
  field?: readonly FieldHorse[];
  /** The rivals' gear, by rider, as it was last seen. */
  seen?: Readonly<Record<string, Seen>>;
  /** For the next thing's id. */
  next: number;
  /** The dealer's last visit that you looked at, by the turn he came, and the horses he has left. */
  dealt?: { visit: number; horses: readonly ForSale[] };
}

/** One line of what an event cost. */
export interface Cost {
  what: 'lances' | 'cracked' | 'split' | 'saddle' | 'dented' | 'treasure';
  /** The rider it happened to. */
  rider: string;
  /** What it happened to, by name: "Fine curved shield", "Oak lances". */
  thing: string;
  /** How many lances. */
  count?: number;
  crowns: number;
  /** Paid there and then, as lances are. The rest is for the smith. */
  paid?: true;
  /** For a split shield: whether that was the end of it. */
  lost?: true;
}
/** What an event cost, worked out once as it finishes and kept with its result. */
export type Bill = readonly Cost[];
