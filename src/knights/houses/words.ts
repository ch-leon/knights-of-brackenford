// src/knights/houses/words.ts — how the seven houses' news is told: "Comings and goings" in the Crier, and their line on the Rivals page.
import { HOUSES, type HouseId } from '../../art/knights/palette';
import { NEIGHBOURS } from '../neighbours/content';
import { diceFor } from '../quests/dice';
import type { StyleId } from '../rivals/styles';
import type { RivalHouse } from '../tourney/field';
import type { Got, Move, MoveKind, PlanId } from './types';

/** Added when this lord or lady has bought somebody. */
const BOUGHT: Readonly<Record<StyleId, readonly string[]>> = {
  soup: ['{lord} served soup at the signing.', '{lord} asked about the lance arm, and then about allergies.'],
  hedge: ['{lord} has nowhere to put them, and is delighted.', '{lord} asked for a discount, then for another one.'],
  cows: ['{lord} felt their arms first, as she would at market.', 'Told their age, {lord} said cows don\'t have one.'],
  noon: ['{lord} signed the papers after lunch, on the last possible day.', '{lord} meant to do it weeks ago, and overslept.'],
  bills: ['{lord} kept the receipt, and framed it.', '{lord} has already worked out what to sell them for.'],
  moon: ['{lord} says the moon was very clear about it.', 'Asked why, {lord} pointed upwards.'],
  blunt: ['{lord} made one offer, and it was the right one.', '{lord} told them they were overpriced, and paid it.'],
};
/** Said on its own when a house's plan for the season changes. */
const PLANNED: Readonly<Record<PlanId, readonly string[]>> = {
  build: ['{lord} says this is a year for planting. {house} is after young riders.', '{house} is building for later, according to {lord}, who wouldn\'t say how much later.'],
  glory: ['{lord} wants to win this year, and doesn\'t mind what it costs. {house} is buying.', '{house} has cleared a shelf for the Grand Tourney cup.'],
  sell: ['The purse at {house} is nearly empty, and {lord} is taking offers.', '{lord} has been seen counting the spoons. {house} may have to sell somebody.'],
  again: ['{house} is starting again. {lord} thanked the old riders for their knees.', '{lord} has noticed that everybody at {house} groans when they sit down. New faces are wanted.'],
};
const LINES: Readonly<Record<Exclude<MoveKind, 'plan' | 'renewed'>, readonly string[]>> = {
  sold: ['{who} leaves {from} for {house}, for {crowns} crowns.', '{house} has bought {who} from {from} for {crowns} crowns.'],
  signed: ['{who} has signed for {house}.', '{house} has a new rider: {who}.'],
  fromYours: ['{who}, who used to ride for you, has signed for {house}.', '{who} rides for {house} now. They took their own mug.'],
  volunteer: ['{house} was a rider short, so {who} from the village is having a go.', 'Asked who could ride, {who} put a hand up. {house} says thank you, and good luck.'],
  free: ['{from} didn\'t want {who} for another season. {house} did.', '{who} walked out of {from} with one bag, and into {house} with the same one.'],
  left: ['{who} has left {house} to see the sea.', 'Nobody signed {who} after {house} let them go. There is talk of a cheese shop.'],
  broke: ['{lord} couldn\'t pay the wages at {house}, and has had to let {who} go to somebody who could.', 'No more credit at {house}. {lord} sold {who} and cried, or it was the onions.'],
  strongest: ['{house} now has the best riders in the valley. {from} used to, and would rather not talk about it.', 'Move over, {from}. {house} has the strongest riders of the seven.'],
};
const BOARD = 'They waited on your board first.';

/** How much each kind of news is worth printing. Signing somebody again is only for their house's page. */
const NEWS: Readonly<Record<MoveKind, number>> = { fromYours: 100, strongest: 45, broke: 42, sold: 35, free: 25, plan: 22, left: 12, volunteer: 15, signed: 10, renewed: 0 };
/** Added when you have ridden against them, and when they had been on your own board. */
const KNOWN = 20, WAS_YOURS_TO_HIRE = 15;
export const COLUMN = 2;

const fill = (text: string, words: Readonly<Record<string, string>>): string => text.replace(/\{(\w+)\}/g, (all, w: string) => words[w] ?? all);

export function tellMove(m: Move, style: StyleId, seed: number): string {
  const dice = diceFor(seed, m.turn, `news ${m.what} ${m.who?.id ?? m.house}`), words = { house: HOUSES[m.house].name, lord: NEIGHBOURS[style].name, from: m.from ? HOUSES[m.from].name : '', who: m.who?.title ?? '', crowns: String(m.crowns ?? 0) };
  if (m.what === 'plan') return fill(dice.pick(PLANNED[m.plan!]), words);
  if (m.what === 'renewed') return fill('{who} has signed for {house} again.', words);
  const line = fill(dice.pick(LINES[m.what]), words);
  return m.what === 'sold' ? `${line} ${fill(dice.pick(BOUGHT[style]), words)}` : m.board ? `${line} ${BOARD}` : line;
}

/** This week's column: a line or two about the other houses, the ones you would care about first, and never two about one person or two of a kind. `met` says whether you have ridden against somebody. */
export function comingsAndGoings(moves: readonly Move[], houses: readonly RivalHouse[], turn: number, seed: number, met: (riderId: string) => boolean): string[] {
  const style = (house: HouseId): StyleId => houses.find((h) => h.house === house)!.style;
  // A house that had to sell is the story, and the sale is only how it went.
  const score = (m: Move): number => NEWS[m.what] + (m.who && met(m.who.id) ? KNOWN : 0) + (m.board ? WAS_YOURS_TO_HIRE : 0);
  const best = moves.filter((m) => m.turn === turn && NEWS[m.what] > 0).map((m, i) => ({ m, i })).sort((a, b) => score(b.m) - score(a.m) || a.i - b.i).map(({ m }) => m), out: Move[] = [];
  for (const m of best) if (out.length < COLUMN && !out.some((o) => o.what === m.what || (m.who && o.who?.id === m.who.id))) out.push(m);
  return out.map((m) => tellMove(m, style(m.house), seed));
}

/** What a house is up to, for its page. */
export const PLAN_WORDS: Readonly<Record<PlanId, string>> = {
  build: 'Looking for young riders who will be good one day',
  glory: 'Out to win this year, and buying',
  sell: 'Short of money, and selling',
  again: 'Starting again with new faces',
};
/** What a house has bought and had made better, the latest first, once each: "Lately: Fine plate, and a new horse called Gravy." Null for nothing. */
export function gotText(got: readonly Got[], lead: string): string | null {
  const names = [...new Set([...got].reverse().map(({ how, name, slot }) => (slot === 'lance' ? 'better lances' : slot === 'horse' ? (how === 'bought' ? `a horse called ${name}` : `${name}, back from training`) : `${name.charAt(0).toLowerCase()}${name.slice(1)}`)))];
  return names.length ? `${lead}: ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]!}` : names[0]!}.` : null;
}
/** How full the purse looks from outside, by weeks of wages in it. */
export const purseWord = (weeks: number): string => (weeks < 1 ? 'The purse is empty' : weeks < 4 ? 'The purse is thin' : weeks < 12 ? 'There is money in the purse' : 'The purse needs two people to lift it');
