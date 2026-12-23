// A feast: who comes for what, how each evening goes, what it changes, and only once a season.
import { describe, expect, it } from 'vitest';
import { livery } from '../../src/art/knights/palette';
import { FEAST_ART, feastArt } from '../../src/art/knights/village';
import { FEELINGS, feelingBetween, type Feeling } from '../../src/knights/bonds';
import {
  CHANGED, changesAt, checkFeast, FEAST, KNIGHT_LINES, knightGuest, LIEGE_GUEST, LODGER_GUESTS, LORDS, MANNER_IDS, ORDER_TASTES, renownFor, sittings, SPREAD_IDS, SPREAD_TEXT, SPREADS, TIE_LINES, TRAIT_MANNERS, WORDS,
  type Guest, type MannerId,
} from '../../src/knights/feast';
import { CHECKS, chooseFood, feastHeld, gameFrom, guestList, nextWeek, ringBell, saveOf, seat, seatsNow, tableNow, whyNoFeast, whyNotRing, type Game } from '../../src/knights/game';
import { send } from '../../src/knights/house';
import { feelingOf, neighbourAt, warm } from '../../src/knights/neighbours';
import { TRAITS } from '../../src/knights/people';
import { FEAST_CSS } from '../../src/knights/ui/screens/feast';
import { comfortProblems } from '../../src/knights/ui/rules';
import { makeRng } from '../../src/utils/rng';
import { careful, careless, cameTo, houseAt, lay } from './feastBots';

const must = (done: ReturnType<typeof ringBell>): Game => { if (!done.ok) throw new Error(done.message); return done.game; };
const who = (id: string, manner: MannerId, likes: MannerId, dislikes: MannerId, more: Partial<Guest> = {}): Guest => ({ id: `knight:${id}`, name: id, manner, likes, dislikes, knightId: id, ...more });
const none = (): null => null;
/** Tie two of a house's knights together. */
const tied = (game: Game, a: string, b: string, feeling: Feeling): Game => {
  const bond = (id: string) => ({ with: id, feeling, over: 'pie' as const, since: 1 });
  return { ...game, house: { ...game.house, knights: game.house.knights.map((k) => (k.id === a ? { ...k, bond: bond(b) } : k.id === b ? { ...k, bond: bond(a) } : k)) } };
};

describe('the table', () => {
  const loud = who('Ann', 'loud', 'hungry', 'quiet'), hungry = who('Bo', 'hungry', 'odd', 'loud'), quiet = who('Cy', 'quiet', 'quiet', 'odd');
  it('only notices whoever is right beside you', () => {
    expect(sittings([loud, hungry, null, quiet], none).map((s) => s.points)).toEqual([1, -1, 0]);
    expect(sittings([quiet, loud, hungry], none).map((s) => s.points)).toEqual([0, 0, -1]);
  });
  it('counts friends, rivals and the Not Speaking', () => {
    const plain = [who('Ann', 'loud', 'odd', 'proper'), who('Bo', 'loud', 'odd', 'proper')];
    for (const f of FEELINGS) expect(sittings(plain, () => f).map((s) => s.points)).toEqual([FEAST.ties[f], FEAST.ties[f]]);
  });
  it('is easier on the cross with the pudding, and never makes anybody happy by itself', () => {
    expect(sittings([loud, hungry], none, 'pudding').map((s) => s.points)).toEqual([1, 0]);
  });
  it('mends a quarrel only with a peacemaker in the middle', () => {
    const ties = (a: string, b: string): Feeling | null => ([a, b].sort().join() === 'Ann,Cy' ? 'notSpeaking' : null);
    expect(changesAt([loud, { ...hungry, peace: true }, quiet], ties).mended).toHaveLength(1);
    expect(changesAt([loud, hungry, quiet], ties).mended).toEqual([]);
    expect(changesAt([loud, quiet, { ...hungry, peace: true }], ties).mended).toEqual([]);
  });
  it('pays its full renown only when every chair went home happy', () => {
    const a = who('A', 'odd', 'odd', 'loud'), full = sittings(Array.from({ length: FEAST.chairs }, (_, i) => ({ ...a, id: `knight:${i}` })), none);
    for (const s of SPREAD_IDS) { expect(renownFor(full, s)).toBe(SPREADS[s].renown); expect(renownFor(full.slice(1), s)).toBeLessThanOrEqual(SPREADS[s].renown); expect(renownFor(full.map((x) => ({ ...x, points: -1 })), s)).toBe(0); }
  });
});

