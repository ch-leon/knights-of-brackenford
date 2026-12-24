// Rivals who remember you (src/knights/rivals): the ledger, how feuds grow and cool, who turns up to a
// Matter of Honour, the words, and how it all goes over a career.
import { describe, expect, it } from 'vitest';
import {
  asOf, callOut, feudOf, fightingTalk, grudgeWith, newLedger, noteCompetition, recordOf, RIVALS_TUNING as T, settlingPays,
  type FeudLevel, type RivalLedger, type RivalRecord,
} from '../../src/knights/rivals';
import { grewLines, SETTLED, settledLines, STRANGERS, TAUNTS } from '../../src/knights/rivals/content';
import { houseOf } from '../../src/knights/houses';
import { COMPETITION_NUMBERS, enter, fieldFor, rideOut, rivalHouses, type Bout, type Competition, type CompetitionId, type Entrant, type Offer } from '../../src/knights/tourney';
import { career } from './rivalBots';
import { flat, RICH } from './tourneyBots';

const offerOf = (competition: CompetitionId, week = 1, season = 1, seed = week): Offer => ({ id: `s${season}-w${week}-${competition}`, competition, season, week, seed });
const HOUSES = rivalHouses(1, 1, RICH.house), RIDERS = HOUSES.flatMap((h) => h.riders), AT = houseOf(HOUSES);
const [ANN, BEN] = [RIDERS[0]!, RIDERS[20]!];
const ME = flat('k0', 45);

/** A finished single joust against this rider, ending how you like. */
function duel(them: Pick<Entrant, 'id' | 'name'>, won: boolean, offer: Offer, fell = false): Competition {
  const rider: Entrant = { ...flat(them.id, 45), name: them.name, house: 'dragon' };
  const bout: Bout = { label: 'The joust', left: ME.id, right: rider.id, winner: won ? ME.id : rider.id, by: 'points', score: { left: 1, right: 1 }, fallen: fell ? (won ? rider.id : ME.id) : null };
  const entry = enter(offer, RICH, [ME], HOUSES);
  if (!entry.ok) throw new Error(entry.message);
  return { ...entry.competition, entrants: [ME, rider], bouts: [bout] };
}
/** One joust a week against one rival: `W` won, `L` lost, `F` lost by falling off. */
const after = (them: Pick<Entrant, 'id' | 'name'>, story: string, season = 1, from = newLedger()): RivalLedger =>
  [...story].reduce((l, how, i) => noteCompetition(l, duel(them, how === 'W', offerOf('goose', i + 1, season), how === 'F')).ledger, from);
const holding = (id: string, r: Partial<RivalRecord>): RivalLedger =>
  ({ season: 1, noted: [], rivals: { [id]: { met: 1, won: 0, metNow: 1, wonNow: 0, heat: 0, owed: true, settled: 0, last: { season: 1, week: 1 }, ...r } } });

describe('the ledger', () => {
  it('counts every joust with a rival, in every shape, and nobody else', () => {
    for (const id of ['quarterday', 'cheese', 'bridge', 'neighbours', 'goose', 'novices'] as const) for (let seed = 1; seed <= 15; seed++) {
      const { enter: [, most] } = COMPETITION_NUMBERS[id], team = Array.from({ length: most }, (_, i) => flat(`k${i}`, 40, id));
      const entry = enter(offerOf(id, 1, 1, seed), RICH, team, HOUSES);
      if (!entry.ok) throw new Error(entry.message);
      const c = rideOut(entry.competition), { ledger } = noteCompetition(newLedger(), c);
      const theirs = c.bouts.filter((b) => [b.left, b.right].some((x) => x.startsWith('rival-')) && [b.left, b.right].some((x) => c.mine.includes(x)));
      const records = Object.values(ledger.rivals);
      expect(records.reduce((n, r) => n + r.met, 0)).toBe(theirs.length);
      expect(records.reduce((n, r) => n + r.won, 0)).toBe(theirs.filter((b) => c.mine.includes(b.winner)).length);
      expect(Object.keys(ledger.rivals).every((r) => r.startsWith('rival-'))).toBe(true);
    }
  });

  it('writes a competition down once, however often it is asked, even after a reload', () => {
    const c = duel(ANN, false, offerOf('goose')), once = noteCompetition(newLedger(), c);
    const again = noteCompetition(JSON.parse(JSON.stringify(once.ledger)) as RivalLedger, c);
    expect(again).toEqual({ ledger: once.ledger, news: [], renown: 0 });
    // Nor does last season's, turning up late.
    const later = asOf(once.ledger, 2);
    expect(noteCompetition(later, c).ledger).toEqual(later);
  });

  it('will not write down a competition that is still going, or give away the Masked Stranger', () => {
    expect(() => noteCompetition(newLedger(), { ...duel(ANN, true, offerOf('goose')), bouts: [] })).toThrow();
    expect(noteCompetition(newLedger(), duel(ANN, false, offerOf('stranger'))).ledger.rivals).toEqual({});
    expect(fightingTalk(after(ANN, 'LLL'), offerOf('stranger'), ANN, AT)).toBeNull();
  });
});

