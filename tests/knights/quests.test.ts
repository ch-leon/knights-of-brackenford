// The quest rules (src/knights/quests): offers, odds, being away, coming home, and the words.
import { describe, expect, it, vi } from 'vitest';
import { GEAR_IDS, STAT_IDS, STAT_NAMES, type KnightId } from '../../src/art/knights/roster';
import {
  atHome, chanceFor, costOfAbsence, endWeek, fitOf, isTourneyWeek, nameList, nextTourney, nextWeek, previewQuest, QUEST_IDS, QUEST_KINDS, QUEST_NUMBERS, QUEST_TUNING,
  questDef, QUESTS, reasonFor, rewardFor, sendQuest, startQuests, tellStory, tourneyTakings, whereabouts, type News, type QuestId, type QuestKnight, type QuestState,
} from '../../src/knights/quests';
import { NAMED_TRAITS } from '../../src/knights/house';
import { questLabRequested } from '../../src/labs/knights/route';
import { HOUSE as LAB_HOUSE, hashFor, nextSeed, seedFromHash, togglePick } from '../../src/labs/knights/quests/state';
import { rewardText } from '../../src/labs/knights/quests/words';
import { HOUSE, playSeason, survey, YARDSTICK } from './questBots';

const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
const knight = (id: string, stat: number): QuestKnight => ({ id, name: id, stats: { strength: stat, speed: stat, defense: stat, melee: stat, archery: stat, piety: stat } });
/** A board with one quest on it, open for its usual time. */
const board = (questId: QuestId, seed = 1): QuestState => ({ ...startQuests(seed), offers: [{ id: 'q', questId, since: 1, lastWeek: questDef(questId).open }] });
function send(state: QuestState, ids: readonly string[], house: readonly QuestKnight[] = HOUSE, offerId = 'q'): QuestState {
  const sent = sendQuest(state, house, offerId, ids);
  if (!sent.ok) throw new Error(sent.message);
  return sent.state;
}
type Returned = Extract<News, { kind: 'returned' }>;
/** Send them and turn the weeks until they are home. */
function seeOut(questId: QuestId, seed: number, ids: readonly string[], house = HOUSE): { state: QuestState; home: Returned } {
  let state = send(board(questId, seed), ids, house);
  while (state.out.length) state = nextWeek(state);
  return { state, home: state.news.find((n): n is Returned => n.kind === 'returned')! };
}
function ending(questId: QuestId, success: boolean, ids: readonly string[]): ReturnType<typeof seeOut> {
  for (const seed of seeds(200)) { const end = seeOut(questId, seed, ids); if (end.home.success === success) return end; }
  throw new Error('No such ending in 200 seeds');
}

describe('the quest board', () => {
  it('opens with quests of different kinds', () => {
    for (const seed of seeds(50)) {
      const { offers } = startQuests(seed);
      expect(offers).toHaveLength(QUEST_TUNING.board.opening);
      expect(new Set(offers.map((o) => QUESTS[o.questId].kind)).size).toBe(offers.length);
    }
  });

  it('keeps bringing new ones, never the same one twice at once, never too many and never none', () => {
    const seen = new Set<QuestId>(), sources = new Set<string>();
    for (const seed of seeds(40)) {
      let state = startQuests(seed);
      for (let w = 0; w < 30; w++) {
        const ids = state.offers.map((o) => o.questId);
        expect(ids.length).toBeGreaterThan(0); expect(ids.length).toBeLessThanOrEqual(QUEST_TUNING.board.most);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) { seen.add(id); sources.add(QUESTS[id].source); }
        state = nextWeek(state);
      }
    }
    expect([...seen].sort()).toEqual([...QUEST_IDS].sort());
    expect([...sources].sort()).toEqual(['event', 'liege', 'villager']);
  });

  it('never runs dry, even for a house that takes everything it can', () => {
    let posted = 0;
    for (const seed of seeds(40)) {
      let state = startQuests(seed);
      for (let w = 0; w < 60; w++) {
        for (const o of state.offers) {
          const home = atHome(state, HOUSE).map((k) => k.id), sent = sendQuest(state, HOUSE, o.id, home.slice(0, questDef(o.questId).party[0]));
          if (sent.ok) state = sent.state;
        }
        state = nextWeek(state);
        expect(state.offers.length).toBeGreaterThan(0);
        posted += state.news.filter((n) => n.kind === 'arrived').length;
      }
    }
    expect(posted / (40 * 60)).toBeGreaterThan(0.8);
  });

  it('takes an offer down after its last week, says so, and rests it before it comes back', () => {
    for (const id of ['griffin', 'geese'] as const) {
      let state = board(id);
      const { open } = questDef(id);
      for (let w = 1; w < open; w++) { state = nextWeek(state); expect(state.offers.some((o) => o.id === 'q')).toBe(true); }
      state = nextWeek(state);
      expect(state.offers.some((o) => o.id === 'q')).toBe(false);
      expect(state.news).toContainEqual({ kind: 'lapsed', questId: id });
      for (let w = 0; w < QUEST_TUNING.board.restMissed - 1; w++) { state = nextWeek(state); expect(state.offers.some((o) => o.questId === id)).toBe(false); }
    }
  });

  it('refuses an offer that has gone', () => {
    let state = board('geese');
    for (let w = 0; w < questDef('geese').open; w++) state = nextWeek(state);
    expect(sendQuest(state, HOUSE, 'q', ['torra', 'aldous'])).toMatchObject({ ok: false, reason: 'not-offered' });
  });
});

