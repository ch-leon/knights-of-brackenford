// Traits that work at home: training, mending, quests and renown (src/knights/people/habits.ts), and the named knights' own.
import { describe, expect, it } from 'vitest';
import { KNIGHT_IDS, STAT_IDS } from '../../src/art/knights/roster';
import { inTown, VILLAGE_H, VILLAGE_ROADS, VILLAGE_W } from '../../src/art/knights/village/layout';
import {
  applyResult, endWeek, fussedOver, hurt, knightIn, NAMED_AGE, NAMED_TRAITS, namedKnight, newHouse, openTown, overslept, passTime, questsStep, send, sendOnQuest, TRAINING, trainingRate, villageStep, whereabouts,
  type CompetitionResult, type HouseState,
} from '../../src/knights/house';
import { HABITS, JOUST_TRAITS, trait, TRAITS } from '../../src/knights/people';
import {
  bestFirst, chanceFor, fitOf, nextWeek, previewQuest, QUEST_IDS, QUESTS, questDef, reasonFor, rewardFor, sendQuest, startQuests, suitability, traitReasons, whereabouts as questWhereabouts,
  type QuestId, type QuestKnight, type QuestState,
} from '../../src/knights/quests';

/** The usual four, all young enough to learn, with only the traits given here. */
function house(traits: Record<string, readonly string[]> = {}, seed = 7): HouseState {
  const h = newHouse({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
  return { ...h, knights: h.knights.map((k) => ({ ...k, traits: traits[k.id] ?? [], age: Math.min(27, k.age!) })) };
}
const week = (h: HouseState): HouseState => endWeek({ house: h }).house;
/** Everything learned so far, in experience. */
const learned = (h: HouseState, id: string): number => { const k = knightIn(h, id)!; return STAT_IDS.reduce((n, s) => n + k.stats[s], 0) * TRAINING.perPoint + k.xp; };
const gain = (before: HouseState, after: HouseState, id: string): number => learned(after, id) - learned(before, id);
const result = (over: Partial<CompetitionResult> = {}): CompetitionResult => ({ id: 'r', week: 1, crowns: 0, renown: 12, xp: {}, hurts: [], record: {}, ...over });
const rode = (ridden: number, won: number) => ({ ridden, won, unhorsings: 0 });
const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);

const knight = (id: string, stat: number, traits: readonly string[] = []): QuestKnight => ({ id, name: id, stats: { strength: stat, speed: stat, defense: stat, melee: stat, archery: stat, piety: stat }, traits });
const board = (questId: QuestId, seed = 1): QuestState => ({ ...startQuests(seed), offers: [{ id: 'q', questId, since: 1, lastWeek: 9 }] });
function preview(questId: QuestId, party: readonly QuestKnight[]) {
  const seen = previewQuest(board(questId), party, 'q', party.map((k) => k.id));
  if (!seen.ok) throw new Error(seen.message);
  return seen.preview;
}
/** Send them and play until they are home. */
function seeOut(questId: QuestId, party: readonly QuestKnight[], seed: number) {
  const sent = sendQuest(board(questId, seed), party, 'q', party.map((k) => k.id));
  if (!sent.ok) throw new Error(sent.message);
  let state = sent.state;
  while (state.out.length) state = nextWeek(state);
  const home = state.news.find((n) => n.kind === 'returned');
  if (home?.kind !== 'returned') throw new Error('Nobody came home');
  return { state, home };
}
/** The first seed that ends this way. */
function ending(questId: QuestId, party: readonly QuestKnight[], success: boolean) {
  for (const seed of seeds(300)) { const end = seeOut(questId, party, seed); if (end.home.success === success) return end; }
  throw new Error('It never ended that way');
}

describe('habits', () => {
  it('belong to traits that exist, and each does something', () => {
    for (const [id, habit] of Object.entries(HABITS)) { expect(trait(id).id).toBe(id); expect(Object.keys(habit).length, id).toBeGreaterThan(0); }
    expect(Object.keys(HABITS).length).toBeGreaterThanOrEqual(14);
  });

  it('point the way their trait does: good ones help on quests and bad ones do not', () => {
    for (const t of TRAITS) for (const id of QUEST_IDS) for (const r of traitReasons(id, knight('a', 50, [t.id]))) if (t.kind !== 'mixed') expect(r.helps, t.id).toBe(t.kind === 'good');
  });
});

describe('the eight named knights', () => {
  it('have two traits each, that fit them, are about different things, and do something', () => {
    for (const id of KNIGHT_IDS) {
      const k = namedKnight(id, 1), got = k.traits.map(trait);
      expect([k.traits, k.age]).toEqual([NAMED_TRAITS[id], NAMED_AGE[id]]);
      expect(got).toHaveLength(2);
      expect(got[0]!.about).not.toBe(got[1]!.about);
      expect(got.filter((t) => t.kind === 'bad').length).toBeLessThan(2);
      expect(got.some((t) => t.id in HABITS)).toBe(true);
      for (const t of got) {
        expect(t.id in HABITS || JOUST_TRAITS.includes(t.id), t.id).toBe(true);
        if (t.needs?.stat) expect(k.stats[t.needs.stat[0]]).toBeGreaterThanOrEqual(t.needs.stat[1]);
        expect(k.age).toBeGreaterThanOrEqual(t.needs?.from ?? 0);
      }
    }
    // A new player learns what traits do from the four they start with, so most of those show in a joust.
    const first = newHouse({ seed: 1, name: 'Test', colours: 'lastlight-teal' }).knights;
    expect(first.filter((k) => k.traits.some((t) => JOUST_TRAITS.includes(t))).length).toBeGreaterThanOrEqual(3);
    // No two alike, so eight cards read as eight people.
    expect(new Set(Object.values(NAMED_TRAITS).flat()).size).toBe(16);
  });
});

describe('training', () => {
  it('goes faster for a knight who takes notes', () => {
    const h = house({ torra: ['takes-notes'] }), after = week(h);
    expect(gain(h, after, 'torra')).toBe(TRAINING.week * 1.25);
    expect(gain(h, after, 'cael')).toBe(TRAINING.week);
  });

  it('is slept through now and then by a heavy sleeper, who is told off in the diary', () => {
    let missed = 0;
    for (const seed of seeds(400)) {
      const h = house({ cael: ['heavy-sleeper'] }, seed), after = week(h), late = overslept(h, 'cael');
      if (late) missed++;
      expect(trainingRate(h, 'cael')).toBe(late ? 0 : 1);
      expect(gain(h, after, 'cael')).toBe(late ? 0 : TRAINING.week);
      expect(after.lastWeek!.lines.filter((l) => l.what === 'news' && l.knightId === 'cael' && l.text.includes('slept through training'))).toHaveLength(late ? 1 : 0);
    }
    expect(Math.abs(missed / 400 - HABITS['heavy-sleeper']!.misses!)).toBeLessThan(0.07);
  });

  it('goes better for the two youngest while a Mother Hen is home, and only then', () => {
    const h = house({ aldous: ['mother-hen'] }), after = week(h);
    expect(fussedOver(h).map((k) => k.id)).toEqual(['pip', 'cael']);
    for (const id of ['pip', 'cael']) expect(gain(h, after, id)).toBe(TRAINING.week * 1.25);
    for (const id of ['torra', 'aldous']) expect(gain(h, after, id)).toBe(TRAINING.week);
    const gone = send(h, ['aldous'], { kind: 'quest', id: 'q', title: 'A walk' });
    if (!gone.ok) throw new Error(gone.message);
    expect(gain(gone.house, week(gone.house), 'pip')).toBe(TRAINING.week);
  });

  it('comes to the same with a village: the yards teach at the knight\'s own rate, and nobody trains in bed', () => {
    const land = { w: VILLAGE_W, h: VILLAGE_H, rows: VILLAGE_ROADS };
    const buildings = ([{ id: 'keep', gx: 7, gy: 0 }, { id: 'barracks', gx: 12, gy: 2 }, { id: 'pellYard', gx: 11, gy: 5 }] as const).map(inTown);
    let taught = 0, missed = 0;
    for (const seed of seeds(20)) {
      const h = house({ torra: ['takes-notes'], cael: ['heavy-sleeper'] }, seed), game = { house: h, village: openTown(h, { land, buildings }) };
      const watched = passTime(game, 1e6).game, lessons = watched.house.taught ?? {}, { house: after } = endWeek(game, [villageStep()]);
      if (lessons['torra']) taught++;
      expect(after.knights.every((k) => Number.isInteger(k.xp))).toBe(true);
      if (overslept(h, 'cael')) { missed++; expect(lessons['cael'] ?? 0).toBe(0); expect(learned(after, 'cael')).toBe(learned(h, 'cael')); }
    }
    expect(taught).toBeGreaterThan(0);
    expect(missed).toBeGreaterThan(0);
  });

  it('goes faster for a perfectionist, who learns half as much from losing', () => {
    const h = house({ torra: ['perfectionist'] }), ride = (won: number): number => gain(h, applyResult(h, result({ xp: { torra: 20 }, record: { torra: rode(2, won) } })), 'torra');
    expect(gain(h, week(h), 'torra')).toBe(TRAINING.week * 1.25);
    expect([ride(2), ride(1)]).toEqual([20, 10]);
  });
});

describe('mending', () => {
  const inBed = (traits: Record<string, readonly string[]>, weeks: number): number => {
    let h = week(hurt(house(traits), 'torra', weeks, 'a goose')), n = 0;
    while (whereabouts(h, 'torra').at === 'hurt') { h = week(h); n++; }
    return n;
  };

  it('is a week shorter for a thick skull and a week longer for a glass jaw, but never nothing', () => {
    expect([1, 2, 4].map((n) => inBed({}, n))).toEqual([1, 2, 4]);
    expect([1, 2, 4].map((n) => inBed({ torra: ['thick-skull'] }, n))).toEqual([1, 1, 3]);
    expect([1, 2, 4].map((n) => inBed({ torra: ['glass-jaw'] }, n))).toEqual([2, 3, 5]);
  });

  it('is twice as fast with Healing Hands at home, unless they are the one in bed', () => {
    expect([1, 2, 3, 4].map((n) => inBed({ aldous: ['healing-hands'] }, n))).toEqual([1, 1, 2, 2]);
    expect(inBed({ torra: ['healing-hands'] }, 4)).toBe(4);
    expect(inBed({ aldous: ['healing-hands'], pip: ['healing-hands'] }, 4)).toBe(2);
  });
});

describe('renown', () => {
  it('is more from a Crowd Darling\'s wins and less from someone who hates a fuss, by their share of the wins', () => {
    const from = (traits: readonly string[], record: CompetitionResult['record']): number => applyResult(house({ torra: traits }), result({ record })).renown;
    const alone = { torra: rode(2, 2) }, shared = { torra: rode(1, 1), pip: rode(2, 2) }, beaten = { torra: rode(1, 0) };
    expect([alone, shared, beaten].map((r) => from([], r))).toEqual([12, 12, 12]);
    expect([alone, shared, beaten].map((r) => from(['crowd-darling'], r))).toEqual([15, 13, 12]);
    expect([alone, shared, beaten].map((r) => from(['no-fuss'], r))).toEqual([9, 11, 12]);
  });

  it('still adds up in the week\'s summary', () => {
    const h = week(applyResult(house({ torra: ['crowd-darling'] }), result({ record: { torra: rode(1, 1) } }))).lastWeek!;
    expect(h.lines.reduce((n, l) => n + (l.renown ?? 0), 0)).toBe(h.renown.to - h.renown.from);
  });
});

describe('quests', () => {
  it('go better or worse for the right kind, and are no different for the rest', () => {
    const change = (id: string, quest: QuestId): number => suitability(quest, knight('a', 50, [id])) - suitability(quest, knight('a', 50));
    for (const id of QUEST_IDS) {
      const { kind, weeks } = questDef(id), long = kind === 'war' || weeks >= 4;
      expect(change('dragon-manners', id), id).toBeCloseTo(kind === 'monster' ? 10 : 0);
      expect(change('geese', id), id).toBeCloseTo(kind === 'monster' || id === 'geese' ? -10 : 0);
      expect(change('silver-tongue', id), id).toBeCloseTo(kind === 'court' ? 10 : 0);
      expect(change('foot-in-mouth', id), id).toBeCloseTo(kind === 'court' ? -10 : 0);
      expect(change('old-campaigner', id), id).toBeCloseTo(long ? 8 : 0);
      expect(change('homebody', id), id).toBeCloseTo(long ? -8 : 0);
      expect(change('show-off', id), id).toBeCloseTo(-5);
    }
  });

  it('say so beside the knight, and put them lower down the list', () => {
    const scared = knight('scared', 52, ['geese']), plain = knight('plain', 50);
    expect(reasonFor('hedge', scared).text).toBe(`Melee 52. ${QUESTS.hedge.why.melee} Afraid of Geese counts against them here.`);
    expect(reasonFor('escort', scared).traits).toEqual([]);
    expect(bestFirst('hedge', [scared, plain])[0]).toBe(plain);
    expect([fitOf('hedge', scared), fitOf('hedge', { ...scared, traits: [] })]).toEqual(['poor', 'fair']);
  });

  it('roll exactly the odds they show, traits and all', () => {
    for (const [id, t, stat] of [['hedge', 'geese', 55], ['hedge', 'dragon-manners', 45], ['escort', 'silver-tongue', 45], ['griffin', 'show-off', 50]] as const) {
      const party = [knight('a', stat, [t])], shown = preview(id, party).chance, n = 3000;
      expect(shown).toBe(chanceFor(id, party));
      expect(shown).not.toBe(chanceFor(id, [knight('a', stat)]));
      const ends = seeds(n).map((s) => seeOut(id, party, s).home);
      expect(ends.every((e) => e.chance === shown)).toBe(true);
      expect(Math.abs(ends.filter((e) => e.success).length / n - shown), t).toBeLessThan(0.035);
    }
  });

  it('pay the extra crowns a nose for treasure was promised, on searches only and once however many noses', () => {
    const nose = knight('a', 60, ['good-nose']), plain = preview('griffin', [knight('b', 60)]).reward, shown = preview('griffin', [nose]).reward;
    expect(plain).toEqual(rewardFor('griffin'));
    expect(shown[0]).toEqual({ kind: 'coins', amount: 65 });
    expect(shown.slice(1)).toEqual(plain.slice(1));
    expect(preview('griffin', [nose, knight('b', 60, ['good-nose'])]).reward).toEqual(shown);
    const { state, home } = ending('griffin', [nose], true);
    expect([home.reward, state.purse.coins]).toEqual([shown, 65]);
    expect(ending('griffin', [nose], false).home.reward).toEqual([]);
    expect(preview('hedge', [nose]).reward).toEqual(rewardFor('hedge'));
  });

  it('take a week longer with the map upside down, as shown before they leave', () => {
    const lost = knight('a', 60, ['no-direction']), { weeks } = questDef('griffin'), seen = preview('griffin', [lost, knight('b', 60)]);
    expect([seen.weeksAway.length, seen.backWeek]).toEqual([weeks + 1, 1 + weeks + 1]);
    expect(ending('griffin', [lost], true).state.week).toBe(seen.backWeek);
  });

  it('show each knight their own time in the infirmary, and keep to it', () => {
    const party = [knight('thick', 40, ['thick-skull']), knight('plain', 39), knight('glass', 38, ['glass-jaw'])], { hurt: usual } = questDef('hedge');
    const seen = preview('hedge', party), { state } = ending('hedge', party, false);
    expect(seen.hurts).toEqual([{ knightId: 'thick', weeks: usual - 1 }, { knightId: 'plain', weeks: usual }, { knightId: 'glass', weeks: usual + 1 }]);
    expect(seen.hurtWeeks).toBe(usual + 1);
    for (const { knightId, weeks } of seen.hurts) expect(questWhereabouts(state, knightId)).toEqual({ at: 'hurt', weeks });
  });

  it('and the house agree on who is hurt, whoever mends them and however they were hurt', () => {
    let seen = 0;
    for (const seed of seeds(30)) {
      const h = hurt(house({ torra: ['thick-skull', 'geese'], pip: ['glass-jaw'], aldous: ['healing-hands'] }, seed), 'pip', 3, 'the stairs');
      const sent = sendOnQuest({ house: h, quests: { ...board('hedge', seed) } }, 'q', ['torra', 'cael']);
      if (!sent.ok) throw new Error(sent.message);
      let { game } = sent;
      for (let i = 0; i < 7; i++) {
        game = endWeek(game, [questsStep()]);
        expect(game.quests.hurt).toEqual(game.house.hurt);
        if (whereabouts(game.house, 'torra').at === 'hurt') seen++;
      }
    }
    expect(seen).toBeGreaterThan(5);
  });
});
