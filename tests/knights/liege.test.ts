// The liege (src/knights/liege): his decrees, what each does, his visits and his favour, and the #liegelab route.
import { describe, expect, it, vi } from 'vitest';
import { change, endWeek, hurt, knightIn, newHouse, TRAINING, trainingRate, turnOf, wageBill, WAGES, weekSteps, WEEK_ORDER, type CompetitionResult, type Line } from '../../src/knights/house';
import {
  answerDecree, BANDS, bandOf, DECREE_IDS, DECREE_RULES, DECREES, enterUnder, FAVOUR, liegeQuestsStep, liegeSteps, PLAIN, refusalUnder, resultUnder, ruleLines, rulesFor, rulesNow, startLiege,
  type Answer, type DecreeId, type HasLiege,
} from '../../src/knights/liege';
import { startQuests, type News, type QuestState } from '../../src/knights/quests';
import { COMPETITION_NUMBERS, enter, refusal, rivalHouses, type CompetitionId, type Offer } from '../../src/knights/tourney';
import { liegeLabRequested } from '../../src/labs/knights/route';
import { hashFor, newGame, playSeason, seedFromHash } from '../../src/labs/knights/liege/state';
import { costOf, MANNERS, mean, playUnder } from './liegeBots';

function deepFreeze<T>(x: T): T {
  if (x && typeof x === 'object' && !Object.isFrozen(x)) { Object.freeze(x); Object.values(x).forEach(deepFreeze); }
  return x;
}
/** A new house under one decree, already answered. He never visits unless a test says so. */
function under(id: DecreeId, answer: Answer | null = 'obey', visitChance = 0, seed = 7): HasLiege {
  const house = newHouse({ seed, name: 'Brackenford', colours: 'lastlight-teal' }), liege = startLiege(house, 1);
  const game = deepFreeze({ house, liege: { ...liege, decree: { ...liege.decree, id, visitChance } } });
  if (!answer) return game;
  const said = answerDecree(game, answer);
  if (!said.ok) throw new Error(said.message);
  return deepFreeze(said.game);
}
const week = (g: HasLiege): HasLiege => deepFreeze(endWeek(g, liegeSteps<HasLiege>()));
/** What a week at home teaches this knight, traits and all. */
const usual = (g: HasLiege, id: string): number => Math.round(TRAINING.week * trainingRate(g.house, id));
const weeks = (g: HasLiege, n: number): HasLiege => (n ? weeks(week(g), n - 1) : g);
const lines = (g: HasLiege, has: string): Line[] => g.house.lastWeek!.lines.filter((l) => l.text.includes(has));
const offer = (competition: CompetitionId): Offer => ({ id: `s1-w1-${competition}`, competition, season: 1, week: 1, seed: 99 });
const who = { house: 'lastlight-teal', crowns: 400, renown: 100 } as const;
const riders = (g: HasLiege, n: number): (HasLiege['house']['knights'][number] & { house: 'lastlight-teal' })[] => g.house.knights.slice(0, n).map((k) => ({ ...k, house: 'lastlight-teal' }));
const rivals = rivalHouses(7, 1, 'lastlight-teal');
const result: CompetitionResult = deepFreeze({ id: 'x', week: 1, crowns: 100, renown: 20, xp: { torra: 25 }, hurts: [{ knightId: 'torra', weeks: 1 }, { knightId: 'cael', weeks: 2 }], record: { torra: { ridden: 1, won: 1, unhorsings: 1 } } });

describe('the decrees', () => {
  it('are twelve, each with something to say and at least one thing to complain about', () => {
    expect(DECREE_IDS).toHaveLength(12);
    for (const id of DECREE_IDS) {
      for (const text of Object.values(DECREES[id])) expect(text.length).toBeGreaterThan(3);
      const said = ruleLines(id);
      expect(said.some((l) => !l.good), id).toBe(true);
      // One line for each number, so nothing it does goes unsaid.
      expect(said.length, id).toBe(Object.keys(DECREE_RULES[id]).length);
      expect(rulesFor(id)).not.toEqual(PLAIN);
    }
  });

  it('all come round once before any comes back, and never the same twice running', () => {
    for (let seed = 0; seed < 40; seed++) {
      const seen = Array.from({ length: 36 }, (_, i) => startLiege({ seed, season: i + 1, week: 1 }).decree.id);
      for (let r = 0; r < 3; r++) expect(new Set(seen.slice(r * 12, r * 12 + 12)).size).toBe(12);
      seen.forEach((id, i) => { if (i) expect(id).not.toBe(seen[i - 1]); });
    }
  });

  it('change nothing at all when they are ignored', () => {
    for (const id of DECREE_IDS) {
      const g = under(id, 'ignore');
      expect(rulesNow(g.liege)).toEqual(PLAIN); expect(resultUnder(g.liege, result)).toEqual(result);
      expect(enterUnder(g.liege, offer('quarterday'), who, riders(g, 2), rivals)).toEqual(enter(offer('quarterday'), who, riders(g, 2), rivals));
      const alone = endWeek({ house: g.house }).house;
      expect({ ...week(g).house, lastWeek: null }).toEqual({ ...alone, lastWeek: null });
    }
  });
});