describe('the odds', () => {
  it('shows an even chance at the target, and more for a better knight', () => {
    for (const id of QUEST_IDS) {
      const { target, party: [fewest] } = questDef(id), team = (stat: number): QuestKnight[] => seeds(fewest).map((n) => knight(`k${n}`, stat));
      expect(chanceFor(id, team(target))).toBe(0.5);
      expect(chanceFor(id, team(target + 10))).toBeGreaterThan(chanceFor(id, team(target)));
      expect(chanceFor(id, team(100))).toBe(QUEST_TUNING.odds.max);
      expect(chanceFor(id, team(0))).toBe(QUEST_TUNING.odds.min);
    }
  });

  it('is helped by an extra pair of hands, but less than by the first', () => {
    const one = chanceFor('shoes', [HOUSE[1]!]), two = chanceFor('shoes', [HOUSE[1]!, HOUSE[0]!]);
    expect(two).toBeGreaterThan(one);
    expect(two - one).toBeLessThan(0.25);
  });

  it('is honest: the chance shown is how often they come home happy', () => {
    for (const [id, party] of [['champion', ['torra']], ['serpent', ['cael']], ['toe', ['pip']], ['geese', ['pip', 'iri']]] as const) {
      const shown = previewQuest(board(id), HOUSE, 'q', party);
      if (!shown.ok) throw new Error(shown.message);
      const n = 3000, won = seeds(n).filter((s) => seeOut(id, s, party).home.success).length / n;
      expect(Math.abs(won - shown.preview.chance), id).toBeLessThan(0.035);
      expect(seeOut(id, 5, party).home.chance).toBe(shown.preview.chance);
    }
  });

  it('throws the same dice whoever goes, so a better party never does worse on the same seed', () => {
    for (const seed of seeds(200)) if (seeOut('griffin', seed, ['bram']).home.success) expect(seeOut('griffin', seed, ['cael']).home.success).toBe(true);
  });

  it('gives a reason from the knight\'s own stats, for and against', () => {
    const [cael, bram] = [HOUSE.find((k) => k.id === 'cael')!, HOUSE.find((k) => k.id === 'bram')!];
    expect(reasonFor('serpent', cael)).toMatchObject({ fit: 'ideal', stat: 'archery', value: 70 });
    expect(reasonFor('serpent', bram)).toMatchObject({ fit: 'poor', stat: 'archery', value: 15 });
    for (const id of QUEST_IDS) for (const k of HOUSE) {
      const r = reasonFor(id, k);
      expect(r.text).toBe(`${STAT_NAMES[r.stat]} ${k.stats[r.stat]}. ${QUESTS[id].why[r.stat]}`);
      expect(fitOf(id, k)).toBe(r.fit);
    }
  });

  it('gives most knights something they are good at, and every quest somebody for it', () => {
    for (const id of QUEST_IDS) expect(HOUSE.some((k) => ['ideal', 'good'].includes(fitOf(id, k))), id).toBe(true);
    // Pip is still a squire.
    for (const k of HOUSE) if (k.id !== 'pip') expect(QUEST_IDS.some((id) => ['ideal', 'good'].includes(fitOf(id, k))), k.name).toBe(true);
  });
});

