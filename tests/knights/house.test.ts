// The house rules (src/knights/house): knights, money, the week in order, the season, hurts, and results applied once.
import { describe, expect, it, vi } from 'vitest';
import { KNIGHT_IDS, KNIGHTS, STAT_IDS } from '../../src/art/knights/roster';
import {
  applyResult, askingWage, atHome, change, endWeek, giveStat, giveXp, HOUSE, hire, hurt, knightIn, letGo, namedKnight, newHouse, overallOf, questsStep, SEASON, send,
  sendOnQuest, spend, SPOILS, takeSpoils, TRAINING, turnOf, WAGES, wageBill, WEEK_ORDER, weekSteps, whereabouts, type CompetitionResult, type HouseState, type Line, type Outcome, type WeekStep,
} from '../../src/knights/house';
import { makeHousehold, makeRecruit } from '../../src/knights/people';
import { QUEST_IDS, questDef, QUESTS, rewardFor, startQuests, type QuestId } from '../../src/knights/quests';
import { makeRng } from '../../src/utils/rng';
import { middle, playHouse, STYLES } from './houseBots';

/** Everything inside is frozen, so a rule that edits what it was given throws. */
function deepFreeze<T>(x: T): T {
  if (x && typeof x === 'object' && !Object.isFrozen(x)) { Object.freeze(x); Object.values(x).forEach(deepFreeze); }
  return x;
}
/** The usual four with their traits taken away, so these are the rules for anybody. What traits change is in habits.test.ts. */
const start = (seed = 7): HouseState => { const h = newHouse({ seed, name: 'Brackenford', colours: 'lastlight-teal' }); return deepFreeze({ ...h, knights: h.knights.map((k) => ({ ...k, traits: [] })) }); };
const week = (h: HouseState): HouseState => deepFreeze(endWeek({ house: h })).house;
const weeks = (h: HouseState, n: number): HouseState => (n ? weeks(week(h), n - 1) : h);
const ok = (o: Outcome): HouseState => { if (!o.ok) throw new Error(o.message); return deepFreeze(o.house); };
const why = (o: { ok: true } | { ok: false; message: string }): string => { if (o.ok) throw new Error('That was allowed'); return o.message; };
const points = (h: HouseState, id: string): number => STAT_IDS.reduce((n, s) => n + knightIn(h, id)!.stats[s], 0);
const lines = (h: HouseState, what: Line['what']): Line[] => h.lastWeek!.lines.filter((l) => l.what === what);
const joust = { kind: 'competition', id: 'pigs', title: 'The Pig Fair Tilt' } as const;
const result = (over: Partial<CompetitionResult> = {}): CompetitionResult => deepFreeze({
  id: 's1-w1-pigs', week: 1, crowns: 105, renown: 3, xp: { torra: 45 }, hurts: [{ knightId: 'torra', weeks: 2 }], record: { torra: { ridden: 2, won: 2, unhorsings: 1 } }, ...over,
});

describe('a new house', () => {
  it('has four knights, some crowns, and nobody hurt or away', () => {
    const h = start();
    expect(h).toMatchObject({ name: 'Brackenford', colours: 'lastlight-teal', crowns: HOUSE.crowns, renown: 0, season: 1, week: 1, owed: 0, lastWeek: null });
    expect(h.knights.map((k) => k.id)).toEqual(['torra', 'cael', 'pip', 'aldous']);
    expect(atHome(h)).toHaveLength(4);
  });

  it('can pay its first four knights until the first tourney without earning a thing', () => {
    const h = weeks(start(), 3);
    expect([h.week, h.owed]).toEqual([4, 0]);
    expect(h.crowns).toBeGreaterThan(WAGES.leave);
  });

  it('is plain data: it survives being saved as text, half way through a season', () => {
    const h = hurt(ok(send(ok(hire(weeks(start(), 2), makeRecruit(5, { tier: 'prospect' }))), ['pip'], joust)), 'torra', 2, 'a goose');
    const back = JSON.parse(JSON.stringify(h)) as HouseState;
    expect(back).toEqual(h);
    expect(weeks(back, 15)).toEqual(weeks(h, 15));
  });
});

