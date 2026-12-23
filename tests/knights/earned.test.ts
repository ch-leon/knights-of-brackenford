// Names the knights earn (src/knights/people/earned.ts, src/knights/house/naming.ts): what earns one, asking the player, and whether it sticks.
import { describe, expect, it } from 'vitest';
import { answerName, applyResult, endWeek, hire, hurt, knightIn, letGo, nameOffers, newHouse, questsStep, sendOnQuest, type CompetitionResult, type HouseState, type Outcome } from '../../src/knights/house';
import { EARNED_NAMES, knownAs, makeRecruit, type EarnedNameId } from '../../src/knights/people';
import { CHECKS, gameFrom, newGame, saveOf, SCREENS } from '../../src/knights/game';
import { comfortProblems } from '../../src/knights/ui/rules';
import { NAMES_CSS } from '../../src/knights/ui/screens/names';
import { BYNAMES } from '../../src/knights/people/names';
import { questDef, startQuests, type QuestState } from '../../src/knights/quests';
import { COMPETITION_NUMBERS, enter, rideOut, rivalHouses, settle, type CompetitionId } from '../../src/knights/tourney';
import { playNames } from './nameBots';

const start = (): HouseState => newHouse({ seed: 7, name: 'Brackenford', colours: 'lastlight-teal' });
const ok = (o: Outcome): HouseState => { if (!o.ok) throw new Error(o.message); return o.house; };
const why = (o: Outcome): string => { if (o.ok) throw new Error('That was allowed'); return o.message; };
/** A competition finished `n`th. Each needs its own number, as each is only paid once. */
const finish = (h: HouseState, competition: CompetitionId, place: number, n = 0, id = 'pip'): HouseState => applyResult(h, {
  id: `${competition}-${n}`, competition, week: 1, crowns: 0, renown: 0, xp: {}, hurts: [], record: { [id]: { ridden: 1, won: place === 1 ? 1 : 0, unhorsings: 0 } }, finishes: [{ knightId: id, place }],
} satisfies CompetitionResult);
const offered = (h: HouseState): string[] => nameOffers(h).map((o) => `${o.knightId}: ${o.name}`);
const said = (h: HouseState): string[] => h.diary.lines.filter((l) => l.what === 'name').map((l) => l.text);

describe('the names', () => {
  it('are about thirty, all different, and none is one a stranger could turn up with', () => {
    const names = EARNED_NAMES.map((n) => n.name);
    expect(names.length).toBeGreaterThanOrEqual(30);
    expect(new Set(names).size).toBe(names.length);
    expect(new Set(EARNED_NAMES.map((n) => n.id)).size).toBe(names.length);
    expect(names.filter((n) => (BYNAMES as readonly string[]).includes(n))).toEqual([]);
  });

  it('read properly after a knight, and say what they were for', () => {
    for (const n of EARNED_NAMES) {
      expect(n.name).toMatch(/^(the|of) /);
      expect(n.because).toMatch(/^\{name\} .+\.$/);
      expect(n.because).not.toMatch(/\b(he|she|his|her|him|hers|himself|herself)\b/i);
      expect(n.times).toBeGreaterThan(0);
    }
  });

  it('are all within reach, a few a season', () => {
    // Nobody swears these bots an oath: oaths.test.ts earns those two in the whole game.
    // The rarest name comes to about one house in eleven, so 30 houses missed one whenever the calendar changed.
    const all = Array.from({ length: 80 }, (_, i) => playNames(i * 7919 + 1, 6)), seen = new Set(all.flat().map((o) => o.id));
    expect(EARNED_NAMES.filter((n) => !n.deeds.some((d) => d.startsWith('oath-'))).map((n) => n.id).filter((id) => !seen.has(id))).toEqual([]);
    const aSeason = all.flat().length / (all.length * 6);
    expect(aSeason).toBeGreaterThan(2);
    expect(aSeason).toBeLessThan(12);
  }, 120_000);
});