describe('who can go', () => {
  it('holds each quest to its party size', () => {
    const state = board('duke');
    expect(previewQuest(state, HOUSE, 'q', [])).toMatchObject({ ok: false, reason: 'too-few' });
    expect(previewQuest(state, HOUSE, 'q', ['torra', 'bram'])).toMatchObject({ ok: false, reason: 'too-few' });
    expect(previewQuest(state, HOUSE, 'q', ['torra', 'bram', 'iri', 'aldous']).ok).toBe(true);
    expect(previewQuest(state, HOUSE, 'q', ['torra', 'bram', 'iri', 'aldous', 'pip'])).toMatchObject({ ok: false, reason: 'too-many' });
    expect(previewQuest(state, HOUSE, 'q', ['torra', 'bram', 'nobody'])).toMatchObject({ ok: false, reason: 'unknown-knight' });
    expect(previewQuest(state, HOUSE, 'q', ['torra', 'torra', 'torra'])).toMatchObject({ ok: false });
  });

  it('changes nothing until they are sent, and then leaves the old state alone', () => {
    const state = board('griffin'), was = JSON.stringify(state);
    previewQuest(state, HOUSE, 'q', ['cael']);
    const after = send(state, ['cael']);
    expect(JSON.stringify(state)).toBe(was);
    expect(after.offers).toHaveLength(0);
  });
});

describe('being away', () => {
  it('counts the weeks down, and keeps them off other quests until the week they are back', () => {
    let state = send({ ...board('siege'), offers: [...board('siege').offers, { id: 'other', questId: 'griffin', since: 1, lastWeek: 99 }] }, ['torra', 'bram']);
    const { weeks } = questDef('siege');
    for (let w = 0; w < weeks; w++) {
      expect(whereabouts(state, 'bram')).toEqual({ at: 'away', questId: 'siege', weeks: weeks - w });
      expect(atHome(state, HOUSE).map((k) => k.id)).not.toContain('torra');
      expect(sendQuest(state, HOUSE, 'other', ['bram'])).toMatchObject({ ok: false, reason: 'busy' });
      expect(state.news.some((n) => n.kind === 'returned')).toBe(false);
      state = nextWeek(state);
    }
    expect(state.out).toHaveLength(0);
    expect(whereabouts(state, 'bram').at).not.toBe('away');
  });

  it('means missing the tourney, and shows what that costs first', () => {
    const week = nextTourney(1), stay = board('siege');
    const seen = previewQuest(stay, HOUSE, 'q', ['torra', 'bram']);
    if (!seen.ok) throw new Error(seen.message);
    const cost = costOfAbsence(seen.preview.party, seen.preview.weeksAway);
    expect(cost.tourneys).toEqual([week]);
    let home = stay, away = send(stay, ['torra', 'bram']);
    for (let w = 1; w <= week; w++) { home = endWeek(home, HOUSE); away = endWeek(away, HOUSE); }
    const rode = away.news.find((n) => n.kind === 'tourney')!;
    expect(rode).toMatchObject({ week, missed: ['Torra', 'Bram'] });
    expect(home.purse.coins - away.purse.coins).toBe(cost.coins);
    expect(home.purse.renown - away.purse.renown).toBe(cost.renown);
    expect(cost.coins).toBeGreaterThan(0);
  });

  it('costs nothing between tourneys, so timing matters', () => {
    expect(isTourneyWeek(QUEST_TUNING.tourney.every)).toBe(true);
    expect(costOfAbsence(HOUSE, [1, 2])).toEqual({ tourneys: [], coins: 0, renown: 0 });
    for (const k of HOUSE) expect(tourneyTakings(k).coins).toBeGreaterThan(0);
  });
});

describe('coming home', () => {
  it('pays exactly what was promised, once, and nobody is hurt', () => {
    for (const id of ['griffin', 'siege', 'escort', 'matchmaker', 'hedge'] as const) {
      const party = id === 'siege' ? ['torra', 'aldous'] : ['iri'], { state, home } = ending(id, true, party), { pay } = questDef(id);
      expect(home.reward).toEqual(rewardFor(id));
      expect(state.purse).toMatchObject({ coins: pay.coins, renown: pay.renown, land: pay.land, knights: pay.knight });
      expect(state.purse.gear).toEqual(pay.gear ? [QUESTS[id].gear] : []);
      expect(state.purse.patrons).toEqual(pay.patron ? [QUESTS[id].patron] : []);
      expect(state.hurt).toEqual({});
      expect(home.story).toBe(tellStory(id, true, home.party.map((k) => k.name)));
    }
  });

  it('sends a failure home hurt and empty-handed, and they mend', () => {
    for (const id of ['griffin', 'siege', 'escort', 'hedge'] as const) {
      const party = id === 'siege' ? ['torra', 'aldous'] : ['iri'], end = ending(id, false, party), { hurt } = questDef(id);
      let { state } = end;
      expect(end.home).toMatchObject({ reward: [], hurtWeeks: hurt });
      expect(state.purse).toEqual(startQuests(1).purse);
      for (let w = 0; w < hurt; w++) {
        for (const k of party) expect(whereabouts(state, k)).toEqual({ at: 'hurt', weeks: hurt - w });
        expect(atHome(state, HOUSE)).toHaveLength(HOUSE.length - party.length);
        state = nextWeek(state);
      }
      for (const k of party) expect(whereabouts(state, k)).toEqual({ at: 'home' });
      expect(state.hurt).toEqual({});
    }
  });

  it('never hurts for nothing: every kind has some danger, and nobody is ever lost', () => {
    for (const id of QUEST_IDS) expect(questDef(id).hurt).toBeGreaterThan(0);
    for (const seed of seeds(20)) {
      let { state } = playSeason(seed, QUEST_KINDS);
      for (let w = 0; w < 12; w++) state = nextWeek(state);
      expect(atHome(state, HOUSE)).toHaveLength(HOUSE.length);
    }
  });
});

