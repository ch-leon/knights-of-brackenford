// A tourney of your own: what it costs, who comes, the whole of it inside the house game, and a save halfway.
import { describe, expect, it } from 'vitest';
import {
  CHECKS, enterCompetition, eventsToHold, finish, finishedIn, gameFrom, hear, holdTourney, isOver, leaveThemToIt, newGame, nextWeek, offerIn, onThisWeek, saveOf, SCREENS, sendInvitations, whyNoTourney, whyNotHold, type Game,
} from '../../src/knights/game';
import {
  ARRANGED, canTwist, checkHosting, costOf, countUp, EVENT_IDS, EXTRA_TEXT, EXTRAS, FAME, fameAfter, forecast, GATES, HOSTING, nextDay, offerFor, prizesFor, PURSES, starsFor, VERDICTS,
  type Champion, type ExtraId, type GateId, type Plan, type PurseId,
} from '../../src/knights/hosting';
import { COMPETITION_NUMBERS, numbersOf, pointsFrom, textOf, TOURNEY_TUNING, TWISTS } from '../../src/knights/tourney';
import { howItWent } from '../../src/knights/ui/words';
import { showgroundArt } from '../../src/art/knights/village';
import { livery } from '../../src/art/knights/palette';
import { survey } from './hostingBots';