describe('earning one', () => {
  it('takes two defeats by the Masked Stranger, and says so in the diary once', () => {
    const once = finish(start(), 'stranger', 2, 1);
    expect(offered(once)).toEqual([]);
    const twice = finish(once, 'stranger', 2, 2);
    expect(offered(twice)).toEqual(["pip: the Baker's Apprentice"]);
    expect(said(twice)).toEqual([expect.stringMatching(/^Pip lost to the Masked Stranger twice/)]);
    expect(said(finish(twice, 'stranger', 2, 3))).toHaveLength(1);
    // The same result handed in again counts for nothing.
    expect(finish(once, 'stranger', 2, 1)).toBe(once);
  });

  it('reads the real competitions: holding the bridge against all five is Unbudged, and falling short is not', () => {
    const h = start(), torra = { ...knightIn(h, 'torra')!, house: h.colours }, rivals = rivalHouses(7, 1, h.colours), seen = new Set<boolean>();
    for (let seed = 1; seed < 200 && seen.size < 2; seed++) {
      const entry = enter({ id: `s1-w1-bridge-${seed}`, competition: 'bridge', season: 1, week: 1, seed }, { house: h.colours, crowns: 400, renown: 0 }, [{ ...torra, stats: { ...torra.stats, strength: 80, melee: 80, defense: 80 } }], rivals);
      if (!entry.ok) throw new Error(entry.message);
      const result = settle(rideOut(entry.competition)), held = result.record['torra']!.won === COMPETITION_NUMBERS.bridge.riders - 1;
      expect(offered(applyResult(h, result))).toEqual(held ? ['torra: the Unbudged'] : []);
      seen.add(held);
    }
    expect(seen.size).toBe(2);
  });

  it('counts quests for everyone who went, whichever way they went', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed < 400 && seen.size < 2; seed++) {
      let game: { house: HouseState; quests: QuestState } = { house: { ...start(), crowns: 9999 }, quests: startQuests(seed) };
      const offer = game.quests.offers.find((o) => o.questId === 'siege');
      if (!offer) continue;
      const sent = sendOnQuest(game, offer.id, ['torra', 'aldous']);
      if (!sent.ok) throw new Error(sent.message);
      game = sent.game;
      for (let i = 0; i < questDef('siege').weeks; i++) game = endWeek(game, [questsStep()]);
      const deeds = knightIn(game.house, 'torra')!.deeds, failed = Boolean(deeds?.['failed:siege']);
      expect(deeds).toEqual(failed ? { 'failed:siege': 1, 'failed-quest': 1, hurt: 1 } : { 'did:siege': 1 });
      expect(knightIn(game.house, 'aldous')!.deeds).toEqual(deeds);
      expect(offered(game.house)).toEqual(failed ? ['torra: the Wardrobed', 'aldous: the Wardrobed'] : []);
      seen.add(String(failed));
    }
    expect(seen.size).toBe(2);
  });

  it('counts jousts off the record, hurts from anywhere, and weeks without wages', () => {
    const won = applyResult(start(), { id: 'x', week: 1, crowns: 0, renown: 0, xp: {}, hurts: [], record: { cael: { ridden: 40, won: 40, unhorsings: 0 } } });
    expect(offered(won)).toEqual(['cael: the Tiresome']);
    expect(offered([1, 2, 3, 4, 5].reduce((h) => hurt(h, 'pip', 1, 'a goose'), start()))).toEqual(['pip: of the Usual Bed']);
    let broke: HouseState = { ...start(), crowns: 0 };
    for (let i = 0; i < 4; i++) broke = endWeek({ house: broke }).house;
    expect(offered(broke)).toEqual(['torra', 'cael', 'pip', 'aldous'].map((id) => `${id}: the Still Waiting`));
  });
});

