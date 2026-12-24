// The captain, and who looks up to whom: how they start and end, how far a feeling travels, what a departure costs and that you are told first.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  answerAtCourt, answerPost, CHECKS, gameFrom, ifCaptain, ifSold, ifTheyWent, makeCaptain, MATTERS, newGame, nextWeek, priceOf, putOnRecord, rippleText, saveOf, sceneAt, sendAway, waitingAtCourt, whyLoyal, type Desk, type Game, type Visit,
} from '../../src/knights/game';
import { admirersOf, CAPTAIN, captainOf, heroOf, lookUp, taughtBy, type Hero } from '../../src/knights/captain';
import { knightIn, retire, type HouseKnight } from '../../src/knights/house';
import { afterFacts, LOYALTY, MOVES } from '../../src/knights/loyalty';
import { WEIGHTS, type Fact, type Party } from '../../src/knights/memory';
import { LETTERS, type Letter, type LetterId } from '../../src/knights/neighbours';
import { open } from '../../src/knights/ui/screens/knights';
import { StubNode, stubDocument } from '../ui/stubDom';
import { PLANS, play } from './gameBots';

vi.mock('../../src/knights/ui/faces', () => ({ face: () => new StubNode('span'), statIcon: () => new StubNode('span'), crowns: (n: number) => new StubNode('span', String(n)) }));
vi.mock('../../src/knights/joust/canvas', () => ({ toCanvas: () => new StubNode('canvas') }));

const YOURS = 'lastlight-teal';
const start = (seed = 7): Game => newGame({ seed, name: 'Brackenford', colours: YOURS });
const us = (...people: string[]): Party => ({ house: YOURS, people });
const get = (g: Game, id: string): HouseKnight => knightIn(g.house, id)!;
const now = (g: Game, id: string): number => get(g, id).loyalty.now;
const having = (g: Game, id: string, change: Partial<HouseKnight>): Game => ({ ...g, house: { ...g.house, knights: g.house.knights.map((k) => (k.id === id ? { ...k, ...change } : k)) } });
const at = (g: Game, id: string, loyalty: number): Game => having(g, id, { loyalty: { ...get(g, id).loyalty, now: loyalty, from: loyalty } });
const upTo = (id: string, change: Partial<Hero> = {}): { hero: Hero } => ({ hero: { id, over: 'best', since: 1, owed: 0, ...change } });
/** Everybody else looks up to this one. */
const adored = (g: Game, id: string): Game => g.house.knights.filter((k) => k.id !== id).reduce((all, k) => having(all, k.id, upTo(id)), g);
const quarrel = (g: Game, a: string, b: string): Game => having(having(g, a, { bond: { with: b, feeling: 'notSpeaking', over: 'pie', since: 1, until: 99 } }), b, { bond: { with: a, feeling: 'notSpeaking', over: 'pie', since: 1, until: 99 } });
const must = <T extends { ok: boolean }>(done: T): Extract<T, { ok: true }> => { if (!done.ok) throw new Error(JSON.stringify(done)); return done as Extract<T, { ok: true }>; };
const lead = (g: Game, id: string): Game => must(makeCaptain(g, id)).game;
const fact = (what: 'broke' | 'kept' | 'granted' | 'refused', id: string): Omit<Fact, 'turn'> => ({ what, by: us(), to: us(id), about: 'turnip', weight: WEIGHTS[what] });
const sells = (id: LetterId): number => (LETTERS[id] as Letter).answers.findIndex((a) => a.sell);
const total = (g: Game): number => g.house.knights.reduce((n, k) => n + k.loyalty.now, 0);
/** Whether every change so far has its line under "Why?". */
const addsUp = (g: Game, k: HouseKnight): void => expect(afterFacts({ ...k.loyalty, now: k.loyalty.from }, k.id, g.memory.facts, YOURS).now, k.name).toBe(k.loyalty.now);

