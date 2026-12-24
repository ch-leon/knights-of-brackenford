// src/knights/rivals/ledger.ts — who you have met, how it went, and how sore everyone still is.
//
// Every step takes a ledger and returns a new one. After a competition, call `noteCompetition` beside
// `settle` and save both together. Before entering one, pass the rival houses through `callOut`, so that
// A Matter of Honour is with somebody who has beaten you.
import type { HouseId } from '../../art/knights/palette';
import { branch } from '../people/roll';
import { isOver, type Bout, type Competition, type RivalHouse } from '../tourney';
import type { HouseOf } from '../houses';
import { isPassing } from '../tourney/field';
import { grewLines, settledLines } from './content';
import { RIVALS_TUNING as T } from './tuning';
import type { FeudLevel, RivalLedger, RivalNews, RivalRecord } from './types';

export const newLedger = (season = 1): RivalLedger => ({ season, rivals: {}, noted: [] });

const NEVER_MET: RivalRecord = { met: 0, won: 0, metNow: 0, wonNow: 0, heat: 0, owed: false, settled: 0, last: { season: 0, week: 0 } };

const levelAt = (heat: number): FeudLevel => T.levels.filter((from) => heat >= from).length - 1 as FeudLevel;

/** The ledger as it stands in a season: this season's counts start again, and old feuds have cooled. */
export function asOf(ledger: RivalLedger, season: number): RivalLedger {
  const turned = season - ledger.season;
  if (turned <= 0) return ledger;
  const rivals = Object.fromEntries(Object.entries(ledger.rivals).map(([id, r]) => [id, { ...r, metNow: 0, wonNow: 0, heat: Math.floor(r.heat * T.keeps ** turned) }]));
  return { season, rivals, noted: [] };
}

export const recordOf = (ledger: RivalLedger, rivalId: string): RivalRecord => ledger.rivals[rivalId] ?? NEVER_MET;
export const feudOf = (ledger: RivalLedger, rivalId: string): FeudLevel => levelAt(recordOf(ledger, rivalId).heat);

/** Jousts against every rider of this rival's house, all career. A house shares its riding style, so this is what teaches it. */
export function metHouse(ledger: RivalLedger, rivalId: string, houseOf: HouseOf): number {
  const house = houseOf(rivalId);
  return house === null ? 0 : againstHouse(ledger, house, houseOf).met;
}
/** The jousts against somebody since they came to the house they are in, or retired from. */
function since({ met, won, before = {} }: RivalRecord): Pick<RivalRecord, 'met' | 'won'> {
  return Object.values(before).reduce((n, b) => ({ met: n.met - b.met, won: n.won - b.won }), { met, won });
}
/** Jousts against a house, and how many of them your knights won. Riders who have retired from it, or have moved since, still count for what they rode there. */
export function againstHouse(ledger: RivalLedger, house: HouseId, houseOf: HouseOf): Pick<RivalRecord, 'met' | 'won'> {
  const all = Object.entries(ledger.rivals).flatMap(([id, r]) => [...((houseOf(id) ?? r.retired) === house ? [since(r)] : []), ...(r.before?.[house] ? [r.before[house]] : [])]);
  return { met: all.reduce((n, r) => n + r.met, 0), won: all.reduce((n, r) => n + r.won, 0) };
}
/** They have left this house for another. Their record and any feud go with them, and what you learnt of the old house stays with it. */
export function moveRival(ledger: RivalLedger, id: string, from: HouseId): RivalLedger {
  const r = ledger.rivals[id];
  if (!r) return ledger;
  const here = since(r), was = r.before?.[from];
  return { ...ledger, rivals: { ...ledger.rivals, [id]: { ...r, before: { ...r.before, [from]: { met: here.met + (was?.met ?? 0), won: here.won + (was?.won ?? 0) } } } } };
}

/** They have ridden their last. Nobody feuds with somebody's grandmother, but what you learnt of their house you keep. */
export function retireRival(ledger: RivalLedger, id: string, from: HouseId): RivalLedger {
  const r = ledger.rivals[id];
  return r ? { ...ledger, rivals: { ...ledger.rivals, [id]: { ...r, heat: 0, owed: false, retired: from } } } : ledger;
}