describe('the knights', () => {
  it('holds all eight named knights, each with room to grow and a fair wage', () => {
    for (const id of KNIGHT_IDS) {
      const k = namedKnight(id, 1);
      expect(k).toMatchObject({ id, name: KNIGHTS[id].name, stats: KNIGHTS[id].stats, look: KNIGHTS[id].look, mount: KNIGHTS[id].mount, wage: askingWage(k) });
      for (const s of STAT_IDS) { expect(k.ceilings[s]).toBeGreaterThan(k.stats[s]); expect(k.ceilings[s]).toBeLessThanOrEqual(99); }
    }
  });

  it('hires a knight for their fee, as they stood on the board', () => {
    const r = makeRecruit(11, { tier: 'prospect' }), h = ok(hire(start(), r));
    expect(h.crowns).toBe(HOUSE.crowns - r.fee);
    expect(knightIn(h, r.id)).toMatchObject({ name: r.name, title: r.title, order: r.order, stats: r.stats, ceilings: r.ceilings, traits: r.traits, wage: r.wage, look: r.look, age: r.age, joined: 1 });
    expect(wageBill(h)).toBe(wageBill(start()) + r.wage);
  });

  it('stops at twelve, and says no plainly to a double, an empty purse and a house in debt', () => {
    const rich = { ...start(), crowns: 99999 }, crowd = makeHousehold(makeRng(3), 9);
    const full = crowd.slice(0, 8).reduce((h, r) => ok(hire(h, r)), rich);
    expect(full.knights).toHaveLength(12);
    expect(why(hire(full, crowd[8]!))).toContain('12 beds');
    expect(why(hire(ok(hire(rich, crowd[0]!)), crowd[0]!))).toContain('already lives here');
    expect(why(hire({ ...rich, crowns: 1 }, crowd[0]!))).toContain('you have 1');
    expect(why(hire({ ...rich, owed: 10 }, crowd[0]!))).toContain('owes wages');
  });

  it('lets a knight go, but not one who is hurt or busy, and never the last', () => {
    const h = ok(letGo(start(), 'cael'));
    expect(h.knights.map((k) => k.id)).toEqual(['torra', 'pip', 'aldous']);
    expect(why(letGo(hurt(start(), 'cael', 1, 'a goose'), 'cael'))).toContain('infirmary');
    expect(why(letGo(ok(send(start(), ['cael'], joust)), 'cael'))).toContain('Pig Fair');
    expect(why(letGo(ok(letGo(ok(letGo(h, 'pip')), 'torra')), 'aldous'))).toContain('last knight');
  });
});

describe('the week', () => {
  type Game = { house: HouseState; seen: string[] };
  const spy = (id: string, when: WeekStep<Game>['when']): WeekStep<Game> => ({ id, when, run: (g) => ({ ...g, seen: [...g.seen, id] }) });

  it('runs in one order, however the steps were handed over', () => {
    const extra = [spy('homecoming', 'quests'), spy('prizes', 'competitions'), spy('shops', 'village'), spy('second prizes', 'competitions')];
    expect(WEEK_ORDER).toEqual(['village', 'training', 'healing', 'wages', 'competitions', 'quests', 'season']);
    expect(weekSteps(extra).map((s) => s.id)).toEqual(['rent', 'shops', 'training', 'healing', 'wages', 'prizes', 'second prizes', 'homecoming', 'bonds', 'wage-review', 'patrons', 'beds']);
    expect(endWeek<Game>({ house: start(), seen: [] }, extra).seen).toEqual(['shops', 'prizes', 'second prizes', 'homecoming']);
    expect(() => weekSteps([spy('wages', 'wages')])).toThrow('Two week steps are called wages');
  });

  it('tells a step when it is, and gives it dice of its own', () => {
    const at: unknown[] = [], look = (id: string): WeekStep<{ house: HouseState }> => ({ id, when: 'quests', run: (g, m) => { at.push([m.turn, m.season, m.week, m.lastOfSeason, m.dice.next()]); return g; } });
    let g = { house: weeks(start(), 11) };
    g = endWeek(endWeek(g, [look('a')]), [look('b'), look('a')]);
    expect(at.map((m) => (m as unknown[]).slice(0, 4))).toEqual([[12, 1, 12, true], [13, 2, 1, false], [13, 2, 1, false]]);
    const alone: unknown[] = at.splice(0); endWeek({ house: weeks(start(), 12) }, [look('a')]);
    expect(at[0]).toEqual(alone[2]);
  });

  it('sums up every crown and every point of renown, with a reason for each', () => {
    let h = ok(spend(start(), 15, 'A new hat'));
    h = week(applyResult(change(h, { crowns: 30, renown: 1 }, 'Market day'), result()));
    const s = h.lastWeek!, sum = (what: 'crowns' | 'renown'): number => s.lines.reduce((n, l) => n + (l[what] ?? 0), 0);
    expect(s).toMatchObject({ season: 1, week: 1, crowns: { from: 400, to: h.crowns }, renown: { from: 0, to: 4 } });
    expect(s.crowns.to - s.crowns.from).toBe(sum('crowns'));
    expect(sum('crowns')).toBe(-15 + 30 + 105 - 86);
    expect(sum('renown')).toBe(4);
    expect(s.lines.every((l) => l.text.length > 0)).toBe(true);
    expect(h.diary).toEqual({ crowns: h.crowns, renown: 4, lines: [] });
  });

  it('goes the same way twice for the same seed, another way for another, and never touches Math.random', () => {
    const random = vi.spyOn(Math, 'random');
    expect(weeks(start(3), 30)).toEqual(weeks(start(3), 30));
    expect(weeks(start(3), 30).knights.map((k) => k.stats)).not.toEqual(weeks(start(4), 30).knights.map((k) => k.stats));
    expect(random).not.toHaveBeenCalled();
    random.mockRestore();
  });
});