describe('one seed, one story', () => {
  it('plays a season out identically', () => {
    for (const seed of seeds(10)) expect(playSeason(seed, QUEST_KINDS)).toEqual(playSeason(seed, QUEST_KINDS));
    expect(new Set(seeds(30).map((s) => JSON.stringify(startQuests(s).offers))).size).toBeGreaterThan(20);
  });

  it('survives being written down and read back', () => {
    let live = send(board('siege', 7), ['torra', 'bram']);
    let saved = JSON.parse(JSON.stringify(live)) as QuestState;
    for (let w = 0; w < 12; w++) { live = endWeek(live, HOUSE); saved = JSON.parse(JSON.stringify(endWeek(saved, HOUSE))) as QuestState; }
    expect(saved).toEqual(live);
  });

  it('never touches Math.random, and refuses a seed that is not a whole number', () => {
    const spy = vi.spyOn(Math, 'random');
    playSeason(3, QUEST_KINDS);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
    expect(() => startQuests(1.5)).toThrow();
  });
});

describe('the words', () => {
  it('has at least 16 quests, four or more of each kind', () => {
    expect(QUEST_IDS.length).toBeGreaterThanOrEqual(16);
    for (const kind of QUEST_KINDS) expect(QUEST_IDS.filter((id) => QUESTS[id].kind === kind).length, kind).toBeGreaterThanOrEqual(4);
    expect(new Set(QUEST_IDS.map((id) => QUESTS[id].title)).size).toBe(QUEST_IDS.length);
  });

  it.each(QUEST_IDS)('%s has complete text that any knight can be dropped into', (id) => {
    const q = QUESTS[id], n = QUEST_NUMBERS[id], { pay, party: [fewest, most] } = questDef(id);
    expect(q.title.length).toBeGreaterThan(5); expect(q.title.length).toBeLessThanOrEqual(36);
    expect(q.pitch.length).toBeGreaterThan(60); expect(q.pitch.length).toBeLessThanOrEqual(190);
    for (const story of [q.success, q.failure]) {
      expect(story.length).toBeGreaterThan(80); expect(story.length).toBeLessThanOrEqual(260);
      expect(story).toMatch(/\{(party|lead)\}/);
      // One knight or four, the grammar has to hold.
      expect(story).not.toMatch(/\{(party|lead)\} (was|were|is|are|has|have|does|do)\b/);
    }
    // `{lead}` alone would leave out whoever else went.
    if (most > 1) expect(q.success + q.failure).not.toContain('{lead}');
    for (const text of [q.title, q.pitch, q.success, q.failure, ...Object.values(q.why)]) expect(text).not.toMatch(/[—–]|\bundefined\b|  /);
    for (const names of [['Torra'], ['Torra', 'Bram'], ['Torra', 'Bram', 'Cael']]) for (const won of [true, false]) {
      const told = tellStory(id, won, names);
      expect(told).not.toMatch(/[{}]/); expect(told).toContain(most > 1 ? nameList(names) : names[0]);
    }
    // The stats it is scored on are the ones it explains, and they add up.
    expect(Object.keys(q.why).sort()).toEqual(Object.keys(n.stats).sort());
    for (const stat of Object.keys(n.stats)) expect(STAT_IDS).toContain(stat);
    expect(Object.values(n.stats).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(fewest).toBeGreaterThanOrEqual(1); expect(most).toBeGreaterThanOrEqual(fewest);
    // What it pays has a name, and what has a name is paid.
    expect('gear' in q).toBe(pay.gear > 0); expect('patron' in q).toBe(pay.patron > 0); expect('joins' in q).toBe(pay.knight > 0);
    if ('gear' in q) expect(GEAR_IDS).toContain(q.gear.like);
  });

  it('never says a knight died', () => {
    for (const id of QUEST_IDS) expect(QUESTS[id].failure).not.toMatch(/\b(died|dead|killed|slain|buried)\b/i);
  });
});

describe('each kind is worth taking and none is always best', () => {
  const found = survey(120);

  it('beats staying home for the tourneys, for a house that takes only that kind', () => {
    for (const kind of QUEST_KINDS) expect(found.gain[kind], kind).toBeGreaterThan(found.stayHome * 0.08);
  });

  it('pays best to mix them', () => {
    for (const kind of QUEST_KINDS) expect(found.gain.all, kind).toBeGreaterThan(found.gain[kind] * 1.5);
  });

  it('gives every kind boards where it is the best pick, and no kind all of them', () => {
    for (const kind of QUEST_KINDS) {
      expect(found.bestTotal[kind], kind).toBeGreaterThan(0.1); expect(found.bestTotal[kind], kind).toBeLessThan(0.8);
      expect(found.bestPerWeek[kind], kind).toBeLessThan(0.8);
      expect(found.won[kind], kind).toBeGreaterThan(0.45); expect(found.won[kind], kind).toBeLessThan(0.9);
    }
  });

  it('does not hang on what the test thinks land, gear, patrons and renown are worth', () => {
    for (const change of [{ land: 120 }, { gear: 40 }, { patron: 75, knight: 110 }, { renown: 4 }, { renown: 8 }]) {
      const again = survey(25, { ...YARDSTICK, ...change });
      for (const kind of QUEST_KINDS) expect(again.gain[kind], `${kind} ${JSON.stringify(change)}`).toBeGreaterThan(0);
    }
  });

  it('pays each kind in its own way', () => {
    const pays = (kind: string, what: 'land' | 'gear' | 'patron' | 'knight'): boolean => QUEST_IDS.some((id) => QUESTS[id].kind === kind && questDef(id).pay[what] > 0);
    for (const kind of QUEST_KINDS) {
      expect(pays(kind, 'land')).toBe(kind === 'war'); expect(pays(kind, 'gear')).toBe(kind === 'search');
      expect(pays(kind, 'patron')).toBe(kind === 'court'); expect(pays(kind, 'knight')).toBe(kind === 'court');
    }
    // Monsters are the quickest way to a name.
    const fame = (kind: string): number => { const of = QUEST_IDS.filter((id) => QUESTS[id].kind === kind).map(questDef); return of.reduce((n, d) => n + d.pay.renown / (d.weeks * d.party[0]), 0) / of.length; };
    for (const kind of QUEST_KINDS) if (kind !== 'monster') expect(fame('monster')).toBeGreaterThan(fame(kind) * 2);
  });
});

describe('#questlab', () => {
  it('opens on its own address, with or without a seed, and never in a release build', () => {
    expect(questLabRequested('#questlab')).toBe(true); expect(questLabRequested('#questlab?seed=4')).toBe(true);
    expect(questLabRequested('#questlabs')).toBe(false); expect(questLabRequested('#joustlab')).toBe(false);
    vi.stubEnv('VITE_RELEASE', '1');
    expect(questLabRequested('#questlab')).toBe(false);
    vi.unstubAllEnvs();
  });

  it('carries the seed in the address and shrugs off a bad one', () => {
    expect(seedFromHash(hashFor(12), 5)).toBe(12);
    for (const bad of ['#questlab', '#questlab?seed=', '#questlab?seed=cat', '#questlab?seed=-3', '#questlab?seed=1.5']) expect(seedFromHash(bad, 5)).toBe(5);
    for (const s of seeds(50)) expect(seedFromHash(hashFor(nextSeed(s)), -1)).toBe(nextSeed(s));
  });

  it('swaps on a quest for one, and stops at the most who can go', () => {
    expect(togglePick(['torra'], 'bram', 1)).toEqual(['bram']); expect(togglePick(['torra'], 'torra', 1)).toEqual([]);
    expect(togglePick(['torra', 'bram'], 'iri', 2)).toEqual(['torra', 'bram']); expect(togglePick(['torra'], 'iri', 2)).toEqual(['torra', 'iri']);
  });

  it('has words for every reward, and the eight named knights', () => {
    for (const id of QUEST_IDS) for (const r of rewardFor(id)) expect(rewardText(r)).toMatch(/\w{3}/);
    expect(LAB_HOUSE.map(({ bond: _, ...k }) => k)).toEqual(HOUSE.map((k) => ({ ...k, traits: NAMED_TRAITS[k.id as KnightId] })));
    // Their traits must not leave a quest with nobody for it.
    for (const id of QUEST_IDS) expect(LAB_HOUSE.some((k) => ['ideal', 'good'].includes(fitOf(id, k))), id).toBe(true);
  });
});