describe('who comes', () => {
  const game = houseAt(3, 11), lord = game.neighbours.neighbours[0]!, cross: Game = { ...game, neighbours: warm(game.neighbours, lord.house, -6) };
  const why = (g: Game, spread: (typeof SPREAD_IDS)[number], id: string): string | null | undefined => guestList(g, spread).find((o) => o.guest.id === id)?.why;
  it('depends on the food, for a feuding neighbour and your liege', () => {
    expect(why(game, 'soup', `lord:${lord.who}`)).toBeNull();
    expect(why(cross, 'soup', `lord:${lord.who}`)).toBe(WORDS.no.feud); expect(why(cross, 'roast', `lord:${lord.who}`)).toBeNull();
    expect(why(game, 'roast', 'liege')).toBe(WORDS.no.liege); expect(why(game, 'works', 'liege')).toBeNull();
  });
  it('leaves out whoever is on a quest, and lets a rider home for supper', () => {
    const [a, b] = game.house.knights, off = (id: string, kind: 'quest' | 'competition', g: Game): Game => { const o = send(g.house, [id], { kind, id: 'x', title: 'X' }, 2); if (!o.ok) throw new Error(o.message); return { ...g, house: o.house }; };
    const g = off(b!.id, 'competition', off(a!.id, 'quest', game));
    expect(why(g, 'soup', `knight:${a!.id}`)).toBe(WORDS.no.quest); expect(why(g, 'soup', `knight:${b!.id}`)).toBeNull();
  });
  it('empties the chairs of anybody who won’t come for cheaper food', () => {
    const g = seat(seat(chooseFood(game, 'works'), 0, 'liege'), 1, `lord:${lord.who}`);
    expect(seatsNow(chooseFood(g, 'soup')).map((s) => s?.id ?? null).slice(0, 2)).toEqual([null, `lord:${lord.who}`]);
  });
  it('swaps two who trade chairs, and never seats anybody twice', () => {
    let g = seat(seat(chooseFood(game, 'works'), 0, 'liege'), 1, `lord:${lord.who}`);
    g = seat(g, 1, 'liege');
    expect(g.feast.seats.slice(0, 2)).toEqual([`lord:${lord.who}`, 'liege']);
  });
});

describe('ringing the bell', () => {
  it('does exactly what the table said it would, for many tables', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const game = houseAt(seed, 11 + (seed % 2), 4), dice = makeRng(seed), spread = SPREAD_IDS[seed % 4]!, laid = seed % 3 ? careful(game, spread, dice, 60) : careless(game, spread, dice);
      const { sat } = tableNow(laid), after = must(ringBell(laid)), report = feastHeld(after)!, came = cameTo(laid);
      expect(report).toMatchObject({ ...came, seated: sat.length, spread });
      expect(after.house.renown - game.house.renown).toBe(came.renown);
      const lodgers = sat.filter((s) => s.guest.id.startsWith('lodger:')).reduce((n, s) => n + Math.sign(s.points) * (s.points === 0 ? 0 : FEAST.lodger[Math.abs(s.points) > 1 ? 1 : 0]), 0);
      expect(after.house.crowns).toBe(game.house.crowns - SPREADS[spread].cost + lodgers);
      for (const { guest, points } of sat.filter((s) => s.guest.id.startsWith('lord:'))) {
        const n = game.neighbours.neighbours.find((o) => `lord:${o.who}` === guest.id)!, now = neighbourAt(after.neighbours, n.house)!;
        expect(Math.sign(now.feeling - n.feeling), feelingOf(now)).toBe(Math.sign(points));
      }
      for (const beat of report.beats) expect(beat.text).not.toMatch(/[{}]|undefined/);
      for (const [name, value] of Object.entries(JSON.parse(JSON.stringify(saveOf(after).sections)) as object)) expect(CHECKS[name]!(value), name).toBeNull();
      expect(() => nextWeek(after)).not.toThrow();
    }
  });
  it('mends a quarrel, and makes friends or enemies of nobody who is spoken for', () => {
    let g = houseAt(5, 11); const [a, b] = g.house.knights;
    g = tied(g, a!.id, b!.id, 'notSpeaking');
    // Lady Ottoline believes soup fixes anything, and she brings her own.
    g = lay(chooseFood(g, 'soup'), [`knight:${a!.id}`, 'lord:soup', `knight:${b!.id}`, null, 'lord:noon']);
    const after = must(ringBell(g)), [x, y] = [a, b].map((k) => after.house.knights.find((o) => o.id === k!.id)!);
    expect(feelingBetween(x!, y!)).toBe('friends'); expect(x!.bond!.over).toBe('pudding');
    expect(feastHeld(after)!.beats.some((o) => o.text.includes('Lady Ottoline sat between') || o.text.includes('With Lady Ottoline'))).toBe(true);
  });
  it('happens once a season, and not while you owe wages, are short, or have a tourney on', () => {
    const laid = careless(houseAt(4, 11), 'soup', makeRng(4)), held = must(ringBell(laid));
    expect(whyNotRing(laid)).toBeNull(); expect(ringBell(held)).toMatchObject({ ok: false });
    expect(whyNoFeast(held)).toBe(WORDS.no.again); expect(whyNoFeast(nextWeek(nextWeek(held)))).toBeNull();
    expect(whyNoFeast({ ...laid, house: { ...laid.house, owed: 5 } })).toBe(WORDS.no.owing);
    expect(whyNotRing({ ...laid, house: { ...laid.house, crowns: 20 } })).toBe(WORDS.no.poor(40));
    expect(whyNotRing(chooseFood({ ...laid, feast: { ...laid.feast, seats: laid.feast.seats.map(() => null) } }, 'soup'))).toBe(WORDS.no.few(FEAST.fewest));
    const [offer] = laid.competitions.calendar, own = { ...offer!, id: `s1-w${laid.house.week}-hosted`, week: laid.house.week };
    expect(whyNoFeast({ ...laid, competitions: { ...laid.competitions, calendar: [...laid.competitions.calendar, own] } })).toBe(WORDS.no.hosting);
  });
  it('is in the Crier the week after', () => {
    const paper = nextWeek(must(ringBell(careless(houseAt(4, 11), 'soup', makeRng(4))))).crier.back.slice(-1)[0]!;
    expect([paper.lead, ...paper.others].map((s) => s.kind)).toContain('feast');
  });
  it('is worth thinking about: a careful table does far better than a careless one', () => {
    const sum = (by: typeof careless): number => Array.from({ length: 12 }, (_, i) => cameTo(by(houseAt(i + 1, 11), 'works', makeRng(i + 1))).happy).reduce((a, b) => a + b, 0) / 12;
    expect(sum(careless)).toBeLessThan(3); expect(sum(careful)).toBeGreaterThan(6);
  });
});

