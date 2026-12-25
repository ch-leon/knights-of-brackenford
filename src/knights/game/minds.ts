// src/knights/game/minds.ts — who minds what you do with a horse, or with who has the best of the armoury, and what they are told.
// Each is one fact in the long memory, so it shows under "Why?", and each can be read on the page before you do it.
import { thingIn, isHorse, knowsRider, type HorseThing, type Thing, type Wearing } from '../armoury';
import { feelingBetween } from '../bonds';
import { knightIn, turnOf, type HouseKnight } from '../house';
import { nameList } from '../quests';
import { MOVES } from '../loyalty';
import { WEIGHTS } from '../memory';
import type { Offer } from '../tourney';
import { ours, putOnRecord } from './memory';
import type { Game } from './systems';

type Sees = Pick<Game, 'house' | 'armoury'>;
export const MINDS = {
  /** How many steps and things better a rival's whole set has to be before anybody notices. */
  betterBy: 3,
} as const;

/** Whom you told that this horse is theirs, while your word lasts and they are here. */
export function promisedTo({ house }: Pick<Game, 'house'>, t: Thing | undefined): HouseKnight | null {
  const word = t?.horse?.promised;
  return word && word.until >= turnOf(house) ? knightIn(house, word.to) ?? null : null;
}
/** Everybody at home this horse knows. */
export const knownBy = ({ house }: Pick<Game, 'house'>, t: Thing): HouseKnight[] => house.knights.filter((k) => knowsRider(t, k.id));

/**
 * Whoever minds seeing this knight on this horse: those it knows, unless it knows this one as well or they are friends, and whoever was
 * promised it. Only when it changes hands: nobody is hurt all over again each week it stays with the same rider.
 */
export function mindsGiving(game: Sees, t: Thing | undefined, rider: string): HouseKnight[] {
  const to = knightIn(game.house, rider), word = promisedTo(game, t);
  if (!isHorse(t) || !to || word === to || t.outings[t.outings.length - 1]?.rider === to.name) return [];
  return game.house.knights.filter((k) => k !== to && feelingBetween(k, to) !== 'friends' && (k === word || (knowsRider(t, k.id) && !knowsRider(t, rider))));
}
const loses = (n: number): string => `${Math.abs(n)} loyalty`;
const points = (what: 'horseGiven' | 'horseSold' | 'worseGear'): number => MOVES[what]!.points;
const each = (who: readonly HouseKnight[]): string => (who.length === 1 ? '' : ' each');
export const givingText = (game: Sees, t: HorseThing, rider: string): string | null => {
  const who = mindsGiving(game, t, rider), word = promisedTo(game, t);
  if (!who.length) return null;
  return word && who.length === 1 && who[0] === word ? `You promised ${t.horse.name} to ${word.name}, who will lose ${loses(points('horseGiven'))}` : `${nameList(who.map((k) => k.name))} will mind, and lose ${loses(points('horseGiven'))}${each(who)}`;
};
export function sellingText(game: Pick<Game, 'house'>, t: Thing): string | null {
  const who = knownBy(game, t);
  return who.length ? `${nameList(who.map((k) => k.name))} will never forget it, and lose${who.length === 1 ? 's' : ''} ${loses(points('horseSold'))}${each(who)}` : null;
}

/** How much a set is worth to somebody looking at it from the next horse along: a point for each thing the house owns, and one for each step. */
export function finery({ armoury }: Pick<Game, 'armoury'>, on: Wearing = {}): number {
  return [on.horse, on.armour, on.shield, on.saddle, on.treasure].reduce((n, id) => { const t = thingIn(armoury, id); return t ? n + 1 + t.step : n; }, 0);
}
export interface Slight { who: HouseKnight; better: HouseKnight }
/** Whoever is sent out in a good deal worse than somebody they can't stand, at the same event. */
export function slighted(game: Sees, sets: Readonly<Record<string, Wearing>>): Slight[] {
  const there = Object.keys(sets).flatMap((id) => knightIn(game.house, id) ?? []);
  return there.flatMap((who): Slight[] => {
    const better = there.find((o) => { const feel = feelingBetween(who, o); return (feel === 'rivals' || feel === 'notSpeaking') && finery(game, sets[o.id]) - finery(game, sets[who.id]) >= MINDS.betterBy; });
    return better ? [{ who, better }] : [];
  });
}
export const slightText = ({ who, better }: Slight): string => `${who.name} can see what ${better.name} was given, and will lose ${loses(points('worseGear'))}`;

/** What these knights will hold against you if they all ride out like this. */
export const mindings = (game: Sees, sets: Readonly<Record<string, Wearing>>): string[] => [
  ...Object.entries(sets).flatMap(([rider, { horse, spare }]) => [horse, spare?.id].flatMap((id) => { const t = thingIn(game.armoury, id), text = isHorse(t) ? givingText(game, t, rider) : null; return text ? [`${isHorse(t) ? t.horse.name : ''} for ${knightIn(game.house, rider)!.name}: ${text}`] : []; })),
  ...slighted(game, sets).map(slightText),
];

/** They have ridden out like this. `was` is the game before they did. */
export function minded(game: Game, was: Game, sets: Readonly<Record<string, Wearing>>, offer: Offer): Game {
  const given = Object.entries(sets).flatMap(([rider, { horse, spare }]) => [horse, spare?.id].flatMap((id) => {
    const t = thingIn(was.armoury, id), who = mindsGiving(was, t, rider);
    return who.length ? [{ what: 'horseGiven' as const, by: ours(game), to: ours(game, ...who.map((k) => k.id)), other: ours(game, rider), about: t!.horse!.name, weight: WEIGHTS.horseGiven }] : [];
  }));
  return putOnRecord(game, [...given, ...slighted(was, sets).map(({ who, better }) => ({ what: 'worseGear' as const, by: ours(game), to: ours(game, who.id), other: ours(game, better.id), about: offer.competition, weight: WEIGHTS.worseGear }))]);
}
/** This horse has been sold. `was` is the game with it still in the stable. */
export function soldTheirs(game: Game, was: Game, t: Thing): Game {
  const who = knownBy(was, t);
  return who.length ? putOnRecord(game, [{ what: 'horseSold', by: ours(game), to: ours(game, ...who.map((k) => k.id)), about: t.horse!.name, weight: WEIGHTS.horseSold }]) : game;
}