describe('answering', () => {
  it('can be done once, and stands for the season', () => {
    const g = under('hats');
    expect(g.liege.decree.answer).toBe('obey');
    expect(answerDecree(g, 'ignore').ok).toBe(false); expect(answerDecree(week(g), 'ignore').ok).toBe(false);
  });
  it('takes silence for a no, once the week is over', () => {
    const g = week(under('hats', null));
    expect(g.liege.decree.answer).toBe('ignore'); expect(lines(g, 'Nobody answered')).toHaveLength(1);
  });
  it('charges for the portrait there and then, or not at all', () => {
    expect(under('portrait').house.crowns).toBe(400 - DECREE_RULES.portrait.once!);
    const g = under('portrait', null), poor = { ...g, house: change(g.house, { crowns: -390 }, 'pies') };
    expect(answerDecree(poor, 'obey').ok).toBe(false); expect(answerDecree(poor, 'ignore').ok).toBe(true);
  });
});

describe('what obeying does', () => {
  const plain = week(under('hats', 'ignore'));
  it('costs a little for each knight, but never the last of the purse', () => {
    expect(week(under('hats')).house.crowns).toBe(plain.house.crowns - 4 * DECREE_RULES.hats.perKnight!);
    const g = under('hats'), poor = { ...g, house: change(g.house, { crowns: -(400 - WAGES.leave - wageBill(g.house) - 3) }, 'pies') };
    expect(week(poor).house).toMatchObject({ crowns: WAGES.leave, owed: 0 });
  });
  it('pays some of the wages in turnips, and people talk', () => {
    const g = under('turnips'), known = { ...g, house: change(g.house, { renown: 10 }, 'fame') }, after = week(known);
    expect(after.house.crowns).toBe(400 - wageBill(g.house) + Math.round(wageBill(g.house) * 0.25)); expect(after.house.renown).toBe(10 - DECREE_RULES.turnips.grumble!);
    const broke = week({ ...g, house: change(g.house, { crowns: -390 }, 'pies') });
    expect(broke.house.owed).toBeGreaterThan(0); expect(lines(broke, 'turnips')).toHaveLength(0);
  });
  it('takes one knight at home for umbrella duty, and leaves the hurt alone', () => {
    const before = under('umbrella'), g = week(before), [out] = lines(g, 'umbrella duty');
    const learnt = (id: string): number => knightIn(g.house, id)!.xp + 10 * g.house.lastWeek!.lines.filter((l) => l.what === 'stat' && l.knightId === id).reduce((n, l) => n + l.points!, 0);
    for (const k of g.house.knights) expect(learnt(k.id)).toBe(k.id === out!.knightId ? 0 : usual(before, k.id));
    expect(g.house.busy).toEqual({});
    const start = under('umbrella'), bed = { ...start, house: start.house.knights.reduce((h, k) => hurt(h, k.id, 3, 'pies'), start.house) };
    expect(lines(week(week(bed)), 'umbrella duty')).toHaveLength(0);
  });
  it('teaches the dancers more', () => {
    const before = under('dancing'), g = week(before), taught = g.house.knights.reduce((n, k) => n + k.xp, 0) + 10 * g.house.lastWeek!.lines.filter((l) => l.what === 'stat').reduce((n, l) => n + l.points!, 0);
    expect(taught).toBe(before.house.knights.reduce((n, k) => n + usual(before, k.id) + DECREE_RULES.dancing.lesson!, 0));
  });
  it('changes what a competition pays, teaches and breaks', () => {
    expect(resultUnder(under('modesty').liege, result)).toEqual({ ...result, crowns: 80 });
    expect(resultUnder(under('wool').liege, result)).toEqual({ ...result, renown: 10, hurts: [{ knightId: 'cael', weeks: 1 }] });
    expect(resultUnder(under('bandages').liege, result).hurts.map((h) => h.weeks)).toEqual([2, 3]);
    expect(resultUnder(under('lefthanded').liege, result).xp).toEqual({ torra: 38 });
    expect(resultUnder(under('horses').liege, result).renown).toBe(25);
  });
  it('puts the geese in the good seats at your expense', () => {
    const g = under('geese'), two = enterUnder(g.liege, offer('quarterday'), who, riders(g, 2), rivals), { fee } = COMPETITION_NUMBERS.quarterday;
    expect(two.ok && two.fee).toBe(2 * (fee + DECREE_RULES.geese.fee!));
    expect(refusal(offer('quarterday'), { ...who, crowns: fee }, riders(g, 1))).toBeNull();
    expect(refusalUnder(g.liege, offer('quarterday'), { ...who, crowns: fee }, riders(g, 1))).toMatch(/by decree/);
  });
  it('allows one knight to a competition, and no teams', () => {
    const g = under('solo');
    expect(refusalUnder(g.liege, offer('quarterday'), who, riders(g, 1))).toBeNull();
    expect(refusalUnder(g.liege, offer('quarterday'), who, riders(g, 2))).toMatch(/one knight/);
    expect(refusalUnder(g.liege, offer('neighbours'), who, riders(g, 3))).toMatch(/team/);
  });
  it('makes them ride worse without changing the knight', () => {
    const g = under('lefthanded'), [k] = riders(g, 1), entry = enterUnder(g.liege, offer('quarterday'), who, [k!], rivals);
    if (!entry.ok) throw new Error(entry.message);
    expect(entry.competition.entrants.find((e) => e.id === k!.id)!.stats).toEqual({ ...k!.stats, melee: k!.stats.melee - 8 });
    expect(knightIn(g.house, k!.id)!.stats.melee).toBe(k!.stats.melee);
  });
});

