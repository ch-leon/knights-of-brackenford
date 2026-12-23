// Friends, rivals and Not Speaking (src/knights/bonds): what starts them, what ends them, and what they do to a quest's odds.
import { describe, expect, it } from 'vitest';
import {
  afterCompetition, afterQuest, afterWeek, bondPoints, BONDS, bondText, FEELINGS, feelingBetween, forget, tiesAmong, type Bonded, type Cause, type Changed, type Feeling,
} from '../../src/knights/bonds';
import { applyResult, endWeek, knightIn, letGo, newHouse, questsStep, send, sendOnQuest, turnOf, type HouseKnight, type HouseState } from '../../src/knights/house';
import { chanceFor, previewQuest, QUEST_IDS, QUEST_KINDS, QUEST_TUNING, questDef, sendQuest, startQuests, type QuestId, type QuestState } from '../../src/knights/quests';
import { CHECKS } from '../../src/knights/game';
import { HOUSE as LAB_HOUSE, turnBonds } from '../../src/labs/knights/quests/state';
import { makeRng } from '../../src/utils/rng';
import { playHouse, STYLES } from './houseBots';

const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i * 7919 + 1);
const folk = (...names: string[]): Bonded[] => names.map((name) => ({ id: name.toLowerCase(), name }));
function tied<K extends Bonded>(knights: readonly K[], a: string, b: string, feeling: Feeling, over: Cause = 'pie', until?: number): K[] {
  const bond = { feeling, over, since: 1, ...(until ? { until } : {}) };
  return knights.map((k) => (k.id === a ? { ...k, bond: { ...bond, with: b } } : k.id === b ? { ...k, bond: { ...bond, with: a } } : k));
}
const between = (knights: readonly Bonded[], a: string, b: string): Feeling | null => feelingBetween(knights.find((k) => k.id === a)!, knights.find((k) => k.id === b)!);
/** How often this comes out as each feeling between the first two. */
function outcomes(run: (seed: number) => Changed<Bonded>, n = 2000): Record<Feeling | 'none', number> {
  const out = { friends: 0, rivals: 0, notSpeaking: 0, none: 0 };
  for (const s of seeds(n)) out[between(run(s).knights, 'torra', 'bram') ?? 'none'] += 1 / n;
  return out;
}
const two = folk('Torra', 'Bram'), both = ['torra', 'bram'];
/** Everyone has one tie at most, and it is always returned. */
function sound(knights: readonly Bonded[]): void {
  for (const k of knights) if (k.bond) {
    const other = knights.find((o) => o.id === k.bond!.with);
    expect(other?.bond).toEqual({ ...k.bond, with: k.id });
  }
}