describe('whether it sticks', () => {
  const earned = (h: HouseState = start(), id = 'pip'): HouseState => finish(h, 'bridge', 1, h.applied.length, id);
  const answer = (h: HouseState, sticks: boolean, name: EarnedNameId = 'unbudged', id = 'pip'): HouseState => ok(answerName(h, id, name, sticks));

  it('is up to the player: yes changes what they are known as', () => {
    const h = answer(earned(), true);
    expect(knownAs(knightIn(h, 'pip')!)).toBe('Pip the Unbudged');
    expect(said(h).pop()).toBe('It has stuck: Pip the Unbudged');
    expect(nameOffers(h)).toEqual([]);
  });

  it('no means no, for good', () => {
    const h = answer(earned(), false);
    expect(knownAs(knightIn(h, 'pip')!)).toBe('Pip');
    expect(nameOffers(earned(h))).toEqual([]);
    expect(why(answerName(h, 'pip', 'unbudged', true))).toContain('Nobody is calling them that');
  });

  it('waits as long as it takes, through a save', () => {
    let h = JSON.parse(JSON.stringify(earned())) as HouseState;
    for (let i = 0; i < 15; i++) h = endWeek({ house: h }).house;
    expect(offered(h)).toContain('pip: the Unbudged');
  });

  it('asks about one name at a time, and says which one it would replace', () => {
    const both = finish(earned(), 'grand', 1, 9);
    expect(offered(both)).toEqual(['pip: of the Many Goats']);
    expect(nameOffers(answer(both, true, 'goats'))).toMatchObject([{ knightId: 'pip', id: 'unbudged', instead: 'of the Many Goats' }]);
  });

  it('can replace the name a hired knight turned up with', () => {
    const r = makeRecruit(11, { tier: 'prospect' }), h = earned(ok(hire({ ...start(), crowns: 9999 }, r)), r.id);
    expect(nameOffers(h)).toMatchObject([{ knightId: r.id, instead: r.byname }]);
    expect(knightIn(answer(h, true, 'unbudged', r.id), r.id)!.byname).toBe('the Unbudged');
  });

  it('never gives two knights in one house the same name, until the first has left', () => {
    const h = answer(earned(earned(), 'torra'), true);
    expect(nameOffers(h)).toEqual([]);
    expect(why(answerName(h, 'torra', 'unbudged', true))).toContain('Nobody');
    expect(offered(ok(letGo(h, 'pip')))).toEqual(['torra: the Unbudged']);
  });

  it('refuses names nobody has earned, and knights who live elsewhere', () => {
    expect(why(answerName(start(), 'pip', 'goats', true))).toContain('Nobody is calling them that');
    expect(why(answerName(start(), 'bram', 'goats', true))).toContain('your own house');
  });
});

describe('in the house game', () => {
  const screen = SCREENS.find((s) => s.id === 'names')!, game = newGame({ seed: 7, name: 'Brackenford', colours: 'lastlight-teal' });

  it('has a button only while a name is waiting', () => {
    expect(screen.when!(game)).toBe(false);
    const waiting = { ...game, house: finish(game.house, 'bridge', 1) };
    expect(screen.when!(waiting)).toBe(true);
    expect(screen.when!({ ...waiting, house: ok(answerName(waiting.house, 'pip', 'unbudged', false)) })).toBe(false);
  });

  it('is comfortable on a phone', () => expect(comfortProblems(NAMES_CSS)).toEqual([]));

  it('opens a house saved before there were names, and starts counting', () => {
    const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>, { house } = sections as unknown as { house: HouseState };
    expect(house.knights.every((k) => !('deeds' in k) && !('namesAnswered' in k))).toBe(true);
    expect(CHECKS['house']!(house)).toBeNull();
    const back = finish(gameFrom(sections)!.house, 'bridge', 1);
    expect(knightIn(ok(answerName(back, 'pip', 'unbudged', true)), 'pip')).toMatchObject({ byname: 'the Unbudged', namesAnswered: ['unbudged'] });
  });
});