describe('training', () => {
  it('gives everyone at home their points, and says which stat went up', () => {
    const h = week(start()), each = TRAINING.week / TRAINING.perPoint;
    for (const k of start().knights) expect(points(h, k.id) - points(start(), k.id)).toBe(each);
    expect(lines(h, 'stat').reduce((n, l) => n + l.points!, 0)).toBe(4 * each);
  });

  it('leaves out anyone riding, away or hurt', () => {
    let h = ok(send(start(), ['torra'], joust));
    h = ok(send(h, ['cael'], { kind: 'quest', id: 'q', title: 'A walk' }, 3));
    const after = week(hurt(h, 'pip', 1, 'a goose'));
    for (const id of ['torra', 'cael']) expect(points(after, id)).toBe(points(h, id));
    // Pip was fit when the week began, but was hurt before it ended.
    expect(points(after, 'pip')).toBe(points(h, 'pip'));
    expect(points(after, 'aldous')).toBeGreaterThan(points(h, 'aldous'));
  });

  it('never takes a stat past its ceiling, and stops when there is nothing left to learn', () => {
    const h = giveXp(start(), 'aldous', 100000, 'a very long book', 'book'), k = knightIn(h, 'aldous')!;
    expect(k.stats).toEqual(k.ceilings);
    expect(k.xp).toBe(0);
    expect(knightIn(giveStat(start(), 'pip', 'piety', 999, 'chapel'), 'pip')!.stats.piety).toBe(knightIn(start(), 'pip')!.ceilings.piety);
  });

  it('keeps the change from experience that does not make a whole point', () => {
    const h = giveXp(giveXp(start(), 'pip', TRAINING.perPoint - 1, 'a', 'a'), 'pip', 1, 'b', 'b');
    expect(points(h, 'pip')).toBe(points(start(), 'pip') + 1);
  });

  it('leans towards what the class needs', () => {
    const got = (id: string, stat: 'archery' | 'melee'): number => Array.from({ length: 200 }, (_, i) => knightIn(giveXp(start(i), id, 10, '', ''), id)!.stats[stat] - knightIn(start(), id)!.stats[stat]).reduce((a, b) => a + b, 0);
    expect(got('cael', 'archery')).toBeGreaterThan(got('cael', 'melee') * 3);
    expect(got('torra', 'melee')).toBeGreaterThan(got('torra', 'archery') * 3);
  });
});

