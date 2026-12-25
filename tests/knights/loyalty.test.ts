// Loyalty and ambition: only a fact moves it, every move has a line under "Why?", and older saves open with everybody settled.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CHECKS, enterCompetition, finish, gameFrom, isOver, leaveThemToIt, newGame, nextWeek, onThisWeek, putOnRecord, saveOf, sendParty, whyLoyal, type Desk, type Game,
} from '../../src/knights/game';
import { knightIn, NAMED_TRAITS, trainingRate, turnOf, type HouseKnight } from '../../src/knights/house';
import { afterFacts, AMBITION_IDS, AMBITIONS, granted, LEANINGS, LOYALTY, loyaltyWord, MOVES, NAMED_WANTS, wantOf, type AmbitionId, type Loyalty } from '../../src/knights/loyalty';
import { WEIGHTS, type Fact, type Party } from '../../src/knights/memory';
import { makeRecruit, ORDERS, trait } from '../../src/knights/people';
import { TOURNEY_TUNING } from '../../src/knights/tourney';
import { open } from '../../src/knights/ui/screens/knights';
import { StubNode, stubDocument } from '../ui/stubDom';
import { signedForGood } from './forGood';
import { PLANS, play } from './gameBots';

vi.mock('../../src/knights/ui/faces', () => ({ face: () => new StubNode('span'), statIcon: () => new StubNode('span'), crowns: (n: number) => new StubNode('span', String(n)) }));
vi.mock('../../src/knights/joust/canvas', () => ({ toCanvas: () => new StubNode('canvas') }));

const YOURS = 'lastlight-teal';
const start = (seed = 7): Game => signedForGood(newGame({ seed, name: 'Brackenford', colours: YOURS }));
const us = (...people: string[]): Party => ({ house: YOURS, people });
const get = (g: Game, id: string): HouseKnight => knightIn(g.house, id)!;
const having = (g: Game, id: string, change: Partial<HouseKnight>): Game => ({ ...g, house: { ...g.house, knights: g.house.knights.map((k) => (k.id === id ? { ...k, ...change } : k)) } });
const loyal = (g: Game, id: string, change: Partial<Loyalty>): Game => having(g, id, { loyalty: { ...get(g, id).loyalty, ...change } });
const unpaid = (...ids: string[]): Omit<Fact, 'turn'> => ({ what: 'unpaid', by: us(), to: us(...ids), weight: WEIGHTS.unpaid });
const skipTo = (game: Game, week: number): Game => { let g = game; while (g.house.week !== week) g = nextWeek(g); return g; };
function ride(game: Game, competition: string, ids: string[]): Game {
  const done = enterCompetition(game, onThisWeek(game).find((o) => o.competition === competition)!.id, ids);
  if (!done.ok) throw new Error(done.message);
  let g = done.game;
  while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
  return finish(g).game;
}
/** The lines under "Why?", oldest first, added up from where they started. */
const addedUp = (g: Game, k: HouseKnight): number => afterFacts({ ...k.loyalty, now: k.loyalty.from }, k.id, g.memory.facts, YOURS).now;

describe('the five words', () => {
  it('start where the spec says', () => {
    expect([0, 19, 20, 39, 40, 59, 60, 79, 80, 100].map(loyaltyWord)).toEqual(['leaving', 'leaving', 'restless', 'restless', 'content', 'content', 'loyal', 'loyal', 'devoted', 'devoted']);
  });
  it('make somebody Restless train a quarter slower, and nobody else', () => {
    const g = start(), rate = trainingRate(g.house, 'torra');
    expect(trainingRate(loyal(g, 'torra', { now: LOYALTY.from.content }).house, 'torra')).toBe(rate);
    for (const now of [0, LOYALTY.from.content - 1]) expect(trainingRate(loyal(g, 'torra', { now }).house, 'torra')).toBe(rate * 0.75);
  });
});