describe('what starts and ends a tie', () => {
  it('makes friends of two who did a quest together, and may make a quarrel of one that failed', () => {
    expect(outcomes((s) => afterQuest(two, both, true, 5, makeRng(s))).friends).toBeCloseTo(BONDS.chance.questWon, 1);
    const failed = outcomes((s) => afterQuest(two, both, false, 5, makeRng(s)));
    expect(failed.notSpeaking).toBeCloseTo(BONDS.chance.questLost, 1); expect(failed.friends + failed.rivals).toBe(0);
    for (const success of [true, false]) expect(afterQuest(two, ['torra'], success, 5, makeRng(1))).toEqual({ knights: two, lines: [] });
  });

  it('never lets a failed quest part friends, but starts a quarrel\'s weeks again', () => {
    const friends = tied(two, 'torra', 'bram', 'friends', 'questWon'), sore = tied(two, 'torra', 'bram', 'notSpeaking', 'pie', 6);
    for (const s of seeds(50)) {
      expect(afterQuest(friends, both, false, 5, makeRng(s))).toEqual({ knights: friends, lines: [] });
      expect(afterQuest(sore, both, false, 5, makeRng(s)).knights[0]!.bond).toMatchObject({ feeling: 'notSpeaking', over: 'pie', until: 5 + BONDS.weeks.notSpeaking });
    }
  });

  it('always makes it up between two who win a quest together, and says so', () => {
    const sore = tied(two, 'torra', 'bram', 'notSpeaking', 'pie', 9);
    for (const s of seeds(50)) {
      const after = afterQuest(sore, both, true, 5, makeRng(s));
      expect(after.knights[0]!.bond).toEqual({ with: 'bram', feeling: 'friends', over: 'madeUp', since: 5 });
      expect(after.lines).toHaveLength(1); sound(after.knights);
    }
  });

  it('makes rivals when one of yours does better than another, and friends when both lose everything', () => {
    const did = (torra: number, bram: number) => (s: number): Changed<Bonded> => afterCompetition(two, { torra: { ridden: 2, won: torra }, bram: { ridden: 2, won: bram } }, 5, makeRng(s));
    const apart = outcomes(did(0, 1)), low = outcomes(did(0, 0)), level = outcomes(did(1, 1));
    expect(apart.rivals).toBeCloseTo(BONDS.chance.beaten, 1); expect(apart.friends).toBe(0);
    expect(low.friends).toBeCloseTo(BONDS.chance.bothLost, 1); expect(low.rivals).toBe(0);
    expect(level.none).toBeCloseTo(1);
    // The line has them the right way round: Bram did better.
    const line = seeds(50).map((s) => did(0, 1)(s)).find((c) => c.lines.length)!.lines[0]!;
    expect(line.knightId).toBe('bram');
    const alone = afterCompetition(two, { torra: { ridden: 2, won: 1 } }, 5, makeRng(1));
    expect(alone).toEqual({ knights: two, lines: [] });
  });

  it('loses a pie now and then, only among those at home, and even between friends', () => {
    expect(outcomes((s) => afterWeek(two, both, 5, makeRng(s)), 4000).notSpeaking).toBeCloseTo(BONDS.chance.pie, 1);
    const friends = tied(two, 'torra', 'bram', 'friends', 'questWon');
    expect(outcomes((s) => afterWeek(friends, both, 5, makeRng(s))).notSpeaking).toBeGreaterThan(0.05);
    for (const s of seeds(100)) expect(afterWeek(two, ['torra'], 5, makeRng(s)).lines).toEqual([]);
    const takers = new Set(seeds(400).flatMap((s) => afterWeek(two, both, 5, makeRng(s)).lines.map((l) => l.knightId)));
    expect([...takers].sort()).toEqual(['bram', 'torra']);
  });

  it('wears off after the weeks it says, and friends don\'t', () => {
    for (const feeling of ['rivals', 'notSpeaking'] as const) {
      const pair = tied(two, 'torra', 'bram', feeling, 'pie', 9);
      expect(between(afterWeek(pair, [], 7, makeRng(1)).knights, 'torra', 'bram')).toBe(feeling);
      const after = afterWeek(pair, both, 8, makeRng(1));
      expect(after.knights).toEqual(two); expect(after.lines).toHaveLength(1);
    }
    const friends = tied(two, 'torra', 'bram', 'friends', 'questWon');
    expect(afterWeek(friends, [], 999, makeRng(1)).knights).toEqual(friends);
  });

  it('gives a knight one tie at most, always returned, whatever happens to them', () => {
    const crowd = folk('Torra', 'Cael', 'Pip', 'Iri', 'Hesper', 'Bram', 'Osric', 'Aldous'), seen = new Set<string>();
    for (const s of seeds(20)) {
      const dice = makeRng(s);
      let now: readonly Bonded[] = crowd;
      for (let turn = 1; turn < 60; turn++) {
        const some = crowd.filter(() => dice.next() < 0.4).map((k) => k.id), had = tiesAmong(now).length;
        const next = turn % 3 === 0 ? afterQuest(now, some, dice.next() < 0.6, turn, dice)
          : turn % 3 === 1 ? afterCompetition(now, Object.fromEntries(some.map((id) => [id, { ridden: 2, won: dice.int(0, 2) }])), turn, dice) : afterWeek(now, some, turn, dice);
        now = next.knights; sound(now);
        expect(tiesAmong(now).length).toBeLessThanOrEqual(Math.min(4, had + 1));
        for (const l of next.lines) { expect(l.text).not.toMatch(/[{}]/); expect(crowd.some((k) => k.id === l.knightId)).toBe(true); }
        for (const t of tiesAmong(now)) seen.add(t.feeling);
      }
    }
    expect([...seen].sort()).toEqual([...FEELINGS].sort());
  });

  it('lets go of anybody who leaves', () => {
    const pair = tied(two, 'torra', 'bram', 'friends');
    expect(forget(pair.slice(0, 1), 'bram')).toEqual(two.slice(0, 1));
    expect(afterWeek(pair.slice(0, 1), [], 5, makeRng(1)).knights).toEqual(two.slice(0, 1));
    expect(bondText(pair[0]!, pair)).toBe('Friends with Bram, over a pie.'); expect(bondText(pair[0]!, pair.slice(0, 1))).toBeNull();
  });
});