describe('what reaches the others', () => {
  it('is a tenth of what moves the captain, to everybody', () => {
    const g = putOnRecord(lead(start(), 'torra'), [fact('broke', 'torra')]);
    expect(now(g, 'torra')).toBe(40);
    for (const id of ['cael', 'pip', 'aldous']) { expect(now(g, id)).toBe(58); expect(whyLoyal(g, get(g, id))[0]).toMatchObject({ points: -2, text: `Things went badly for your captain, Torra, and ${get(g, id).name} felt it. Season 1, week 1.` }); }
  });
  it('is a third of what moves somebody\'s hero, to whoever looks up to them and nobody else', () => {
    const g = putOnRecord(having(start(), 'pip', upTo('torra')), [fact('kept', 'torra')]);
    expect(now(g, 'pip')).toBe(64); expect(now(g, 'cael')).toBe(60);
    expect(whyLoyal(g, get(g, 'pip'))[0]!.text).toBe('Things went well for Torra, and Pip looks up to them. Season 1, week 1.');
  });
  it('adds up small things until they can be felt', () => {
    let g = having(start(), 'pip', upTo('torra'));
    for (let i = 0; i < 6; i++) g = putOnRecord(g, [fact('granted', 'torra')]);
    expect(now(g, 'torra')).toBe(72); expect(now(g, 'pip')).toBe(64); expect(get(g, 'pip').hero!.owed).toBe(0);
  });
  it('goes no further than one step, even round in a ring', () => {
    let g = having(having(start(), 'pip', upTo('torra')), 'aldous', upTo('pip'));
    g = putOnRecord(having(g, 'torra', upTo('aldous')), [fact('broke', 'torra')]);
    expect([now(g, 'torra'), now(g, 'pip'), now(g, 'aldous')]).toEqual([40, 54, 60]);
  });
  it('is only what really moved them', () => {
    const g = putOnRecord(at(having(start(), 'pip', upTo('torra')), 'torra', 2), [fact('broke', 'torra')]);
    expect(now(g, 'torra')).toBe(0); expect(now(g, 'pip')).toBe(60);
  });
});

describe('the captain', () => {
  it('is one knight, and costs nobody anything the first time', () => {
    const g = lead(start(), 'cael');
    expect(captainOf(g.house.knights)!.id).toBe('cael'); expect(total(g)).toBe(total(start())); expect(makeCaptain(g, 'cael').ok).toBe(false); expect(makeCaptain(g, 'nobody').ok).toBe(false);
  });
  it('takes being replaced badly, and you are told how badly first', () => {
    const g = having(lead(start(), 'cael'), 'pip', upTo('cael')), told = ifCaptain(g, 'torra')!, after = lead(g, 'torra');
    expect(told).toEqual([{ id: 'cael', name: 'Cael', points: MOVES.stoodDown!.points }, { id: 'pip', name: 'Pip', points: -5 }]);
    expect(now(after, 'cael')).toBe(45); expect(after.house.knights.filter((k) => k.captain).map((k) => k.id)).toEqual(['torra']);
    expect(whyLoyal(after, get(after, 'cael'))[0]!.text).toBe('You made Torra captain instead of Cael. Season 1, week 1.');
  });
  it('gives whoever wanted it most what they wanted', () => {
    const g = nextWeek(lead(having(start(), 'cael', { loyalty: { ...get(start(), 'cael').loyalty, wants: 'captaincy' } }), 'cael'));
    expect(get(g, 'cael').loyalty.had.map((h) => h.id)).toEqual(['captaincy']); expect(now(g, 'cael')).toBe(75); expect(now(g, 'aldous')).toBe(61);
  });
  it('is nobody once they have left', () => {
    expect(captainOf(must(sendAway(lead(start(), 'cael'), 'cael')).game.house.knights)).toBeUndefined();
  });
});

describe('who looks up to whom', () => {
  const alike = (g: Game, by: number): Game => { const k = get(g, 'torra'), up = Object.fromEntries(Object.entries(k.stats).map(([s, n]) => [s, n - by])) as HouseKnight['stats']; return having(g, 'cael', { order: k.order, stats: up }); };
  it('starts with Pip and Torra, once they have lived together a while', () => {
    let g = start();
    for (let i = 1; i < CAPTAIN.together; i++) { g = nextWeek(g); expect(g.house.knights.some((k) => k.hero)).toBe(false); }
    g = nextWeek(g);
    expect(get(g, 'pip').hero).toMatchObject({ id: 'torra', over: 'taught' }); expect(g.house.lastWeek!.lines.some((l) => l.knightId === 'pip' && l.text.includes('looks up to Torra'))).toBe(true);
  });
  it('is the best of their class, if they are clearly better', () => {
    const hero = (g: Game): Hero | undefined => lookUp(g.house.knights, 9).knights.find((k) => k.id === 'cael')!.hero;
    expect(hero(alike(start(), CAPTAIN.better))).toMatchObject({ id: 'torra', over: 'best' }); expect(hero(alike(start(), CAPTAIN.better - 1))).toBeUndefined();
  });
  it('is a friend first, but only a better one', () => {
    const friends = (a: string, b: string): Game => having(having(alike(start(), 20), a, { bond: { with: b, feeling: 'friends', over: 'feast', since: 1 } }), b, { bond: { with: a, feeling: 'friends', over: 'feast', since: 1 } });
    const g = friends('cael', 'aldous'), { knights } = lookUp(g.house.knights, 9), of = (id: string): string | undefined => knights.find((k) => k.id === id)!.hero?.over;
    expect([of('cael'), of('aldous')].filter((o) => o === 'friend')).toHaveLength(1);
  });
  it('is never somebody they are Not Speaking to, from the moment they quarrel', () => {
    const g = quarrel(having(start(), 'pip', upTo('torra')), 'pip', 'torra');
    expect(heroOf(get(g, 'pip'), g.house.knights)).toBeUndefined(); expect(admirersOf('torra', g.house.knights)).toEqual([]);
    expect(now(putOnRecord(g, [fact('broke', 'torra')]), 'pip')).toBe(60);
    expect(get(nextWeek(g), 'pip').hero).toBeUndefined();
    expect(taughtBy(g.house.knights, 'pip', 'torra', 1).find((k) => k.id === 'pip')!.hero).toBe(get(g, 'pip').hero);
  });
  it('is whoever teaches them at court, whoever it was before', () => {
    const base = having(start(), 'pip', upTo('cael')), visit: Visit = { matter: 'thanks', who: 'torra', about: ['pip'], since: 1, until: 2 }, g: Game = { ...base, court: { ...base.court, waiting: [visit] } };
    expect(sceneAt(g, visit).answers[0]!.more).toContain('will look up to Torra');
    expect(get(must(answerAtCourt(g, visit, 0)).game, 'pip').hero).toMatchObject({ id: 'torra', over: 'taught' });
  });
});