const PLAN: Plan = { event: 'quarterday', twist: 'none', purse: 'handshake', gate: 'fair', extra: 'pies' };
const rich = (seed = 7, crowns = 5000, renown = 100): Game => { const g = newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' }); return { ...g, house: { ...g.house, crowns, renown } }; };
const must = <T extends { ok: true; game: Game } | { ok: false; message: string }>(done: T): Game => { if (!done.ok) throw new Error(done.message); return done.game; };
function saved(game: Game): Game {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
}
const keys = <T extends string>(o: Readonly<Record<T, unknown>>): T[] => Object.keys(o) as T[];

describe('what you choose', () => {
  it('shares out the whole purse and no more', () => {
    for (const event of EVENT_IDS) for (const purse of keys<PurseId>(PURSES)) {
      const prizes = prizesFor(event, purse), { shape } = COMPETITION_NUMBERS[event], { crowns } = PURSES[purse];
      expect(prizes.every((p) => p.crowns > 0 && p.renown >= 0), event).toBe(true);
      // Two riders lose a semi-final. A bridge pays only its holder.
      const paid = shape === 'bridge' ? prizes[0]!.crowns : prizes.reduce((n, p, i) => n + p.crowns * (shape === 'knockout' && i === 2 ? 2 : 1), 0);
      expect(paid, event).toBeLessThanOrEqual(crowns); expect(paid, event).toBeGreaterThan(crowns - 4);
    }
  });
  it('never falls in the week of a main event', () => {
    for (let week = 1; week <= 12; week++) { const day = nextDay(week); if (day === null) expect(week).toBeGreaterThan(10); else { expect(day).toBeGreaterThan(week); expect(TOURNEY_TUNING.season.backbone[day]).toBeUndefined(); } }
  });
  it('draws better riders for more money', () => {
    const levels = keys<PurseId>(PURSES).map((purse) => numbersOf(offerFor({ ...PLAN, purse }, { seed: 1, name: 'B', season: 1 }, 5)).level);
    expect(levels).toEqual([...levels].sort((a, b) => a - b)); expect(new Set(levels).size).toBe(levels.length);
  });
  it('only takes a twist for a joust', () => {
    const at = (event: Plan['event']): unknown => offerFor({ ...PLAN, event, twist: 'hay' }, { seed: 1, name: 'B', season: 1 }, 5).twist;
    expect(at('cheese')).toBe('hay'); expect(at('pies')).toBeUndefined(); expect(canTwist('popinjay')).toBe(false);
    for (const id of ARRANGED) expect(TWISTS[id]).toBeDefined();
  });
  it('gives stars from one to five, and has words for all of it', () => {
    for (const purse of keys<PurseId>(PURSES)) for (const gate of keys<GateId>(GATES)) for (const extra of keys<ExtraId>(EXTRAS)) for (const mishap of [true, false]) {
      const n = starsFor({ ...PLAN, purse, gate, extra }, mishap); expect(VERDICTS[n - 1]).toBeTruthy();
    }
    expect(FAME).toHaveLength(HOSTING.stars.most + 1);
    for (const extra of keys<ExtraId>(EXTRAS)) if (EXTRAS[extra].mishap) expect(EXTRA_TEXT[extra].badly).toBeTruthy();
    expect(fameAfter(0, 1)).toBe(1); expect(fameAfter(5, 5)).toBe(5); expect(fameAfter(3, 1)).toBe(2);
    for (const { fame } of Object.values(PURSES)) expect(fame).toBeLessThan(HOSTING.stars.most);
  });
});

describe('the money', () => {
  const small = { renown: 40, fame: 0, quality: 45 }, famous = { renown: 600, fame: 5, quality: 70 };
  it('is no way to get rich: the biggest one costs even a famous house money, and pays in renown', () => {
    const silly = survey({ ...PLAN, purse: 'silly' }, famous, 60), modest = survey(PLAN, famous, 60);
    expect(silly.net).toBeLessThan(-200); expect(silly.renown).toBeGreaterThan(modest.renown * 2.5);
    expect(modest.net).toBeGreaterThan(0); expect(modest.net).toBeLessThan(420);
  });
  it('doesn’t ruin a small house that keeps it modest', () => { const o = survey(PLAN, small, 60); expect(o.net).toBeGreaterThan(-100); expect(o.renown).toBeGreaterThan(3); });
  it('forecasts what really comes, when nothing goes wrong', () => {
    const f = forecast(PLAN, 100, 1), them = { mine: false } as Champion;
    const days = Array.from({ length: 200 }, (_, seed) => countUp({ ...PLAN, offerId: 'x', season: 1, week: 5 }, { seed }, 100, 1, them, 0)), good = days.filter((d) => !d.mishap);
    const mean = (of: (d: (typeof days)[number]) => number): number => good.reduce((n, d) => n + of(d), 0) / good.length;
    expect(Math.abs(mean((d) => d.crowd) - f.crowd)).toBeLessThan(3); expect(Math.abs(mean((d) => d.gateMoney + d.stall) - f.takings)).toBeLessThan(5); expect(Math.abs(mean((d) => d.renown) - f.renown)).toBeLessThan(1);
    expect(1 - good.length / days.length).toBeGreaterThan(0.08); expect(1 - good.length / days.length).toBeLessThan(0.23);
  });
});

describe('holding one in the house game', () => {
  it('has to be asked for by a house with a name and the money, once a season, in time', () => {
    expect(whyNoTourney(rich(7, 5000, 5))).toMatch(/renown/);
    expect(whyNotHold(rich(7, 50), PLAN)).toMatch(/80 crowns short/);
    expect(whyNotHold(rich(), { ...PLAN, purse: 'silly' })).toMatch(/heard of/);
    const late = rich(); expect(whyNoTourney({ ...late, house: { ...late.house, week: 11 } })).toMatch(/late/i);
    expect(whyNoTourney(must(sendInvitations(rich(), PLAN)))).toMatch(/Once a season/);
    expect(eventsToHold().length).toBeGreaterThan(3);
  });

  for (const event of eventsToHold()) it(`${event}: is paid for, ridden, saved halfway and counted once`, () => {
    let g = must(sendInvitations(rich(), { ...PLAN, event, twist: 'nephew' }));
    expect(g.house.crowns).toBe(5000 - costOf(PLAN));
    const id = g.hosting.booked!.offerId;
    expect(holdTourney(g)).toBeNull();
    g = saved(nextWeek(g));
    const offer = onThisWeek(g)[0]!; expect(offer.id).toBe(id); expect(textOf(offer).title).toContain('Brackenford');
    // One of yours, for nothing.
    const purse = g.house.crowns;
    expect(enterCompetition(g, id, ['torra', 'aldous'])).toMatchObject({ ok: false });
    g = saved(must(enterCompetition(g, id, ['torra']))); expect(g.house.crowns).toBe(purse);
    expect(holdTourney(g)).toBeNull();
    while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
    expect(pointsFrom(g.competitions.running!)).toEqual({});
    const named = (h: Game): string[] => Object.keys(h.house.knights.find((k) => k.id === 'torra')!.deeds ?? {}).filter((d) => /^(won|lost):/.test(d));
    g = finish(g).game;
    expect(named(g)).toEqual([]);
    const before = g.house.crowns, renown = g.house.renown, done = holdTourney(g)!;
    expect(done.game.house.crowns).toBe(before + done.held.gateMoney + done.held.stall - done.held.damage);
    expect(done.game.house.renown).toBe(renown + done.held.renown);
    expect(done.held.won).toBe(before - purse);
    expect(done.game.hosting).toMatchObject({ booked: null, fame: 1 });
    expect(holdTourney(done.game)).toBeNull();
    const next = saved(nextWeek(done.game));
    expect(next.hosting.held).toHaveLength(1);
  });

  it('goes ahead without you if nobody rides, and pays the same when you skip the week', () => {
    const g = nextWeek(must(sendInvitations(rich(3), PLAN))), id = g.hosting.booked!.offerId, now = holdTourney(g)!;
    expect(now.held.champion.mine).toBe(false); expect(now.held.won).toBe(0);
    expect(enterCompetition(now.game, id, ['torra'])).toMatchObject({ ok: false });
    expect(howItWent(now.game, finishedIn(now.game, id)!)).toBe('Nobody of yours rode');
    const skipped = nextWeek(g);
    expect(skipped.hosting.held[0]).toEqual(now.held);
    expect(skipped.house.lastWeek!.lines.some((l) => l.text.includes('came through the gate'))).toBe(true);
  });

  it('is counted even if you walk out halfway', () => {
    let g = nextWeek(must(sendInvitations(rich(4), PLAN)));
    g = nextWeek(must(enterCompetition(g, g.hosting.booked!.offerId, ['torra'])));
    expect(g.hosting.booked).toBeNull(); expect(g.hosting.held).toHaveLength(1); expect(g.competitions.running).toBeNull();
  });

  it('can be held again next season, and leaves every other week of the calendar alone', () => {
    const start = rich(5); let g = must(sendInvitations(start, PLAN));
    expect(g.competitions.calendar.filter((o) => !o.hosted)).toEqual(start.competitions.calendar);
    for (let i = 0; i < 12; i++) g = nextWeek(g);
    expect(g.house.season).toBe(2); expect(whyNoTourney(g)).toBeNull(); expect(offerIn(g, 'nothing')).toBeUndefined();
    expect(must(sendInvitations(g, PLAN)).hosting.booked!.season).toBe(2);
  });

  it('is a button in the keep from the second season, and the village says so until it is opened', () => {
    const def = SCREENS.find((s) => s.id === 'hosting')!; let g = rich();
    for (let turn = 1; turn <= 13; turn++) { expect(def.when!(g), `turn ${turn}`).toBe(turn === 13); expect(def.notice!(g) !== null, `turn ${turn}`).toBe(turn === 13); if (turn < 13) g = nextWeek(g); }
    expect(def.notice!(hear(g, 'host')!.game)).toBeNull(); expect(def.when!(hear(g, 'host')!.game)).toBe(true);
  });

  it('refuses a broken save', () => {
    const { hosting } = nextWeek(nextWeek(must(sendInvitations(rich(), PLAN))));
    expect(checkHosting(hosting)).toBeNull();
    for (const bad of [{ ...hosting, fame: 9 }, { ...hosting, booked: {} }, { ...hosting, held: [{}] }, { ...hosting, held: [{ ...hosting.held[0], purse: 'gold' }] }]) expect(checkHosting(bad)).not.toBeNull();
  });
});

describe('the picture', () => {
  it('fills up with people, and every attraction can be seen', () => {
    const c = livery('lastlight-teal'), at = (heads: number, extra: string): string => showgroundArt(c, { heads, extra }).data.join();
    expect(new Set(keys<ExtraId>(EXTRAS).map((e) => at(100, e))).size).toBe(keys(EXTRAS).length);
    expect(new Set([0, 60, 200, 500].map((n) => at(n, 'none'))).size).toBe(4);
  });
});