describe('his visits and his favour', () => {
  it('come once, in the middle of the season, about as often as he says', () => {
    let came = 0;
    for (let seed = 0; seed < 300; seed++) {
      const g = weeks(under('hats', 'ignore', 0.5, seed), 11), at = g.liege.decree.visited;
      if (at === null) { expect(g.liege.favour).toBe(FAVOUR.start); continue; }
      came++; expect(at).toBeGreaterThanOrEqual(FAVOUR.visitWeeks[0]); expect(at).toBeLessThanOrEqual(FAVOUR.visitWeeks[1]);
      expect(g.liege.favour).toBe(FAVOUR.start + FAVOUR.caught);
    }
    expect(came / 300).toBeGreaterThan(0.42); expect(came / 300).toBeLessThan(0.58);
  });
  it('please him if you obeyed, and cost nothing if you ignored it and he never came', () => {
    expect(weeks(under('hats', 'obey', 1), 11).liege.favour).toBe(FAVOUR.start + FAVOUR.seen);
    const loyal = weeks(under('hats', 'obey', 1), 12), lucky = weeks(under('hats', 'ignore', 0), 12);
    expect(loyal.liege.past[0]).toMatchObject({ id: 'hats', answer: 'obey', favour: FAVOUR.start + FAVOUR.seen + FAVOUR.kept });
    expect(loyal.liege.favour).toBe(59); expect(lucky.liege.favour).toBe(FAVOUR.start); expect(lines(lucky, 'never came to check')).toHaveLength(1);
  });
  it('bring a purse at the end of a good season, and the next decree', () => {
    const g = weeks(under('hats', 'obey', 1), 12);
    expect(g.house).toMatchObject({ season: 2, week: 1 }); expect(turnOf(g.house)).toBe(13);
    expect(lines(g, 'sent a purse')[0]!.crowns).toBe(FAVOUR.gift.liked);
    expect(g.liege.decree).toMatchObject({ season: 2, answer: null, visited: null }); expect(lines(g, DECREES[g.liege.decree.id].law)).toHaveLength(1);
  });
  it('never take the house, however low it goes', () => {
    let g: HasLiege = under('hats', 'ignore', 1);
    g = { ...g, liege: { ...g.liege, favour: 3 } };
    const after = weeks(g, 12), without = weeks(under('hats', 'ignore', 0), 12);
    expect(after.liege.past[0]!.favour).toBe(0);
    expect(after.house).toMatchObject({ crowns: without.house.crowns, renown: without.house.renown }); expect(after.house.knights).toEqual(without.house.knights);
  });
  it('fall into four bands, and a worse one is watched more and paid less', () => {
    expect([0, 24, 25, 59, 60, 79, 80, 100].map(bandOf)).toEqual(['doghouse', 'doghouse', 'tolerated', 'tolerated', 'liked', 'liked', 'adored', 'adored']);
    BANDS.forEach((b, i) => { const up = BANDS[i + 1]; if (up) { expect(FAVOUR.visits[up]).toBeLessThan(FAVOUR.visits[b]); expect(FAVOUR.gift[up]).toBeGreaterThanOrEqual(FAVOUR.gift[b]); } });
  });
  it('move with his quests, and only his', () => {
    const run = (news: News[]): number => liegeQuestsStep<HasLiege & { quests: QuestState }>().run({ ...under('hats'), quests: { ...startQuests(1), news } }, null as never).liege.favour - FAVOUR.start;
    const back = (questId: 'siege' | 'griffin', success: boolean): News => ({ kind: 'returned', questId, success, party: [], chance: 0.5, story: '', reward: [], hurtWeeks: 0 });
    expect(run([back('siege', true)])).toBe(FAVOUR.questDone); expect(run([back('siege', false)])).toBe(FAVOUR.questTried); expect(run([{ kind: 'lapsed', questId: 'siege' }])).toBe(FAVOUR.questDeclined);
    expect(run([back('griffin', true), { kind: 'lapsed', questId: 'griffin' }, { kind: 'arrived', questId: 'siege' }])).toBe(0);
  });
});