describe('being hurt or away', () => {
  it('means missing that many whole weeks, then being fit', () => {
    let h: HouseState = hurt(start(), 'torra', 2, 'a fall');
    for (const left of [2, 1]) { h = week(h); expect(whereabouts(h, 'torra')).toEqual({ at: 'hurt', weeks: left }); expect(lines(h, 'fit')).toHaveLength(0); }
    h = week(h);
    expect(whereabouts(h, 'torra')).toEqual({ at: 'home' });
    expect([h.hurt, lines(h, 'fit')[0]!.knightId]).toEqual([{}, 'torra']);
  });

  it('never lets a second knock shorten the first, and never loses a knight', () => {
    const h = hurt(hurt(start(), 'torra', 4, 'a fall'), 'torra', 1, 'the stairs');
    expect(whereabouts(week(h), 'torra')).toEqual({ at: 'hurt', weeks: 4 });
    expect(weeks(h, 40).knights).toHaveLength(4);
  });

  it('gives a knight one thing to do in a week, and no more', () => {
    const h = ok(send(start(), ['torra', 'pip'], joust));
    expect(why(send(h, ['pip'], { kind: 'quest', id: 'q', title: 'A walk' }))).toBe('Pip is already busy: The Pig Fair Tilt.');
    expect(why(send(hurt(start(), 'pip', 2, 'a goose'), ['pip'], joust))).toContain('infirmary');
    expect(why(send(start(), ['pip', 'pip'], joust))).toContain('once');
    expect(why(send(start(), ['nobody'], joust))).toContain('your own house');
    expect(why(send(start(), [], joust))).toBe('Pick who goes.');
    expect(atHome(h).map((k) => k.id)).toEqual(['cael', 'aldous']);
    expect(atHome(week(h))).toHaveLength(4);
  });

  it('brings a knight back on the right week, across the end of a season', () => {
    let h = ok(send(weeks(start(), 10), ['cael'], { kind: 'quest', id: 'q', title: 'A walk' }, 4));
    for (const left of [4, 3, 2, 1]) { expect(whereabouts(h, 'cael')).toMatchObject({ at: 'busy', weeks: left }); h = week(h); }
    expect([h.season, h.week, whereabouts(h, 'cael').at]).toEqual([2, 3, 'home']);
  });
});

describe('wages', () => {
  it('go out every week, for the hurt and the busy too', () => {
    const h = hurt(ok(send(start(), ['cael'], joust)), 'torra', 2, 'a fall');
    expect(week(h).crowns).toBe(400 - 86);
    expect(wageBill(h)).toBe(86);
  });

  const broke = (crowns: number, renown = 10): HouseState => deepFreeze({ ...start(), crowns, renown });
  it('that can\'t be paid are owed: no training, a little less renown, and nobody leaves', () => {
    const h = week(broke(100)), next = week(h);
    expect([h.crowns, h.owed, h.renown]).toEqual([WAGES.leave, 86 - 40, 10 - WAGES.renownLost]);
    expect(lines(h, 'stat').length).toBeGreaterThan(0);
    expect(lines(next, 'stat')).toHaveLength(0);
    expect(next.knights).toHaveLength(4);
    expect(atHome(next)).toHaveLength(4);
  });

  it('never owe more than two weeks or take the last few crowns, however long it goes on', () => {
    const h = weeks(broke(0, 3), 50);
    expect([h.crowns, h.owed, h.renown, h.knights.length]).toEqual([0, wageBill(h) * WAGES.mostOwedWeeks, 0, 4]);
    expect(ok(send(h, ['torra'], joust)).busy).toHaveProperty('torra');
  });

  it('are caught up as soon as there are crowns, and training starts again', () => {
    const h = week(change(weeks(broke(0), 5), { crowns: 500 }, 'A win'));
    expect([h.owed, h.crowns]).toEqual([0, 500 - 172 - 86]);
    expect(lines(week(h), 'stat').length).toBeGreaterThan(0);
  });

  it('are looked at once a season, and only go up', () => {
    const better = giveXp({ ...start(), crowns: 5000 }, 'pip', 900, 'a very long book', 'book');
    const h = weeks(better, 11), after = week(h), was = knightIn(h, 'pip')!, now = knightIn(after, 'pip')!;
    expect(was.wage).toBe(7);
    expect(now.wage).toBeGreaterThan(was.wage);
    expect(now.wage).toBeLessThan(askingWage(now));
    expect(lines(after, 'raise').some((l) => l.knightId === 'pip')).toBe(true);
    for (const k of after.knights) expect(k.wage).toBeGreaterThanOrEqual(knightIn(h, k.id)!.wage);
  });
});