/** What beating them in A Matter of Honour would pay in extra renown. 0 if they owe you nothing. */
export function settlingPays(ledger: RivalLedger, rivalId: string): number {
  return recordOf(ledger, rivalId).owed ? T.settling[feudOf(ledger, rivalId)] : 0;
}

/** Who your Matter of Honour is with: the worst feud with somebody who has beaten you, or null if there is none. */
export function grudgeWith(ledger: RivalLedger): string | null {
  const when = (r: RivalRecord): number => r.last.season * 100 + r.last.week;
  const sore = Object.entries(ledger.rivals).filter(([id, r]) => r.owed && feudOf(ledger, id) > 0);
  sore.sort(([a, x], [b, y]) => y.heat - x.heat || when(y) - when(x) || (a < b ? -1 : 1));
  return sore[0]?.[0] ?? null;
}

/** The rival houses for `enter`, with the one you have a grudge with marked. */
export function callOut(rivals: readonly RivalHouse[], ledger: RivalLedger, season: number): RivalHouse[] {
  const id = grudgeWith(asOf(ledger, season));
  return rivals.map((h) => ({ ...h, riders: h.riders.map((r) => ({ ...r, grudge: r.id === id })) }));
}

/** One joust, from your side. */
function meet(r: RivalRecord, c: Competition, won: boolean, fell: boolean, theyFell: boolean): RivalRecord {
  const { season, week } = c.offer, sting = won ? T.heat.won : T.heat.lost + (fell ? T.heat.fell : 0);
  return {
    ...r, met: r.met + 1, won: r.won + (won ? 1 : 0), metNow: r.metNow + 1, wonNow: r.wonNow + (won ? 1 : 0),
    heat: Math.min(T.most, r.heat + sting), owed: r.owed || !won, last: { season, week, won, fell: theyFell },
  };
}

export interface Noted { ledger: RivalLedger; news: RivalNews[]; /** Extra renown for the house, on top of the prizes. */ renown: number }

/**
 * Write down a finished competition. Doing it again changes nothing and pays nothing.
 * The Masked Stranger is left out: remembering them would give the game away. Their mystery is stranger.ts.
 */
export function noteCompetition(ledger: RivalLedger, c: Competition): Noted {
  if (!isOver(c)) throw new Error('This competition is still going');
  const { offer } = c, now = asOf(ledger, offer.season);
  if (offer.season < now.season || now.noted.includes(offer.id)) return { ledger, news: [], renown: 0 };
  const rivals = { ...now.rivals }, news: RivalNews[] = [];
  const met = offer.competition === 'stranger' ? [] : c.entrants.filter((e) => !c.mine.includes(e.id) && !isPassing(e));
  for (const { id, name } of met) {
    const jousts = c.bouts.filter((b: Bout) => (b.left === id && c.mine.includes(b.right)) || (b.right === id && c.mine.includes(b.left)));
    if (!jousts.length) continue;
    const before = recordOf(now, id), was = levelAt(before.heat), rng = branch(offer.seed, `news ${id}`);
    let after = before;
    for (const b of jousts) after = meet(after, c, b.winner !== id, b.fallen !== null && b.fallen !== id, b.fallen === id);
    const say = (lines: readonly string[]): string => rng.pick(lines).replace(/{rival}/g, name);
    if (offer.competition === 'grudge' && before.owed && was > 0 && jousts[0]!.winner !== id) {
      after = { ...after, heat: 0, owed: false, settled: after.settled + 1 };
      news.push({ kind: 'settled', rivalId: id, feud: was, line: say(settledLines[was]), renown: T.settling[was] });
    } else if (levelAt(after.heat) > was) {
      const feud = levelAt(after.heat);
      news.push({ kind: 'grew', rivalId: id, feud, line: say(grewLines[feud]), renown: 0 });
    }
    rivals[id] = after;
  }
  return { ledger: { ...now, rivals, noted: [...now.noted, offer.id] }, news, renown: news.reduce((n, x) => n + x.renown, 0) };
}