describe('over seasons', () => {
  it('fits the house\'s week, and survives being saved as text', () => {
    expect(weekSteps(liegeSteps<HasLiege>()).map((s) => WEEK_ORDER.indexOf(s.when))).toEqual([...weekSteps(liegeSteps<HasLiege>()).map((s) => WEEK_ORDER.indexOf(s.when))].sort((a, b) => a - b));
    const half = playUnder(5, 1, MANNERS.loyal), back = JSON.parse(JSON.stringify(half)) as HasLiege;
    expect(back).toEqual(half); expect(playSeason(back)).toEqual(playSeason(half));
  });
  it('has some decrees worth obeying and some worth the risk', () => {
    const houses = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => playUnder(s, 1, MANNERS.deaf));
    // Cheap enough that a season of favour is worth more, against dearer than his best present.
    expect(costOf('hats', houses).crowns).toBeGreaterThan(-FAVOUR.gift.adored); expect(costOf('modesty', houses).crowns).toBeLessThan(-FAVOUR.gift.adored);
  });
  it('makes neither always obeying nor never obeying the clever answer', () => {
    const seeds = Array.from({ length: 24 }, (_, i) => i * 7919 + 1), crowns = (m: keyof typeof MANNERS): number => mean(seeds.map((s) => playUnder(s, 4, MANNERS[m]).house.crowns));
    const [loyal, deaf, choosy] = [crowns('loyal'), crowns('deaf'), crowns('choosy')];
    expect(choosy).toBeGreaterThan(loyal); expect(choosy).toBeGreaterThan(deaf * 0.98); expect(Math.abs(loyal - deaf) / deaf).toBeLessThan(0.15);
  });
});

describe('#liegelab', () => {
  it('opens by its address, and never in a release build', () => {
    expect(liegeLabRequested('#liegelab')).toBe(true); expect(liegeLabRequested('#liegelab?seed=4')).toBe(true); expect(liegeLabRequested('#liegelabs')).toBe(false);
    vi.stubEnv('VITE_RELEASE', '1');
    try { expect(liegeLabRequested('#liegelab')).toBe(false); } finally { vi.unstubAllEnvs(); }
  });
  it('keeps its seed in the address', () => {
    expect(seedFromHash(hashFor(12), 5)).toBe(12);
    for (const bad of ['#liegelab', '#liegelab?seed=cat', '#liegelab?seed=-3']) expect(seedFromHash(bad, 5)).toBe(5);
    expect(newGame(12)).toEqual(newGame(12));
  });
});