describe('somebody leaving', () => {
  it('costs clearly more with three admirers than with none, and says so before you do it', () => {
    const g = start(), loved = adored(g, 'torra'), told = ifTheyWent(loved, 'torra')!;
    expect(ifTheyWent(g, 'torra')).toEqual([]); expect(rippleText([])).toBe('');
    expect(told.map((r) => r.points)).toEqual([-10, -10, -10]); expect(rippleText(told)).toBe('Cael, Pip and Aldous lose 10 loyalty.');
    const gone = must(sendAway(loved, 'torra')).game;
    for (const { id, points } of told) { expect(now(gone, id) - now(loved, id)).toBe(points); expect(whyLoyal(gone, get(gone, id))[0]!.text).toBe(`Torra left the house, and ${get(g, id).name} looked up to them. Season 1, week 1.`); }
  });
  it('ripples on to whoever looks up to somebody left behind, and to everybody if that is the captain', () => {
    const g = having(having(lead(start(), 'pip'), 'pip', { ...upTo('torra'), captain: { since: 1, owed: 0 } }), 'cael', upTo('pip')), told = ifTheyWent(g, 'torra')!;
    expect(told.map((r) => [r.id, r.points])).toEqual([['pip', -10], ['cael', -4], ['aldous', -1]]);
  });
  it('says who would turn', () => expect(rippleText(ifTheyWent(at(having(start(), 'pip', upTo('torra')), 'pip', 45), 'torra')!)).toBe('Pip loses 10 loyalty, and Pip will be Restless.'));
  it('is felt whatever took them: a sale, or any fact written with the game they were in', () => {
    const letter = (Object.keys(LETTERS) as LetterId[]).find((id) => sells(id) >= 0)!, choice = sells(letter), base = having(start(), 'pip', upTo('torra')), { house } = base.neighbours.neighbours[0]!;
    const g: Game = { ...base, neighbours: { ...base.neighbours, post: [{ letter, house, turn: 1, details: { knight: 'Torra' }, offer: { knightId: 'torra', crowns: 50 } } as unknown as Game['neighbours']['post'][number]] } };
    expect(ifSold(g, letter, choice)).toEqual([{ id: 'pip', name: 'Pip', points: -10 }]);
    expect(now(must(answerPost(g, letter, choice)).game, 'pip')).toBe(50);
    const out: Game = { ...base, house: { ...base.house, knights: base.house.knights.filter((k) => k.id !== 'torra') } };
    expect(now(putOnRecord(out, [{ what: 'letGo', by: us('torra'), to: us(), weight: -2 }], base), 'pip')).toBe(50);
  });
  it('is not held against you when they retire', () => {
    const g = having(start(), 'pip', upTo('torra')), home = nextWeek({ ...g, house: retire(g.house, 'torra') });
    expect(get(home, 'torra')).toBeUndefined(); expect(now(home, 'pip')).toBe(60); expect(get(home, 'pip').hero!.gone).toBe(1);
  });
  it('is mourned for a few weeks before they look up to anybody else', () => {
    const all = start().house.knights.map((k) => (k.id === 'pip' ? { ...k, hero: { id: 'gone', over: 'best' as const, since: 1, owed: 0, gone: 10 } } : k)), hero = (turn: number): string | undefined => lookUp(all, turn).knights.find((k) => k.id === 'pip')!.hero?.id;
    expect(hero(10 + CAPTAIN.mourns - 1)).toBe('gone'); expect(hero(10 + CAPTAIN.mourns)).toBe('torra');
  });
});