describe('a competition result', () => {
  it('pays the house, teaches the knight, writes the record and puts them to bed', () => {
    const h = applyResult(start(), result(), 'The Pig Fair Tilt');
    expect([h.crowns, h.renown]).toEqual([505, 3]);
    expect(points(h, 'torra')).toBe(points(start(), 'torra') + 4);
    expect(knightIn(h, 'torra')).toMatchObject({ xp: 5, record: { ridden: 2, won: 2, unhorsings: 1 } });
    expect(whereabouts(week(h), 'torra')).toEqual({ at: 'hurt', weeks: 2 });
    expect(h.tally).toMatchObject({ earned: 105, renown: 3, ridden: 2, won: 2, unhorsings: 1 });
  });

  it('counts once, that week or a season later', () => {
    const once = applyResult(start(), result());
    expect(applyResult(once, result())).toBe(once);
    const later = weeks(once, 20);
    expect(applyResult(later, result({ crowns: 9999 }))).toBe(later);
    expect(applyResult(once, result({ id: 'another' })).crowns).toBe(610);
  });

  it('skips a knight who is no longer here', () => {
    const h = applyResult(ok(letGo(start(), 'torra')), result());
    expect([h.crowns, h.knights.length, h.hurt]).toEqual([505, 3, {}]);
  });

  it('takes several in one week', () => {
    const h = applyResult(applyResult(start(), result()), result({ id: 's1-w1-goose', crowns: 70, xp: { pip: 20 }, hurts: [], record: { pip: { ridden: 1, won: 1, unhorsings: 0 } } }));
    expect([h.crowns, h.tally.ridden, h.applied.length]).toEqual([575, 3, 2]);
  });
});

describe('the season', () => {
  it('is twelve weeks, then the next begins and the old one is written down', () => {
    const h = weeks(applyResult(start(), result()), SEASON.weeks - 1), next = week(h);
    expect([h.season, h.week]).toEqual([1, 12]);
    expect([next.season, next.week, turnOf(next)]).toEqual([2, 1, 13]);
    expect(next.seasons).toEqual([expect.objectContaining({ season: 1, earned: 105, ridden: 2, won: 2, unhorsings: 1 })]);
    expect(next.tally).toEqual({ season: 2, earned: 0, spent: 0, renown: 0, ridden: 0, won: 0, unhorsings: 0 });
    expect(next.lastWeek).toMatchObject({ season: 1, week: 12 });
  });
});

describe('quests in the house', () => {
  /** Send somebody on the first quest that wants one knight, and play until they are back. */
  function outing(seed: number) {
    let game = deepFreeze({ house: start(seed), quests: startQuests(seed) });
    const offer = game.quests.offers.find((o) => questDef(o.questId).party[0] === 1)!, def = questDef(offer.questId);
    const gone = sendOnQuest(game, offer.id, ['torra']);
    if (!gone.ok) throw new Error(gone.message);
    game = deepFreeze(gone.game);
    expect(whereabouts(game.house, 'torra')).toMatchObject({ at: 'busy', weeks: def.weeks });
    for (let i = 0; i < def.weeks; i++) { expect(whereabouts(game.house, 'torra').at).toBe('busy'); game = deepFreeze(endWeek(game, [questsStep()])); }
    return { game, def, news: game.quests.news.find((n) => n.kind === 'returned')! };
  }

  it('pay the house on a success, and send them to the same infirmary on a failure', () => {
    const seen = { won: 0, lost: 0 };
    for (let seed = 1; seed <= 40; seed++) {
      const { game: { house, quests }, def, news } = outing(seed);
      if (news.kind !== 'returned') throw new Error('Nobody came home');
      const coins = house.lastWeek!.lines.filter((l) => l.what === 'news').reduce((n, l) => n + (l.crowns ?? 0), 0);
      if (news.success) { seen.won++; expect([coins, whereabouts(house, 'torra').at]).toEqual([def.pay.coins, 'home']); }
      else {
        seen.lost++;
        expect([coins, whereabouts(house, 'torra')]).toEqual([0, { at: 'hurt', weeks: def.hurt }]);
        // The quests keep a list of their own. The two must never disagree.
        expect(quests.hurt['torra']).toBe(house.hurt['torra']);
      }
    }
    expect(Math.min(seen.won, seen.lost)).toBeGreaterThan(3);
  });

  it('turn away a knight the house knows is riding', () => {
    const quests = startQuests(1), offer = quests.offers.find((o) => questDef(o.questId).party[0] === 1)!;
    expect(why(sendOnQuest({ house: ok(send(start(), ['torra'], joust)), quests }, offer.id, ['torra']))).toContain('Pig Fair');
  });
});