const HOME = newHouse({ seed: 7, name: 'Brackenford', colours: 'lastlight-teal', knights: ['torra', 'bram', 'cael', 'iri', 'aldous', 'osric'] });
const withTie = (a: string, b: string, feeling: Feeling): HouseState => ({ ...HOME, knights: tied(HOME.knights, a, b, feeling) });
const board = (questId: QuestId, seed = 7): QuestState => ({ ...startQuests(seed), offers: [{ id: 'q', questId, since: 1, lastWeek: 9 }] });

describe('quest odds', () => {
  const pick = (h: HouseState, ids: readonly string[]): HouseKnight[] => ids.map((id) => knightIn(h, id)!);

  it('go up for friends and down for two who are Not Speaking, by the points in the tuning', () => {
    const { slope, min, max } = QUEST_TUNING.odds;
    for (const id of QUEST_IDS) for (const feeling of FEELINGS) {
      if (questDef(id).party[1] < 2) continue;
      const plain = chanceFor(id, pick(HOME, both)), now = chanceFor(id, pick(withTie('torra', 'bram', feeling), both)), points = BONDS.quest[feeling][questDef(id).kind];
      if (now > min && now < max && plain > min && plain < max) expect(now - plain, `${id} ${feeling}`).toBeCloseTo(points * slope, 1);
      if (points > 0) expect(now).toBeGreaterThanOrEqual(plain); else expect(now).toBeLessThanOrEqual(plain);
    }
  });

  it('take no notice of a tie with somebody who isn\'t going', () => {
    const h = withTie('torra', 'bram', 'notSpeaking');
    for (const kind of QUEST_KINDS) expect(bondPoints(kind, pick(h, ['torra', 'cael']))).toBe(0);
    expect(chanceFor('griffin', pick(h, ['torra', 'cael']))).toBe(chanceFor('griffin', pick(HOME, ['torra', 'cael'])));
  });

  it('make two who are Not Speaking worse on a search than the better of them alone', () => {
    const h = withTie('cael', 'iri', 'notSpeaking');
    for (const id of QUEST_IDS.filter((q) => questDef(q).kind === 'search')) {
      const alone = Math.max(chanceFor(id, pick(h, ['cael'])), chanceFor(id, pick(h, ['iri'])));
      if (alone < QUEST_TUNING.odds.max) expect(chanceFor(id, pick(h, ['cael', 'iri'])), id).toBeLessThan(alone);
    }
  });

  it('are shown, explained, and rolled the same', () => {
    let won = 0, expected = 0;
    const h = withTie('torra', 'bram', 'friends');
    for (const s of seeds(1500)) {
      const start = board('hedge', s), seen = previewQuest(start, h.knights, 'q', both), sent = sendQuest(start, h.knights, 'q', both);
      if (!seen.ok || !sent.ok) throw new Error('They should be able to go');
      expect(sent.state.out[0]!.chance).toBe(seen.preview.chance);
      expect(seen.preview.bonds).toEqual([{ between: expect.arrayContaining(both) as unknown, feeling: 'friends', helps: true, points: 5, text: expect.stringContaining('are friends') as unknown }]);
      let game: { house: HouseState; quests: QuestState } = { house: h, quests: sent.state };
      while (game.quests.out.length) game = endWeek(game, [questsStep()]);
      const home = game.quests.news.find((n) => n.kind === 'returned' && n.questId === 'hedge');
      if (home?.kind !== 'returned') throw new Error('Nobody came home');
      won += home.success ? 1 : 0; expected += seen.preview.chance;
    }
    expect(Math.abs(won - expected) / 1500).toBeLessThan(0.04);
  });
});