describe('asking to follow them', () => {
  const m = MATTERS.find((o) => o.id === 'follow')!, left = (loyalty: number): Game => must(sendAway(at(having(having(start(), 'pip', upTo('torra')), 'cael', upTo('pip')), 'pip', loyalty), 'torra')).game;
  it('is for anybody who isn\'t Loyal once it has sunk in', () => {
    expect(m.callers(left(LOYALTY.from.loyal + 10))).toEqual([]); expect(m.callers(left(LOYALTY.from.loyal + 9)).map((c) => c.who)).toEqual(['pip']);
    expect(m.callers(start())).toEqual([]);
  });
  it('lets them go if you say so, and shows what that costs in its turn', () => {
    const base = left(55), visit: Visit = { matter: 'follow', who: 'pip', about: [], since: 1, until: 2 }, g: Game = { ...base, court: { ...base.court, waiting: [visit] } }, { says, answers } = sceneAt(g, visit);
    expect(says).toContain('Torra'); expect(priceOf(g, answers[1]!).does).toEqual(['Pip leaves', 'Cael loses 10 loyalty']);
    const gone = must(answerAtCourt(g, visit, 1)).game;
    expect(get(gone, 'pip')).toBeUndefined(); expect(now(gone, 'cael')).toBe(now(g, 'cael') - 10); expect(waitingAtCourt(gone)).toEqual([]);
    expect(gone.memory.facts.some((f) => f.what === 'followed' && f.by.people[0] === 'pip' && f.to.people[0] === 'torra')).toBe(true);
    const stayed = must(answerAtCourt(g, visit, 2)).game;
    expect(get(stayed, 'pip')).toBeDefined(); expect(now(stayed, 'pip')).toBe(now(g, 'pip') - 3);
  });
});

describe('over a long game', () => {
  it('has one captain at most, no hero anybody is Not Speaking to, and a line for every change, and saves', () => {
    for (const seed of [1, 7920]) {
      const { game } = play(seed, 4, PLANS.stars), { knights } = game.house;
      expect(knights.filter((k) => k.captain).length).toBe(1); expect(game.memory.facts.some((f) => f.what === 'felt')).toBe(true);
      for (const k of knights) { addsUp(game, k); const h = heroOf(k, knights); if (h) expect(k.bond?.with === h.id && k.bond.feeling === 'notSpeaking').toBe(false); }
      const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
      for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
      expect(gameFrom(sections)!.house.knights).toEqual(knights);
    }
  }, 60_000);
  it('refuses rubbish, and two captains', () => {
    const { house } = lead(start(), 'cael'), first = house.knights[0]!;
    for (const bad of [{ hero: { id: 'cael' } }, { hero: { id: 'cael', over: 'envy', since: 1, owed: 0 } }, { captain: {} }, { captain: { since: 1, owed: 0 } }]) expect(CHECKS.house!({ ...house, knights: [{ ...first, ...bad }, ...house.knights.slice(1)] }), JSON.stringify(bad)).not.toBeNull();
    expect(CHECKS.house!(house)).toBeNull();
  });
});

describe('Your knights', () => {
  beforeEach(() => { stubDocument(); });
  function page(game: Game, id: string): { text(): string; press(words: string): void; game(): Game } {
    let g = game;
    const node = open({ game: () => g, set: (n: Game) => { g = n; }, say: () => {} } as unknown as Desk<Game>, id).node as unknown as StubNode;
    return { game: () => g, text: () => node.textContent, press: (words) => node.all().find((n) => n.tagName.toLowerCase() === 'button' && n.textContent.includes(words))!.click() };
  }
  it('says in one line who looks up to them, and what sending them away would cost before you do it', () => {
    const p = page(adored(start(), 'torra'), 'torra');
    expect(p.text()).toContain('Cael, Pip and Aldous look up to Torra.'); expect(p.text()).not.toContain('lose 10 loyalty');
    p.press('Send them away'); expect(p.text()).toContain('Cael, Pip and Aldous lose 10 loyalty.'); expect(get(p.game(), 'torra')).toBeDefined();
    p.press('Sure?'); expect(get(p.game(), 'torra')).toBeUndefined();
  });
  it('makes the first captain in one tap, and asks before replacing one', () => {
    const p = page(start(), 'torra');
    p.press('Make captain'); expect(captainOf(p.game().house.knights)!.id).toBe('torra'); expect(p.text()).toContain('Your captain.');
    const q = page(p.game(), 'cael');
    q.press('Make captain'); expect(captainOf(q.game().house.knights)!.id).toBe('torra'); expect(q.text()).toContain('Torra loses 15 loyalty.');
    q.press('Sure?'); expect(captainOf(q.game().house.knights)!.id).toBe('cael');
  });
});