describe('what quests bring home', () => {
  const take = (h: HouseState, id: QuestId, leader = 'torra'): HouseState => deepFreeze(takeSpoils(h, id, rewardFor(id), leader));
  const full = (): HouseState => makeHousehold(makeRng(3), 8).reduce((h, r) => ok(hire(h, r)), { ...start(), crowns: 99999 });

  it('leaves no quest promising something the house does nothing with', () => {
    for (const id of QUEST_IDS) for (const r of rewardFor(id)) {
      if (r.kind === 'coins' || r.kind === 'renown') continue;
      const before = start(), after = deepFreeze(takeSpoils(before, id, [r], 'torra')), stats = (h: HouseState): number => h.knights.reduce((n, k) => n + points(h, k.id), 0);
      const did = { land: after.land - before.land, knight: after.knights.length - 4, patron: Object.keys(after.patrons).length, gear: (stats(after) - stats(before)) / SPOILS.gear };
      expect(did[r.kind], `${id} ${r.kind}`).toBe(r.amount);
      expect(after.diary.lines.length, id).toBeGreaterThan(0);
    }
  });

  it('pays the whole reward through the week, once', () => {
    let paid = 0;
    for (let seed = 1; seed <= 60; seed++) {
      let game = deepFreeze({ house: start(seed), quests: { ...startQuests(seed), offers: [{ id: 'q', questId: 'matchmaker' as const, since: 1, lastWeek: 4 }] } });
      const gone = sendOnQuest(game, 'q', ['aldous']);
      if (!gone.ok) throw new Error(gone.message);
      game = gone.game;
      for (let i = 0; i < questDef('matchmaker').weeks; i++) { expect(game.house.knights).toHaveLength(4); game = deepFreeze(endWeek(game, [questsStep()])); }
      const won = game.quests.news.some((n) => n.kind === 'returned' && n.success);
      expect(game.house.knights).toHaveLength(won ? 5 : 4);
      expect(lines(game.house, 'joined')).toHaveLength(won ? 1 : 0);
      if (won) { paid++; expect(endWeek(game, [questsStep()]).house.knights).toHaveLength(5); }
    }
    expect(paid).toBeGreaterThan(10);
  });

  it('brings the knight the story described, free of charge, even to a house in debt', () => {
    for (let seed = 1; seed <= 30; seed++) for (const id of ['matchmaker', 'duchess'] as const) {
      const h = take({ ...start(seed), owed: 50 }, id), k = h.knights[4]!, joins = QUESTS[id].joins!, titles: readonly string[] = joins.titles;
      expect(titles.some((t) => k.title.startsWith(`${t} `)), k.title).toBe(true);
      expect(k.background).toBe(joins.background);
      expect(k.age).toBeLessThanOrEqual(SPOILS.knight.oldest);
      expect([h.crowns, wageBill(h)]).toEqual([start().crowns, wageBill(start()) + k.wage]);
      expect(take({ ...start(seed), owed: 50 }, id)).toEqual(h);
    }
  });

  it('never tells one knight\'s past twice, or gives two the same name', () => {
    let h = start();
    for (let i = 0; i < 6; i++) h = take(week(h), 'duchess');
    const came = h.knights.slice(4);
    expect(new Set(came.map((k) => k.background)).size).toBe(6);
    expect(new Set(h.knights.map((k) => k.name)).size).toBe(10);
  });

  it('keeps a promised knight at the door of a full house until there is a bed', () => {
    let h = take(full(), 'matchmaker');
    expect([h.knights.length, h.waiting.length]).toEqual([12, 1]);
    const bill = wageBill(h), them = h.waiting[0]!;
    h = week(h);
    expect([h.knights.length, wageBill(h)]).toEqual([12, bill]);
    h = week(ok(letGo(h, 'cael')));
    expect([h.knights.length, h.waiting.length, knightIn(h, them.id)?.title]).toEqual([12, 0, them.title]);
  });

  it('collects rent on land every week', () => {
    const h = take(take(start(), 'geese'), 'duke');
    expect(h.land).toBe(3);
    expect(week(h).crowns).toBe(week(start()).crowns + 3 * SPOILS.rent);
  });

  it('gets a gift from every patron as a season ends, and more from one won twice', () => {
    const base = { ...start(), crowns: 5000 }, h = take(take(take(base, 'champion'), 'ghost'), 'champion');
    expect(h.patrons).toEqual({ 'the uncle': 2 * SPOILS.gift, 'the Grey Lady': SPOILS.gift });
    expect(weeks(h, 11).crowns).toBe(weeks(base, 11).crowns);
    expect(weeks(h, 12).crowns).toBe(weeks(base, 12).crowns + 3 * SPOILS.gift);
  });

  it('gives a find to whoever led, past their ceiling but never past 99', () => {
    const was = knightIn(start(), 'torra')!, k = knightIn(take(start(), 'toe'), 'torra')!;
    expect([k.stats.piety, k.ceilings.piety]).toEqual([was.stats.piety + SPOILS.gear, was.ceilings.piety + SPOILS.gear]);
    expect(k.finds).toEqual([QUESTS.toe.gear]);
    let h = start();
    for (let i = 0; i < 40; i++) h = take(h, 'toe');
    expect(knightIn(h, 'torra')!.stats.piety).toBe(99);
  });

  it('survives being saved as text', () => {
    const h = take(take(take(take(full(), 'matchmaker'), 'geese'), 'ghost'), 'toe');
    expect(JSON.parse(JSON.stringify(h))).toEqual(h);
  });
});