describe('what they want', () => {
  it('is one thing, the same every time, and never something this version cannot grant', () => {
    const seen = new Set<AmbitionId>();
    for (let seed = 1; seed <= 300; seed++) {
      const r = makeRecruit(seed), want = wantOf(r, r.seed);
      expect(wantOf(r, r.seed)).toBe(want); expect(LEANINGS[want].ready).toBe(true);
      expect(LEANINGS[want].not?.some((t) => r.traits.includes(t)) ?? false).toBe(false);
      seen.add(want);
    }
    expect([...seen].sort()).toEqual(AMBITION_IDS.filter((id) => LEANINGS[id].ready).sort());
  });
  it('leans on traits, class and age', () => {
    const share = (k: Partial<Parameters<typeof wantOf>[0]>, want: AmbitionId): number => Array.from({ length: 400 }, (_, i) => wantOf({ id: `r${i}`, order: 'Squire', traits: [], age: 32, ...k }, i)).filter((w) => w === want).length;
    expect(share({ traits: ['show-off'] }, 'name')).toBeGreaterThan(share({}, 'name') * 1.3);
    expect(share({ order: 'Crusader' }, 'glory')).toBeGreaterThan(share({}, 'glory') * 1.3);
    expect(share({ age: 50 }, 'money')).toBeGreaterThan(share({}, 'money') * 1.3);
    expect(share({ traits: ['lone-wolf'] }, 'company')).toBe(0);
  });
  it('names only traits and classes there are, and suits the named knights', () => {
    for (const { likes, not = [], orders } of Object.values(LEANINGS)) { for (const t of [...likes, ...not]) expect(trait(t).id).toBe(t); for (const o of orders) expect(ORDERS).toContain(o); }
    for (const [id, want] of Object.entries(NAMED_WANTS)) { expect(LEANINGS[want].ready).toBe(true); expect(LEANINGS[want].not?.some((t) => NAMED_TRAITS[id as keyof typeof NAMED_TRAITS].includes(t)) ?? false, id).toBe(false); }
    expect(get(start(), 'cael').loyalty).toMatchObject({ now: 60, from: 60, wants: 'glory' });
  });
  it('is something new each time, until there is nothing new left', () => {
    let k = get(start(), 'torra');
    const ready = AMBITION_IDS.filter((id) => LEANINGS[id].ready), got: AmbitionId[] = [];
    for (let turn = 1; turn <= ready.length; turn++) { got.push(k.loyalty.wants); k = { ...k, loyalty: granted(k, 7, turn, []) }; }
    expect([...got].sort()).toEqual([...ready].sort());
    expect(k.loyalty.wants).not.toBe(got[got.length - 1]); expect(k.loyalty.had).toHaveLength(ready.length);
  });
});