describe('saving', () => {
  it('opens a house from before there were feasts, and refuses nonsense', () => {
    const { feast: _, ...older } = saveOf(houseAt(2, 3)).sections as Record<string, unknown>;
    expect(gameFrom(older)!.feast).toEqual({ spread: null, seats: Array(FEAST.chairs).fill(null), last: null });
    for (const bad of [null, { spread: 'toString', seats: [], last: null }, { spread: 'soup', seats: [], last: null }, { spread: null, seats: Array(FEAST.chairs).fill(3), last: null }, { spread: null, seats: Array(FEAST.chairs).fill(null), last: {} }]) expect(checkFeast(bad)).not.toBeNull();
  });
});

describe('the words and the look', () => {
  const texts = [...Object.values(LORDS), ...Object.values(LODGER_GUESTS), LIEGE_GUEST];
  it('has a taste for everybody, and nobody likes what they can’t stand', () => {
    for (const t of [...texts, ...Object.values(ORDER_TASTES)]) expect(t.likes).not.toBe(t.dislikes);
    for (const m of MANNER_IDS) expect([...texts, ...Object.values(ORDER_TASTES)].filter((t) => t.likes === m).length, m).toBeGreaterThan(1);
    for (const id of Object.keys(TRAIT_MANNERS)) expect(TRAITS.some((t) => t.id === id), id).toBe(true);
    expect(knightGuest({ id: 'x', name: 'X', order: 'Squire', traits: ['iron-seat', 'show-off'] }).manner).toBe('loud');
  });
  it('names the neighbour in every line, and calls no knight he or she', () => {
    for (const t of texts) for (const l of [...t.happy, ...t.cross]) expect(l).toContain('{other}');
    const ours = [...Object.values(KNIGHT_LINES).flatMap((k) => Object.values(k).flat()), ...Object.values(TIE_LINES).flat(), ...Object.values(CHANGED).flat()];
    for (const l of ours) { expect(l).toContain('{name}'); expect(l).toContain('{other}'); expect(l).not.toMatch(/\b(he|she|his|her|him)\b|—/i); }
  });
  it('keeps the phone comfort rules, and draws every table', () => {
    expect(comfortProblems(FEAST_CSS)).toEqual([]);
    for (const id of SPREAD_IDS) { expect(SPREAD_TEXT[id].name).toBeTruthy(); expect(feastArt(id, livery('emerald')).w).toBe(FEAST_ART.w); }
  });
});
