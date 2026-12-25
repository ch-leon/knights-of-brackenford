// src/knights/armoury/content.ts — every kind of thing there is, and what is said about each. The joust's own kinds and what they do are in src/match/joust/kitTuning.ts.
import type { KindOf, Slot, Step } from '../../match/joust';
import { FINDS } from './finds';
import type { Kinds, Thing } from './types';

/** For fighting on foot. The pole and the net come with the events that use them. */
export const FOOT_KINDS = ['sword', 'axe', 'spear', 'mace', 'pole', 'net'] as const;
export type FootKind = (typeof FOOT_KINDS)[number];
export const CART_KINDS = ['light', 'racer', 'war'] as const;
export type CartKind = (typeof CART_KINDS)[number];
export const PART_KINDS = ['ram', 'hubs', 'sides', 'axle'] as const;
export type PartKind = (typeof PART_KINDS)[number];

export const STEP_NAMES: Readonly<Record<Step, string>> = { 0: 'Plain', 1: 'Fine', 2: 'Master' };

export interface KindText { name: string; /** What it's good at and what it costs you. The player chooses by this, so it has to be true. */ about: string }
type Texts = { readonly [S in Exclude<keyof Kinds, 'treasure'>]: Readonly<Record<Kinds[S], KindText>> } & { readonly lance: Readonly<Record<KindOf<'lance'>, KindText>> };

export const KIND_TEXT: Texts = {
  horse: {
    fast: { name: 'Fast horse', about: 'Hard to hit, and hits hardest when spurred. Spurring tires it quickly.' },
    steady: { name: 'Steady horse', about: 'Spurring never wears it out, and it holds the lance still for you.' },
    heavy: { name: 'Heavy horse', about: 'Hits hard, and it’s hard to knock anyone off it. An easier target.' },
  },
  armour: {
    light: { name: 'Padded coat', about: 'Quick and hard to hit. Every cracked shield hurts.' },
    mail: { name: 'Mail', about: 'Nothing clever. Staying on by the saddle alone still hurts.' },
    plate: { name: 'Plate', about: 'Takes the sting out. Harder to aim in, and it tires the horse.' },
  },
  shield: {
    tower: { name: 'Big shield', about: 'Stops the most. Gets in the way when you aim high.' },
    curved: { name: 'Curved shield', about: 'Lances slide off it instead of breaking.' },
    small: { name: 'Small shield', about: 'You can see past it to aim. Stops less.' },
  },
  saddle: {
    low: { name: 'Low saddle', about: 'Hit harder. Nothing to stop you falling.' },
    high: { name: 'High saddle', about: 'Stops one fall in each joust. Easier to hit.' },
    straps: { name: 'Straps', about: 'You can’t fall off. You take everything instead.' },
  },
  lance: {
    long: { name: 'Long lances', about: 'Sometimes get there first and spoil theirs.' },
    oak: { name: 'Oak lances', about: 'Crack shields and knock people off. Hard to aim.' },
    hollow: { name: 'Hollow lances', about: 'Easy to aim, and break for points. Rarely knock anyone off.' },
  },
  weapon: {
    sword: { name: 'Sword', about: 'Good at everything, best at nothing.' },
    axe: { name: 'Great axe', about: 'One very good swing, and a wait for the next.' },
    spear: { name: 'Spear', about: 'Keeps people away. Not much use once they’re close.' },
    mace: { name: 'Mace', about: 'Doesn’t care about armour. Short.' },
    pole: { name: 'Pole', about: 'For pushing things over from a moving cart.' },
    net: { name: 'Net', about: 'Stops somebody dead, once.' },
  },
  cart: {
    light: { name: 'Light cart', about: 'Quick away. Doesn’t like being hit.' },
    racer: { name: 'Racer', about: 'Fastest down the straight. Wide in the corners.' },
    war: { name: 'War cart', about: 'Slow, and the others had better move.' },
  },
  part: {
    ram: { name: 'Ram', about: 'For whoever is in front.' },
    hubs: { name: 'Spiked hubs', about: 'For whoever is alongside.' },
    sides: { name: 'High sides', about: 'For whoever is throwing things.' },
    axle: { name: 'Wide axle', about: 'Keeps all of it the right way up.' },
  },
};

/** What to say about one thing. A find speaks for itself, and says more the better it is made. */
export function textOf({ slot, kind, step, find }: { slot: Thing['slot'] | 'lance'; kind: string; step?: Step | undefined; find?: Thing['find'] }): KindText {
  if (find) { const { name, about } = FINDS[find]; return { name, about: about(step ?? 0) }; }
  return (KIND_TEXT as Readonly<Record<string, Readonly<Record<string, KindText>>>>)[slot]![kind]!;
}

/**
 * Said the moment a thing decides a pass, under whoever brought it: what it did for them, and what it did to them.
 * Forty characters or so, because it's read while something is falling off a horse.
 */
export const MATTERED: { readonly [S in Slot]: Readonly<Record<KindOf<S>, readonly [good: string, bad: string]>> } = {
  horse: {
    fast: ['Too quick to hit cleanly.', 'Blown. Nothing left in the legs.'],
    steady: ['Steady as a table. Easy aim.', 'Not much run-up in this one.'],
    heavy: ['All that horse behind the lance.', 'You can’t miss a horse that size.'],
  },
  armour: {
    light: ['Ducked. You can’t do that in plate.', 'Nothing but padding, and it showed.'],
    mail: ['Mail took the edge off it.', 'Mail didn’t stop much of that.'],
    plate: ['Rang like a bell, and rode on.', 'Can’t see much from in there.'],
  },
  shield: {
    tower: ['The big shield ate it.', 'Couldn’t get the lance over it.'],
    curved: ['Slid straight off the curve.', 'Not enough shield there.'],
    small: ['Saw past the shield to aim.', 'Not much shield to hide behind.'],
  },
  lance: {
    long: ['Got there first.', 'A long way to hold a lance still.'],
    oak: ['Oak doesn’t bend.', 'Too heavy to hold on the mark.'],
    hollow: ['Burst beautifully.', 'It broke before it hurt anybody.'],
  },
  saddle: {
    low: ['Sat low and drove it home.', 'Nothing there to hold on to.'],
    high: ['The saddle kept them on.', 'Sat up there like a target.'],
    straps: ['Strapped on. Still there.', 'Strapped on, so it all went in.'],
  },
};