describe('what moves it', () => {
  it('counts twice when it is about what they want most, and says so', () => {
    const g = putOnRecord(start(), [unpaid('torra', 'aldous')]);
    expect(get(g, 'torra').loyalty.now).toBe(55); expect(get(g, 'aldous').loyalty.now).toBe(50); expect(get(g, 'pip').loyalty.now).toBe(60);
    expect(whyLoyal(g, get(g, 'aldous'))).toEqual([{ text: "You didn't pay Aldous. Season 1, week 1.", points: -10, double: true }]);
  });
  it('pleases whoever rides in the Grand Tourney, win or lose, and hurts whoever was good enough and left out', () => {
    // Paid what he is worth, so that nothing else moves him.
    let g = having(skipTo(start(), 12), 'cael', { wage: 99 });
    g = { ...g, circuit: { ...g.circuit, points: { ...g.circuit.points, torra: 9999, cael: 9998 } }, house: { ...g.house, crowns: 900 } };
    const before = Object.fromEntries(g.house.knights.map((k) => [k.id, k.loyalty.now])), rode = ride(g, 'grand', ['torra']);
    expect(get(rode, 'torra').loyalty.now).toBe(before.torra! + 5);
    const over = nextWeek(rode), cael = get(over, 'cael');
    // Twice six for the thing he wants most, and then two for the season.
    expect(cael.loyalty.now).toBe(before.cael! - 12 + 2);
    expect(whyLoyal(over, cael)[0]).toMatchObject({ points: -12, double: true, text: 'You left Cael out of the Grand Tourney and sent Torra. Season 1, week 12.' });
  });
  it('minds being sent out Spent, to a competition or on a quest', () => {
    const g = start(), worn: Game = { ...g, legs: { tiredness: { torra: TOURNEY_TUNING.legs.from.spent } } }, rode = ride(worn, 'goose', ['torra']);
    expect(whyLoyal(rode, get(rode, 'torra'))).toEqual([{ text: 'You sent Torra out exhausted, to Trial by Joust. Season 1, week 1.', points: -5, double: false }]);
    expect(ride(g, 'goose', ['torra']).memory.facts).toEqual([]);
    const sent = sendParty({ ...worn, quests: { ...worn.quests, offers: [{ id: 'q0', questId: 'siege', since: 1, lastWeek: 9 }] } }, 'q0', ['torra', 'cael']);
    if (!sent.ok) throw new Error(sent.message);
    expect(get(sent.game, 'torra').loyalty.now).toBe(55); expect(get(sent.game, 'cael').loyalty.now).toBe(60);
    expect(whyLoyal(sent.game, get(sent.game, 'torra'))[0]!.text).toMatch(/^You sent Torra out exhausted, to “.+”\. Season/);
  });
  it('thanks whoever stayed all season, and not somebody who has just come', () => {
    let g = skipTo(start(), 12);
    g = having(g, 'pip', { joined: turnOf(g.house) - 3 });
    const next = nextWeek(g).memory.facts.find((f) => f.what === 'served')!;
    expect(next.by.people).toContain('torra'); expect(next.by.people).not.toContain('pip');
  });
  it('stays between 0 and 100, and says once in the news when somebody turns', () => {
    let g = loyal(start(), 'torra', { now: 42 });
    for (let i = 0; i < 12; i++) g = putOnRecord(g, [unpaid('torra')]);
    expect(get(g, 'torra').loyalty.now).toBe(0);
    expect(g.house.diary.lines.filter((l) => l.knightId === 'torra')).toHaveLength(2);
    expect(afterFacts({ ...get(g, 'torra').loyalty, now: 95 }, 'torra', [{ turn: 1, what: 'wish', by: us('torra'), to: us(), about: 'name', weight: 3 }], YOURS).now).toBe(100);
  });
  it('knows nothing of a secret, of another house, or of the time before', () => {
    const l = get(start(), 'torra').loyalty, fact: Fact = { turn: 1, ...unpaid('torra') };
    expect(afterFacts(l, 'torra', [{ ...fact, knows: [us('pip')] }], YOURS)).toBe(l);
    expect(afterFacts(l, 'torra', [{ ...fact, to: { house: 'dragon', people: ['torra'] } }], YOURS)).toBe(l);
    expect(afterFacts({ ...l, since: 2 }, 'torra', [fact], YOURS).now).toBe(l.now);
  });
  it('has a line in words for every kind that moves it', () => {
    for (const what of Object.keys(MOVES) as (keyof typeof MOVES)[]) {
      const row = MOVES[what]!, about = row.about ?? (what === 'wish' ? 'glory' : what === 'leftOut' || what === 'worseGear' ? 'quarterday' : what.startsWith('horse') ? 'Bramble' : undefined);
      const g = putOnRecord(start(), [{ what, by: row.who === 'by' ? us('torra') : us(), to: row.who === 'to' ? us('torra') : us(), ...(about ? { about } : {}), weight: 1 }]), [line] = whyLoyal(g, get(g, 'torra'));
      expect(line?.text, what).toContain('Torra'); expect(line!.text, what).not.toMatch(/undefined|\{|\s{2}/);
    }
  });
});

describe('getting what they want', () => {
  const week = (g: Game): Game => nextWeek(g);
  const got = (g: Game, id: string): AmbitionId[] => get(g, id).loyalty.had.map((h) => h.id);

  it('happens to whoever wins the Grand Tourney', () => {
    const g = loyal(skipTo(start(), 12), 'cael', { now: 50 }), won = week(putOnRecord(g, [{ what: 'won', by: us('cael'), to: us(), about: 'grand', weight: 3 }])), cael = get(won, 'cael');
    expect(got(won, 'cael')).toEqual(['glory']); expect(cael.loyalty.wants).not.toBe('glory');
    // Fifteen for getting it, ten for riding in it, and only two for the season, though he may want something else now.
    expect(whyLoyal(won, cael).filter((r) => r.points > 0).map((r) => r.points)).toEqual([15, 10, 2]);
    expect(won.house.lastWeek!.lines.some((l) => l.knightId === 'cael' && l.text.includes('won the Grand Tourney') && l.text.includes(AMBITIONS[cael.loyalty.wants].short))).toBe(true);
  });
  it('happens to whoever becomes the best paid, and not to one of two level', () => {
    const g = start(), most = Math.max(...g.house.knights.map((k) => k.wage));
    expect(got(week(having(g, 'aldous', { wage: most })), 'aldous')).toEqual([]);
    expect(got(week(having(g, 'aldous', { wage: most + 1 })), 'aldous')).toEqual(['money']);
  });
  it('happens to whoever goes by a name they earned, and not one they came with', () => {
    expect(got(week(having(start(), 'torra', { byname: 'the Unbudged' })), 'torra')).toEqual([]);
    expect(got(week(having(start(), 'torra', { byname: 'the Unbudged', namesAnswered: ['unbudged'] })), 'torra')).toEqual(['name']);
  });
  it('happens to whoever goes out beside a friend', () => {
    const friends = (g: Game): Game => having(having(g, 'pip', { bond: { with: 'aldous', feeling: 'friends', over: 'feast', since: 1 } }), 'aldous', { bond: { with: 'pip', feeling: 'friends', over: 'feast', since: 1 } });
    const g = { ...friends(start()), quests: { ...start().quests, offers: [{ id: 'q0', questId: 'siege' as const, since: 1, lastWeek: 9 }] } }, sent = sendParty(g, 'q0', ['pip', 'aldous']);
    if (!sent.ok) throw new Error(sent.message);
    expect(got(week(sent.game), 'pip')).toEqual(['company']);
    expect(got(week(g), 'pip')).toEqual([]);
  });
});

describe('over a long game', () => {
  it('every change has a line under "Why?", for everybody, whatever sort of house it is', () => {
    for (const plan of [PLANS.sensible, PLANS.plain, PLANS.spender]) for (const seed of [1, 7920]) {
      const { game } = play(seed, 4, plan);
      for (const k of game.house.knights) expect(addedUp(game, k), `${k.name}: ${whyLoyal(game, k).map((r) => r.text).join(' ')}`).toBe(k.loyalty.now);
    }
  });
});

describe('in the save', () => {
  const sections = (g: Game): Record<string, unknown> => JSON.parse(JSON.stringify(saveOf(g))).sections;
  it('comes back the same', () => {
    const { game } = play(1, 2, PLANS.sensible), saved = sections(game);
    expect(CHECKS.house!(saved.house)).toBeNull();
    expect(gameFrom(saved)!.house.knights.map((k) => k.loyalty)).toEqual(game.house.knights.map((k) => k.loyalty));
  });
  it('opens an older one with everybody at 55, wanting something, and nothing held against you', () => {
    const { game } = play(1, 2, PLANS.sensible), saved = sections(game), house = saved.house as { knights: Record<string, unknown>[] };
    for (const k of house.knights) delete k.loyalty;
    expect(CHECKS.house!(house)).toBeNull();
    const back = gameFrom(saved)!;
    for (const k of back.house.knights) { expect(k.loyalty).toMatchObject({ now: 55, from: 55, had: [] }); expect(LEANINGS[k.loyalty.wants].ready).toBe(true); expect(whyLoyal(back, k)).toEqual([]); }
    expect(gameFrom(saved)).toEqual(back);
  });
  it('refuses rubbish', () => {
    const { house } = start();
    for (const bad of [null, { now: 101 }, { now: 'high' }, { wants: 'a pony' }, { had: [{ id: 'glory' }] }]) {
      const loyalty = bad && { ...house.knights[0]!.loyalty, ...bad };
      expect(CHECKS.house!({ ...house, knights: [{ ...house.knights[0], loyalty }] }), JSON.stringify(bad)).not.toBeNull();
    }
  });
});

describe('Your knights', () => {
  beforeEach(() => { stubDocument(); });
  const page = (g: Game, id: string): StubNode => open({ game: () => g, say: () => {} } as unknown as Desk<Game>, id).node as unknown as StubNode;
  it('shows how loyal everybody is and what they want', () => {
    const g = loyal(start(), 'pip', { now: 30 });
    for (const k of g.house.knights) expect(page(g, k.id).textContent).toContain(`Wants most: ${AMBITIONS[k.loyalty.wants].short}`);
    const text = page(g, 'torra').textContent;
    expect(text).toContain('Restless'); expect(text).toContain('Loyal'); expect(text).not.toContain('It started at');
  });
  it('says why when the word is tapped, three reasons first and then the rest', () => {
    let g = start();
    for (let i = 0; i < 5; i++) g = nextWeek(putOnRecord(g, [unpaid('aldous')]));
    const all = whyLoyal(g, get(g, 'aldous')), node = page(g, 'aldous'), press = (words: string): void => node.all().find((n) => n.tagName.toLowerCase() === 'button' && n.textContent.includes(words))!.click();
    const lines = (): number => node.textContent.split('Season 1, week').length - 1;
    expect(all.length).toBeGreaterThan(3); expect(lines()).toBe(0);
    press('Why?'); expect(lines()).toBe(3); expect(node.textContent).toContain('It started at 60.'); expect(node.textContent).toContain('Counts double');
    press(`Show ${all.length - 3} more`); expect(lines()).toBe(all.length);
    press('Hide why'); expect(lines()).toBe(0);
  });
});