describe('a feud', () => {
  it('grows with every meeting, and faster the worse it goes', () => {
    const heat = (story: string): number => recordOf(after(ANN, story), ANN.id).heat;
    expect(heat('W')).toBeGreaterThan(0); expect(heat('L')).toBeGreaterThan(heat('W')); expect(heat('F')).toBeGreaterThan(heat('L'));
    expect(feudOf(newLedger(), ANN.id)).toBe(0); expect(feudOf(after(ANN, 'LL'), ANN.id)).toBe(1); expect(feudOf(after(ANN, 'FFF'), ANN.id)).toBe(2);
    expect(feudOf(after(ANN, 'FFFFF'), ANN.id)).toBe(3); expect(heat('FFFFFFFFFFFF')).toBe(T.most);
  });

  it('is news when it reaches a new level, and only then', () => {
    const l = after(ANN, 'L'), up = noteCompetition(l, duel(ANN, false, offerOf('goose', 2)));
    expect(up.news).toMatchObject([{ kind: 'grew', rivalId: ANN.id, feud: 1, renown: 0 }]); expect(up.news[0]!.line).toContain(ANN.name); expect(up.renown).toBe(0);
    expect(noteCompetition(up.ledger, duel(ANN, true, offerOf('goose', 3))).news).toEqual([]);
  });

  it('cools between seasons, but nobody forgets the score', () => {
    const l = after(ANN, 'FFFF'), next = recordOf(asOf(l, 2), ANN.id);
    expect(next).toMatchObject({ met: 4, won: 0, metNow: 0, wonNow: 0, heat: 6, owed: true });
    expect(asOf(l, 3)).toEqual(asOf(asOf(l, 2), 3)); expect(asOf(l, 1)).toBe(l);
  });
});

describe('a Matter of Honour', () => {
  const comes = (l: RivalLedger, season = 1): string => fieldFor(offerOf('grudge', 9, season), callOut(HOUSES, l, season), 1, RICH.house)[0]!.id;

  it('is with the rival who beat you, however good they are, and the sorest one first', () => {
    for (const r of RIDERS) expect(comes(after(r, 'LL'))).toBe(r.id);
    const both = after(BEN, 'FF', 1, after(ANN, 'LL'));
    expect(grudgeWith(both)).toBe(ANN.id); // The same weeks are only written down once.
    const two: RivalLedger = { ...newLedger(), rivals: { ...after(ANN, 'LL').rivals, ...after(BEN, 'FF').rivals } };
    expect(grudgeWith(two)).toBe(BEN.id);
  });

  it('is with whoever the field sends when nobody has beaten you, or it was long ago', () => {
    const usual = fieldFor(offerOf('grudge', 9), HOUSES, 1, RICH.house)[0]!.id;
    expect(comes(newLedger())).toBe(usual); expect(comes(after(ANN, 'WWWWW'))).toBe(usual);
    expect(grudgeWith(asOf(after(ANN, 'LL'), 2))).toBeNull();
  });

  it('changes nobody else on the calendar', () => {
    for (const id of ['quarterday', 'cheese', 'goose', 'stranger', 'neighbours'] as const)
      expect(fieldFor(offerOf(id), callOut(HOUSES, after(ANN, 'FFFF'), 1), 1, RICH.house)).toEqual(fieldFor(offerOf(id), HOUSES, 1, RICH.house));
  });

  it('settles the feud and pays extra if you win, once', () => {
    for (const level of [1, 2, 3] as const) {
      const l = holding(ANN.id, { heat: T.levels[level] }), promised = settlingPays(l, ANN.id), offer = offerOf('grudge', 9);
      expect(fightingTalk(l, offer, ANN, AT)!.renown).toBe(promised);
      const won = noteCompetition(l, duel(ANN, true, offer));
      expect(promised).toBe(T.settling[level]); expect(won.renown).toBe(promised); expect(won.news).toMatchObject([{ kind: 'settled', feud: level }]);
      expect(recordOf(won.ledger, ANN.id)).toMatchObject({ heat: 0, owed: false, settled: 1, met: 2, won: 1 });
      expect(grudgeWith(won.ledger)).toBeNull(); expect(noteCompetition(won.ledger, duel(ANN, true, offer)).renown).toBe(0);
    }
  });

  it('makes things worse if you lose, and pays nothing where there was no score to settle', () => {
    const l = after(ANN, 'LL'), lost = noteCompetition(l, duel(ANN, false, offerOf('grudge', 9)));
    expect(lost.renown).toBe(0); expect(recordOf(lost.ledger, ANN.id).heat).toBeGreaterThan(recordOf(l, ANN.id).heat); expect(grudgeWith(lost.ledger)).toBe(ANN.id);
    expect(noteCompetition(after(ANN, 'WWWWW'), duel(ANN, true, offerOf('grudge', 9))).renown).toBe(0);
  });

  it('is the only place a feud is settled', () => {
    const r = noteCompetition(after(ANN, 'LL'), duel(ANN, true, offerOf('goose', 9)));
    expect(r.renown).toBe(0); expect(grudgeWith(r.ledger)).toBe(ANN.id); expect(fightingTalk(after(ANN, 'LL'), offerOf('goose', 9), ANN, AT)!.renown).toBe(0);
  });
});

