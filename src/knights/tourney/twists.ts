// src/knights/tourney/twists.ts — the twist of the day: the weather, the judge, or whatever has gone wrong
// with the bunting. About one competition in three has one, announced with the calendar.
//
// A twist is rows for the hook in src/match/joust/effects.ts, given to every rider it touches, rivals too.
// It is kept on the offer, so the odds before you enter already count it. `rule` is what the player is
// told, so if a row changes, change `rule` to match. For now twists only bend jousts.
import type { Effect } from '../../match/joust';
import type { Entrant, Offer } from './types';

type Rider = Pick<Entrant, 'order' | 'stats'>;
export interface Twist {
  title: string;
  /** How it is announced. */
  pitch: string;
  /** What it does, in plain words. */
  rule: string;
  /** Who it touches. Everybody, unless it says. */
  who?: (rider: Rider) => boolean;
  effect: Pick<Effect, 'line' | 'rules' | 'when'>;
}

const DEVOUT: readonly string[] = ['Paladin', 'Templar', 'Cleric'];
const heavy = ({ stats }: Rider): boolean => stats.strength > stats.speed;
const light = ({ stats }: Rider): boolean => stats.speed > stats.strength;

export const TWISTS = {
  rain: {
    title: 'Rain', pitch: 'It is raining. It has always been raining. The horses would like it noted.',
    rule: 'Every spur tires the horse three times as much.',
    effect: { line: "{name}'s horse is mostly puddle now.", rules: [{ kind: 'tire', times: 3 }] },
  },
  fog: {
    title: 'Thick Fog', pitch: 'Visibility is one horse. Please check who you are jousting before you start.',
    rule: 'What you can see of your rival tells you nothing.',
    effect: { line: '{name} is somewhere in there.', rules: [{ kind: 'guess' }] },
  },
  nephew: {
    title: "The Duke's Nephew Is Judging", pitch: 'He has never seen a joust. He does love a big swing.',
    rule: 'A miss scores 2 for style, as much as a broken lance.',
    effect: { line: '{name} missed beautifully. The nephew is on his feet.', rules: [{ kind: 'worth', outcome: 'miss', points: 2 }] },
  },
  bishop: {
    title: 'The Bishop Is Judging', pitch: 'He promises to be fair to everyone, especially his friends.',
    rule: 'A broken lance scores 3 for Paladins, Templars and Clerics.',
    who: ({ order }) => DEVOUT.includes(order),
    effect: { line: 'The Bishop winks at {name}. Three points.', rules: [{ kind: 'worth', outcome: 'shatter', points: 3 }] },
  },
  bunting: {
    title: 'Low Bunting', pitch: 'Somebody hung the flags at head height. Nobody has a ladder.',
    rule: 'Nobody can aim high.',
    effect: { line: '{name} tried to aim high and is now wearing a flag.', rules: [{ kind: 'bar', call: 'high' }] },
  },
  paint: {
    title: 'Wet Paint', pitch: 'The shields were painted this morning. They look lovely. Do not touch them.',
    rule: 'Nobody can set their shield.',
    effect: { line: '{name} will not smudge that shield for anyone.', rules: [{ kind: 'bar', call: 'brace' }] },
  },
  breakfast: {
    title: 'Second Breakfast', pitch: 'The breakfast was free, and so was the one after it. Nobody is at their best.',
    rule: "Only a third of a better rider's lead in each stat counts.",
    effect: { line: '{rival} is still full of sausage, and {name} noticed.', rules: [{ kind: 'gap', share: 1 / 3 }] },
  },
  bog: {
    title: 'Boggy Ground', pitch: 'The field has been moved to the bog. The bog was cheaper.',
    rule: 'Riders with more Strength than Speed sink: their broken lances only scrape.',
    who: heavy,
    effect: { line: '{name} is up to the stirrups in it.', rules: [{ kind: 'turn', lance: 'own', from: 'shatter', to: 'glance' }] },
  },
  gale: {
    title: 'Howling Gale', pitch: 'Hold on to your hat, your lance and any small squires.',
    rule: 'Riders with more Speed than Strength get blown about: their broken lances only scrape.',
    who: light,
    effect: { line: "The wind has borrowed {name}'s lance.", rules: [{ kind: 'turn', lance: 'own', from: 'shatter', to: 'glance' }] },
  },
  hay: {
    title: 'Hay Everywhere', pitch: 'A hay cart tipped over by the lists. Everyone has agreed to call it safety.',
    rule: 'Nobody can be knocked off. What would have been a fall cracks the shield.',
    effect: { line: '{name} bounced off the hay and straight back on.', rules: [{ kind: 'turn', lance: 'rival', from: 'unhorse', to: 'crack' }] },
  },
} as const satisfies Record<string, Twist>;

export type TwistId = keyof typeof TWISTS;
export const TWIST_IDS = Object.keys(TWISTS) as TwistId[];

/** The twist on this offer, for its card, or null. One an old save remembers and the game has dropped is no twist. */
export function twistOf({ twist }: Pick<Offer, 'twist'>): Twist | null {
  return twist && TWIST_IDS.includes(twist) ? TWISTS[twist] : null;
}

/** What the day's twist does to this rider. */
export function twistEffects(offer: Pick<Offer, 'twist'>, rider: Rider): Effect[] {
  const twist = twistOf(offer);
  return twist && (twist.who?.(rider) ?? true) ? [{ id: `twist-${offer.twist}`, name: twist.title, ...twist.effect }] : [];
}