describe('in the house', () => {
  const news = (h: HouseState): string[] => h.lastWeek!.lines.filter((l) => l.what === 'news').map((l) => l.text);

  it('changes who gets on when a quest comes home, and tells the diary', () => {
    const made = { friends: 0, notSpeaking: 0 };
    for (const s of seeds(300)) {
      const gone = sendOnQuest({ house: { ...HOME, seed: s }, quests: board('hedge', s) }, 'q', both);
      if (!gone.ok) throw new Error(gone.message);
      let game = gone.game;
      while (game.quests.out.length) game = endWeek(game, [questsStep()]);
      sound(game.house.knights);
      const bond = knightIn(game.house, 'torra')!.bond;
      if (bond?.with !== 'bram' || !['questWon', 'questLost'].includes(bond.over)) continue;
      made[bond.feeling as 'friends' | 'notSpeaking']++;
      expect(news(game.house).some((t) => t.includes('Torra') && t.includes('Bram') && /friends|Not Speaking/.test(t))).toBe(true);
    }
    expect(made.friends).toBeGreaterThan(60); expect(made.notSpeaking).toBeGreaterThan(8);
  });

  it('counts a competition once, as it is paid, and drops the tie when a knight leaves', () => {
    const result = { id: 's1-w1-pigs', week: 1, crowns: 0, renown: 0, xp: {}, hurts: [], record: { torra: { ridden: 1, won: 1, unhorsings: 0 }, bram: { ridden: 1, won: 0, unhorsings: 0 } } };
    const h = seeds(50).map((seed) => applyResult({ ...HOME, seed }, result)).find((o) => knightIn(o, 'torra')!.bond)!;
    expect(knightIn(h, 'bram')!.bond).toEqual({ with: 'torra', feeling: 'rivals', over: 'beaten', since: 1, until: 1 + BONDS.weeks.rivals });
    expect(applyResult(h, result)).toBe(h);
    const gone = letGo(h, 'bram');
    if (!gone.ok) throw new Error(gone.message);
    expect(knightIn(gone.house, 'torra')).not.toHaveProperty('bond');
  });

  it('comes back the same from a save, and from one made before there were bonds', () => {
    let h = withTie('torra', 'bram', 'friends');
    for (let i = 0; i < 6; i++) h = endWeek({ house: h }).house;
    const back = JSON.parse(JSON.stringify(h)) as HouseState;
    expect(back).toEqual(h); expect(endWeek({ house: back })).toEqual(endWeek({ house: h }));
    expect(HOME.knights.every((k) => !('bond' in k))).toBe(true);
    for (const f of FEELINGS) expect(CHECKS.house!(withTie('torra', 'bram', f))).toBeNull();
    expect(CHECKS.house!(HOME)).toBeNull(); expect(CHECKS.house!(withTie('torra', 'bram', 'smitten' as Feeling))).not.toBeNull();
  });

  it('leaves knights who are away out of the pies', () => {
    for (const seed of seeds(60)) {
      const away = send({ ...HOME, seed }, HOME.knights.slice(1).map((k) => k.id), { kind: 'quest', id: 'x', title: 'A long walk' }, 3);
      if (!away.ok) throw new Error(away.message);
      expect(tiesAmong(endWeek({ house: away.house }).house.knights)).toEqual([]);
    }
  });

  it('gives a house that only rides a few ties, of every sort, without setting everyone against each other', () => {
    const count = { friends: 0, rivals: 0, notSpeaking: 0 };
    let knights = 0;
    for (const s of seeds(24)) {
      const { house } = playHouse(s, 3, STYLES.sensible);
      sound(house.knights); knights += house.knights.length;
      expect(turnOf(house)).toBe(37);
      for (const t of tiesAmong(house.knights)) count[t.feeling]++;
    }
    const all = count.friends + count.rivals + count.notSpeaking;
    if (process.env['BONDS_SURVEY']) console.log(count, `${Math.round((200 * all) / knights)}% of knights have a tie`);
    for (const f of FEELINGS) expect(count[f], f).toBeGreaterThan(0);
    expect((2 * all) / knights).toBeGreaterThan(0.25);
    expect((2 * count.notSpeaking) / knights).toBeLessThan(0.25);
  });
});

describe('the quest lab', () => {
  it('starts with one of each, and moves them along each week', () => {
    expect(tiesAmong(LAB_HOUSE).map((t) => t.feeling).sort()).toEqual([...FEELINGS].sort()); sound(LAB_HOUSE);
    const state = { ...startQuests(3), week: 1 + BONDS.weeks.notSpeaking, news: [] };
    const { house, lines } = turnBonds(LAB_HOUSE, state);
    expect(between(house, 'hesper', 'osric')).toBeNull(); expect(lines.some((l) => l.includes('speaking again'))).toBe(true); sound(house);
  });
});