describe('the words before a joust', () => {
  const says = (l: RivalLedger, season = 1): string => fightingTalk(l, offerOf('goose', 11, season), ANN, AT)!.record;
  it('gets the record right', () => {
    expect(says(newLedger())).toBe('You have never met.');
    expect(says(after(ANN, 'L'))).toBe('Second time this season. You lost the last one.');
    expect(says(after(ANN, 'LL'))).toBe('Third time this season. You have won neither.');
    expect(says(after(ANN, 'LLL'))).toBe('Fourth time this season. You have won none of them.');
    expect(says(after(ANN, 'LWL'))).toBe('Fourth time this season. You have won one of them.');
    expect(says(after(ANN, 'WWW'))).toBe('Fourth time this season. You have won all of them.');
    expect(says(after(ANN, 'W'), 2)).toBe('You met once, in another season. You won.');
    expect(says(after(ANN, 'WL'), 2)).toBe('First time this season, but you have met twice before. You have won one of them.');
    expect(says(after(ANN, 'LLLLLLLLLLL'))).toBe('Yet another time this season. You have won none of them.');
  });

  it('matches the taunt to the feud and to who is ahead, and says the same thing every time', () => {
    const from = (lines: readonly string[]): string[] => lines.map((l) => l.replace('{rival}', ANN.name));
    const taunt = (l: RivalLedger): string => fightingTalk(l, offerOf('goose', 11), ANN, AT)!.taunt;
    expect(from(STRANGERS)).toContain(taunt(newLedger())); expect(from(TAUNTS[1].ahead)).toContain(taunt(after(ANN, 'LL')));
    expect(from(TAUNTS[1].behind)).toContain(taunt(after(ANN, 'WWWWW'))); expect(from(TAUNTS[1].level)).toContain(taunt(after(ANN, 'LWLW')));
    expect(from(TAUNTS[3].ahead)).toContain(taunt(after(ANN, 'FFFFF'))); expect(from(SETTLED)).toContain(taunt(holding(ANN.id, { settled: 1, owed: false })));
    expect(taunt(after(ANN, 'LL'))).toBe(taunt(after(ANN, 'LL')));
    expect(fightingTalk(newLedger(), offerOf('goose'), { id: 'wanderer-0', name: 'Nobody' }, AT)).toBeNull();
  });

  it('has no line twice, none too long for a phone, and always says who', () => {
    const all = [...STRANGERS, ...SETTLED, ...Object.values(TAUNTS).flatMap((t) => Object.values(t).flat()), ...Object.values(grewLines).flat(), ...Object.values(settledLines).flat()];
    expect(new Set(all).size).toBe(all.length);
    for (const l of all) { expect(l).toContain('{rival}'); expect(l.length).toBeLessThanOrEqual(120); }
    for (const l of [1, 2, 3] as FeudLevel[]) { expect(grewLines[l].length).toBeGreaterThan(0); expect(settledLines[l].length).toBeGreaterThan(0); }
  });
});

describe('over a career', () => {
  const careers = Array.from({ length: 30 }, (_, i) => career(i + 1, 5, 45)), mean = (f: (c: (typeof careers)[number]) => number): number => careers.reduce((n, c) => n + f(c), 0) / careers.length;
  it('starts a feud or two in the first season, and keeps sworn enemies rare', () => {
    expect(mean((c) => c.feuds[0]![1]! + c.feuds[0]![2]! + c.feuds[0]![3]!)).toBeGreaterThan(2);
    for (const season of [0, 2, 4]) expect(mean((c) => c.feuds[season]![3]!)).toBeLessThan(3);
    expect(mean((c) => c.feuds[4]![3]!)).toBeGreaterThan(0.5);
  });
  it('settles some feuds, for a bonus and not a living', () => {
    expect(mean((c) => c.settled)).toBeGreaterThan(2);
    expect(mean((c) => c.bonus) / mean((c) => c.renown)).toBeLessThan(0.12);
  });
});