describe('the money, over whole careers', () => {
  const SEASONS = 6, SEEDS = 24;
  const careers = (style: keyof typeof STYLES, seasons = SEASONS): ReturnType<typeof playHouse>[] => Array.from({ length: SEEDS }, (_, i) => playHouse(i * 7919 + 1, seasons, STYLES[style]));

  it('keeps a sensibly run house out of debt and short of a fortune, with a full house in the end', () => {
    const all = careers('sensible'), owing = all.reduce((n, c) => n + c.owing, 0) / (SEEDS * SEASONS * 12);
    expect(owing).toBeLessThan(0.08);
    for (let y = 0; y < SEASONS; y++) {
      const inHand = all.map((c) => c.seasons[y]!.crowns / c.seasons[y]!.bill);
      expect(middle(inHand), `season ${y + 1}`).toBeGreaterThan(2);
      // A full town pays about a quarter of a full house's wages, and once it is built there is nothing else to spend it on yet.
      // Over a hundred houses it is 24 after six seasons. These 24 houses come out a couple of weeks richer.
      expect(middle(inHand), `season ${y + 1}`).toBeLessThan(28);
    }
    expect(middle(all.map((c) => c.seasons[2]!.knights))).toBeGreaterThanOrEqual(11);
    expect(middle(all.map((c) => overallOf(c.house.knights[0]!)))).toBeGreaterThan(55);
  }, 60_000);

  it('lets a house answer quests as well without going broke or running away with it', () => {
    const busy = careers('questing', 3), owing = busy.reduce((n, c) => n + c.owing, 0) / (SEEDS * 3 * 12);
    expect(owing).toBeLessThan(0.08);
    expect(busy.reduce((n, c) => n + c.house.land, 0)).toBeGreaterThan(0);
    expect(busy.reduce((n, c) => n + c.house.knights.reduce((m, k) => m + (k.finds?.length ?? 0), 0), 0)).toBeGreaterThan(SEEDS);
    expect(middle(busy.map((c) => c.seasons[2]!.crowns / c.seasons[2]!.bill))).toBeLessThan(18);
  }, 60_000);

  it('makes hiring everyone you see cost you, without ending the game', () => {
    const wild = careers('spendthrift', 3), calm = careers('sensible', 3), owing = (all: typeof wild): number => all.reduce((n, c) => n + c.owing, 0);
    expect(owing(wild)).toBeGreaterThan(owing(calm) * 4);
    expect(wild.every((c) => c.house.knights.length >= 4 && c.house.owed <= wageBill(c.house) * WAGES.mostOwedWeeks)).toBe(true);
  }, 60_000);

  it('lets a house that has done nothing for two seasons ride its way back out of debt', () => {
    let back = 0;
    for (let i = 0; i < SEEDS; i++) {
      const idle = playHouse(i * 7919 + 1, 2, STYLES.idle).house;
      expect(idle.owed).toBeGreaterThan(0);
      if (playHouse(i * 7919 + 1, 2, STYLES.small, idle).house.owed === 0) back++;
    }
    expect(back).toBe(SEEDS);
  }, 60_000);
});
