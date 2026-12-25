// src/match/joust/kit.ts — what a rider brings to a joust: a horse, armour, a shield, a lance and a saddle.
//
// Every kind is good at one thing and bad at another, and none is best against everybody. The numbers are
// in kitTuning.ts. A rider with no kit rides by exactly the odds there were before there was any gear, so
// a joust saved without gear is replayed as it was.
import { GEAR_TUNING as G, type GearKnobs } from './kitTuning';
import type { Condition, Outcome } from './types';

export const GEAR = {
  horse: ['fast', 'steady', 'heavy'],
  armour: ['light', 'mail', 'plate'],
  shield: ['tower', 'curved', 'small'],
  lance: ['long', 'oak', 'hollow'],
  saddle: ['low', 'high', 'straps'],
} as const;
export type Slot = keyof typeof GEAR;
export const SLOTS = Object.keys(GEAR) as Slot[];
export type KindOf<S extends Slot> = (typeof GEAR)[S][number];

/** Plain, Fine and Master. */
export type Step = 0 | 1 | 2;
/** One thing, as the joust knows it. Without a step it's Plain. */
export interface Piece<S extends Slot = Slot> {
  kind: KindOf<S>;
  step?: Step;
  /** Which of a house's things it is, for whoever has to mend it. The joust never looks. */
  id?: string;
  /** Horses only: it came out tired, so it starts as if it had been spurred once already. */
  tired?: true;
  /** Horses only: it knows this rider, so whatever it is bad at matters less. */
  known?: true;
  /** A shield somebody found on a quest. The odd thing it does is an effect like any other, so nothing in here asks. */
  find?: string;
}
/** Something odd that somebody found, carried for luck. All it does is an effect (effects.ts), so the odds never look at it. */
export interface Treasure { find: string; step?: Step; id?: string }
/** What one rider rides with. A slot left out does nothing for them, good or bad. */
export type Kit = { readonly [S in Slot]?: Readonly<Piece<S>> } & { readonly treasure?: Readonly<Treasure> };

const NOTHING: GearKnobs = {}, ALSO = G.also as Partial<Record<Slot, Record<string, GearKnobs>>>;
/** Knobs that multiply. For `seat` and `tire` less is better; what a lance does to its strikes is better for being more. */
const LESS: readonly string[] = ['seat', 'tire'];
const stronger = (what: string, x: number, step: Step): number => {
  const by = 1 + G.step * step;
  if (what === 'high') return x;
  if (LESS.includes(what)) return x < 1 ? Math.max(0, 1 + (x - 1) * by) : x;
  return x > 0 ? x * by : x;
};
/** The bad side of a horse, under somebody it knows. */
const gentler = (what: string, x: number): number => (LESS.includes(what) ? (x > 1 ? 1 + (x - 1) * (1 - G.known.off) : x) : x < 0 ? x * (1 - G.known.off) : x);
const made = new Map<string, GearKnobs>();
/** What one thing does at its step. */
export function knobsOf(slot: Slot, { kind, step = 0, known }: Readonly<Piece>): GearKnobs {
  const plain = (G[slot] as Record<string, GearKnobs>)[kind]!;
  if (!step && !known) return plain;
  const key = `${kind}${slot}${step}${known ? 'known' : ''}`, was = made.get(key);
  if (was) return was;
  const { strike, ...rest } = plain, out: Record<string, number> = {};
  for (const [what, x] of Object.entries(rest) as [string, number][]) out[what] = stronger(what, x, step);
  for (const [what, x] of Object.entries(ALSO[slot]?.[kind] ?? {}) as [string, number][]) out[what] = (out[what] ?? (LESS.includes(what) ? 1 : 0)) + x * step;
  if (known) {
    for (const [what, x] of Object.entries(out)) out[what] = gentler(what, x);
    for (const [what, x] of Object.entries((G.known.also as Record<string, GearKnobs>)[kind] ?? {}) as [string, number][]) out[what] = (out[what] ?? 0) + x;
  }
  const knobs: GearKnobs = { ...out, ...(strike ? { strike: Object.fromEntries(Object.entries(strike).map(([o, x]) => [o, x > 1 ? 1 + (x - 1) * (1 + G.step * step) : x])) } : {}) };
  made.set(key, knobs);
  return knobs;
}

/** How many times this horse has been spurred, for all it knows: one that came out tired has had one already. */
export const spursIn = (kit: Kit | undefined, condition: Condition): number => condition.spurs + (kit?.horse?.tired ? 1 : 0);

export const isSplit = (condition: Condition): boolean => condition.cracks >= G.broken;
/** What each of their things does in the state they are in. */
export const knobsOn = (kit: Kit | undefined, condition: Condition): readonly GearKnobs[] =>
  (kit ? SLOTS.map((slot) => { const piece = kit[slot]; return !piece || (slot === 'shield' && isSplit(condition)) ? NOTHING : knobsOf(slot, piece); }) : []);

type Sum = 'aim' | 'nerve' | 'force' | 'spur' | 'guard' | 'dodge' | 'slip';
export const sum = (of: readonly GearKnobs[], what: Sum): number => of.reduce((n, k) => n + (k[what] ?? 0), 0);
export const times = (of: readonly GearKnobs[], what: 'seat' | 'high' | 'tire'): number => of.reduce((n, k) => n * (k[what] ?? 1), 1);
export const strikes = (of: readonly GearKnobs[], what: 'shatter' | 'crack' | 'unhorse'): number => of.reduce((n, k) => n * (k.strike?.[what] ?? 1), 1);
export const firstOf = (kit: Kit | undefined): number => (kit?.lance ? knobsOf('lance', kit.lance).first ?? 0 : 0);

/** Whether their saddle stops the fall that is coming. A high one does it once a joust. */
export const staysOn = (kit: Kit | undefined, condition: Condition): boolean => kit?.saddle?.kind === 'straps' || (kit?.saddle?.kind === 'high' && !condition.held);
/** Whether this hit hurts the rider: light armour hurts whenever the shield goes, and staying on by the saddle alone hurts anybody not in plate. */
export const smarts = (kit: Kit | undefined, hit: Outcome, held: boolean): boolean => kit !== undefined && ((hit === 'crack' && kit.armour?.kind === 'light') || (held && kit.armour?.kind !== 'plate'));
