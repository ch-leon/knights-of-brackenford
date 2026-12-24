// Promises (src/knights/promises/, src/knights/game/promises.ts): who takes one, what keeps and breaks each, that nothing is broken without a warning first, and the save.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  aboutToBreak, answerPost, CHECKS, doubts, enterCompetition, gameFrom, givePromise, giveRaise, hireSworn, keepWord, leavesOut, makeCaptain, newGame, nextWeek, promisesFor, promiseTerms, promiseWorth, refusesPromise, saveOf, SCREENS, sendAway, takeOn,
  takesPlaceOf, whyLoyal, wouldBreak, type Desk, type Game,
} from '../../src/knights/game';
import { HOUSE, knightIn, overallOf, SEASON, turnOf, type HouseKnight } from '../../src/knights/house';
import { LEANINGS } from '../../src/knights/loyalty';
import { makeRecruit, OATH_IDS, type Recruit } from '../../src/knights/people';
import { aboutPromise, KINDS, PROMISE_IDS, PROMISE_TEXT, PROMISE_WORDS, PROMISES, type PromiseId } from '../../src/knights/promises';
import { open as hiringPage } from '../../src/knights/ui/screens/hiring';
import { open as knightsPage } from '../../src/knights/ui/screens/knights';
import { StubNode, stubDocument } from '../ui/stubDom';
import { signedForGood } from './forGood';
import { PLANS, play } from './gameBots';

vi.mock('../../src/knights/ui/faces', () => ({ face: () => new StubNode('span'), statIcon: () => new StubNode('span'), crowns: (n: number) => new StubNode('span', String(n)) }));
vi.mock('../../src/knights/joust/canvas', () => ({ toCanvas: () => new StubNode('canvas') }));

const YOURS = 'lastlight-teal';
const start = (seed = 7): Game => { const g = newGame({ seed, name: 'House Test', colours: YOURS }); return { ...g, house: { ...g.house, crowns: 5000, renown: 100 } }; };
const weeksOn = (g: Game, n: number): Game => (n > 0 ? weeksOn(nextWeek(g), n - 1) : g);
const must = (done: { ok: true; game: Game } | { ok: false; message: string }): Game => { if (!done.ok) throw new Error(done.message); return done.game; };
const get = (g: Game, id: string): HouseKnight => knightIn(g.house, id)!;
const having = (g: Game, id: string, change: Partial<HouseKnight>): Game => ({ ...g, house: { ...g.house, knights: g.house.knights.map((k) => (k.id === id ? { ...k, ...change } : k)) } });
/** Give your word, whatever week it is, so that it runs out this one. */
const due = (g: Game, id: string, promise: PromiseId): Game => having(g, id, { promise: { id: promise, since: 1, until: turnOf(g.house) } });
const loyalty = (g: Game, id: string): number => get(g, id).loyalty.now;
const facts = (g: Game, what: string): string[][] => g.memory.facts.filter((f) => f.what === what && f.about?.startsWith('promise:')).map((f) => [...f.to.people]);
const ready = PROMISE_IDS.filter((id) => KINDS[id].ready);
/** Somebody at the gate, of this class. */
const atTheGate = (g: Game, order: Recruit['order'], overall: number): { game: Game; r: Recruit } => { const r = { ...makeRecruit(5, { order }), overall }; return { r, game: { ...g, hiring: { ...g.hiring, candidates: [{ recruit: r, weeksLeft: 3, since: 1 }] } } }; };

describe('giving your word', () => {
  it('pleases them at once, twice as much when it is what they want most, and has a line under "Why?"', () => {
    const g = start(), torra = must(givePromise(g, 'torra', 'stay')), cael = must(givePromise(g, 'cael', 'grand'));
    expect(loyalty(torra, 'torra')).toBe(64); expect(loyalty(cael, 'cael')).toBe(68);
    expect(whyLoyal(torra, get(torra, 'torra'))[0]!.text).toBe('You gave Torra your word about letting them stay. Season 1, week 1.');
  });
  it('is one to a knight and four in the house, and an oath counts as theirs', () => {
    let g = start();
    const r = makeRecruit(9);
    g = must(takeOn({ ...g, hiring: { ...g.hiring, candidates: [{ recruit: r, weeksLeft: 2, since: 1 }] } }, r.id));
    expect(promisesFor(having(g, 'pip', { oath: { id: OATH_IDS[0]!, since: 1, saved: 5 } }), 'pip')).toEqual([]);
    for (const id of HOUSE.starters) g = must(givePromise(g, id, 'stay'));
    expect(refusesPromise(g, 'torra', 'raise')).toBe(PROMISE_WORDS.already('Torra'));
    expect(refusesPromise(g, r.id, 'raise')).toBe(PROMISE_WORDS.full(PROMISES.most));
    expect(givePromise(g, r.id, 'raise')).toMatchObject({ ok: false });
  });
  it('offers nothing this version has no way to keep, and nothing past a last season', () => {
    const g = start();
    expect(promisesFor(g, 'torra')).toEqual(ready);
    for (const id of PROMISE_IDS) { const want = KINDS[id].for; if (want) { expect(LEANINGS[want].ready, id).toBe(KINDS[id].ready); expect(LEANINGS[want].cares({ what: 'promised', about: aboutPromise(id) }), id).toBe(true); } }
    const last = { ...g, ageing: { ...g.ageing, notices: { torra: 12 } } };
    expect(promisesFor(last, 'torra')).toEqual(['grand', 'raise', 'place']);
  });
  it('is about next season when there isn’t time left in this one, and lasts as long as a contract', () => {
    const until = (g: Game, id: PromiseId): number => get(must(givePromise(g, 'torra', id)), 'torra').promise!.until;
    expect(until(weeksOn(start(), 7), 'grand')).toBe(12); expect(until(weeksOn(start(), 8), 'grand')).toBe(24); expect(until(start(), 'stay')).toBe(24);
    expect(until(having(start(), 'torra', { contract: { signed: 1, until: 36 } } as Partial<HouseKnight>), 'stay')).toBe(36);
    const g = weeksOn(start(), 8);
    expect(promiseTerms(g, get(g, 'torra'), 'grand').rule).toContain('next season');
  });
});

describe('the Grand Tourney', () => {
  const grand = (g: Game): Game => { const w = weeksOn(g, 11); return { ...w, circuit: { ...w.circuit, points: { ...w.circuit.points, torra: 9999, cael: 9998 } }, house: { ...w.house, hurt: {}, busy: {} } }; };
  it('is kept by riding in it, and broken by anything else, with a warning first', () => {
    const g = due(grand(start()), 'torra', 'grand'), offer = g.competitions.calendar.find((o) => o.competition === 'grand')!;
    expect(aboutToBreak(g).map((k) => k.id)).toEqual(['torra']);
    expect(leavesOut(g, offer, ['cael']).map((k) => k.id)).toEqual(['torra']); expect(leavesOut(g, offer, ['torra'])).toEqual([]);
    expect(wouldBreak(g, 'torra', { competition: 'goose' })).toContain('Grand Tourney'); expect(wouldBreak(g, 'torra', { competition: 'grand' })).toBeNull();
    const riding = must(enterCompetition(g, offer.id, ['torra']));
    expect(aboutToBreak(riding)).toEqual([]);
    const kept = nextWeek(riding);
    expect(facts(kept, 'kept')).toEqual([['torra']]); expect(get(kept, 'torra').promise).toBeUndefined();
    const broke = nextWeek(g);
    expect(facts(broke, 'broke')).toEqual([['torra']]); expect(broke.house.lastWeek!.lines.some((l) => l.text.startsWith('You gave Torra your word'))).toBe(true);
  });
  it('costs far less when they were hurt, even if they mend that week', () => {
    for (const weeks of [1, 4]) {
      const g = due(grand(start()), 'torra', 'grand'), hurt = { ...g, house: { ...g.house, hurt: { torra: turnOf(g.house) + weeks } } };
      expect(aboutToBreak(hurt)).toEqual([]);
      const after = nextWeek(hurt);
      expect(facts(after, 'broke')).toEqual([]); expect(facts(after, 'couldnt')).toEqual([['torra']]); expect(facts(after, 'saw')).toEqual([]);
      expect(whyLoyal(after, get(after, 'torra')).find((r) => r.text.includes('hurt'))).toMatchObject({ points: -5 });
    }
  });
  it('warns before a quest that would still be going', () => {
    const g = must(givePromise(weeksOn(start(), 7), 'torra', 'grand'));
    expect(turnOf(g.house)).toBe(8);
    expect(wouldBreak(g, 'torra', { quest: 'griffin', weeks: 4 })).toBeNull(); expect(wouldBreak(g, 'torra', { quest: 'griffin', weeks: 5 })).toContain('Grand Tourney');
  });
});

describe('the others', () => {
  it('a raise is given in the last weeks, for good, and keeps your word there and then', () => {
    const early = must(givePromise(start(), 'aldous', 'raise')), wage = get(early, 'aldous').wage;
    expect(giveRaise(early, 'aldous')).toEqual({ ok: false, message: PROMISE_WORDS.tooSoon }); expect(giveRaise(early, 'pip')).toMatchObject({ ok: false });
    const g = weeksOn(early, 8), was = loyalty(g, 'aldous'), paid = must(giveRaise(g, 'aldous'));
    expect(get(paid, 'aldous').wage).toBe(wage + Math.round(wage / 10)); expect(facts(paid, 'kept')).toEqual([['aldous']]);
    // Money is what Aldous wants most.
    expect(loyalty(paid, 'aldous')).toBe(Math.min(100, was + 24));
    expect(giveRaise(paid, 'aldous')).toMatchObject({ ok: false });
    expect(aboutToBreak(weeksOn(g, 3)).map((k) => k.id)).toEqual(['aldous']);
  });
  it('a place is broken by hiring somebody better of their class, sworn or not, and kept if you don’t', () => {
    const g = having(due(weeksOn(signedForGood(start()), 13), 'cael', 'place'), 'cael', { promise: { id: 'place', since: 14, until: 24 } }), best = overallOf(get(g, 'cael'));
    const better = atTheGate(g, 'Archer', best + 1), same = atTheGate(g, 'Archer', best), other = atTheGate(g, 'Cleric', 99);
    expect(takesPlaceOf(better.game, better.r).map((k) => k.id)).toEqual(['cael']);
    for (const { game, r } of [same, other]) { expect(takesPlaceOf(game, r)).toEqual([]); expect(get(must(takeOn(game, r.id)), 'cael').promise).toBeDefined(); }
    const broke = must(takeOn(better.game, better.r.id));
    expect(get(broke, 'cael').promise).toBeUndefined(); expect(facts(broke, 'broke')).toEqual([['cael']]);
    // The new one wasn't there yet.
    expect(facts(broke, 'saw')[0]).not.toContain(better.r.id);
    for (let seed = 1, done = false; !done; seed++) {
      const r = { ...makeRecruit(seed, { order: 'Archer' }), overall: 99 }, sworn = hireSworn({ ...g, hiring: { ...g.hiring, candidates: [{ recruit: r, weeksLeft: 3, since: 1 }] } }, r.id);
      if (sworn.ok) { expect(facts(sworn.game, 'broke')).toEqual([['cael']]); done = true; }
    }
    expect(facts(nextWeek(due(g, 'cael', 'place')), 'kept')).toEqual([['cael']]);
  });
  it('letting them stay is broken by sending them away or selling them, and everybody left sees', () => {
    const g = must(givePromise(start(), 'torra', 'stay')), gone = must(sendAway(g, 'torra'));
    expect(facts(gone, 'broke')).toEqual([['torra']]); expect(facts(gone, 'saw')).toEqual([['cael', 'pip', 'aldous']]);
    expect(loyalty(gone, 'pip')).toBe(57); expect(whyLoyal(gone, get(gone, 'pip'))[0]!.text).toBe('Pip saw you break your word to Torra about letting them stay. Season 1, week 1.');
    expect(facts(must(sendAway(start(), 'torra')), 'broke')).toEqual([]);
    expect(facts(must(sendAway(must(givePromise(start(), 'torra', 'raise')), 'torra')), 'broke')).toEqual([]);
    expect(facts(nextWeek(due(start(), 'torra', 'stay')), 'kept')).toEqual([['torra']]);
    // A letter that buys somebody: whoever it asks for, once it turns up.
    for (let seed = 1; seed < 80; seed++) {
      let s = start(seed);
      for (let i = 0; i < 30; i++, s = nextWeek(s)) {
        const post = s.neighbours.post.find((p) => p.offer?.knightId && knightIn(s.house, p.offer.knightId));
        if (!post) continue;
        const id = post.offer!.knightId!, word = having(s, id, { promise: { id: 'stay', since: 1, until: 99 } });
        for (const choice of [0, 1, 2]) { const sold = answerPost(word, post.letter, choice); if (sold.ok && !knightIn(sold.game.house, id)) { expect(facts(sold.game, 'broke')).toEqual([[id]]); return; } }
      }
    }
    throw new Error('Nobody ever asked to buy anybody');
  });
  it('being captain is kept by making them captain, and can’t be promised to whoever is already', () => {
    const g = must(givePromise(start(), 'torra', 'captain')), led = must(makeCaptain(g, 'torra'));
    expect(facts(led, 'kept')).toEqual([['torra']]); expect(get(led, 'torra').promise).toBeUndefined(); expect(promisesFor(led, 'torra')).not.toContain('captain');
    expect(facts(must(makeCaptain(g, 'pip')), 'kept')).toEqual([]);
  });
  it('captain waits to be told, and does nothing for anybody promised something else', () => {
    const g = due(start(), 'torra', 'captain');
    expect(aboutToBreak(g).map((k) => k.id)).toEqual(['torra']);
    expect(facts(keepWord(g, 'torra', 'captain'), 'kept')).toEqual([['torra']]);
    expect(keepWord(g, 'torra', 'pupil')).toBe(g); expect(keepWord(g, 'pip', 'captain')).toBe(g);
  });
  it('goes quietly with a knight who leaves some other way', () => {
    const g = due(start(), 'torra', 'raise'), gone = { ...g, house: { ...g.house, knights: g.house.knights.filter((k) => k.id !== 'torra') } };
    expect(aboutToBreak(gone)).toEqual([]); expect(facts(nextWeek(gone), 'broke')).toEqual([]);
  });
});

describe('breaking one', () => {
  it('costs twenty, or forty when it was what they wanted most, and three for everybody at home', () => {
    const g = due(start(), 'cael', 'raise'), away = { ...g, house: { ...g.house, busy: { pip: { kind: 'quest' as const, id: 'q', title: 'Out', freeFrom: 9 } } } }, after = nextWeek(away);
    const lost = (id: string): number | undefined => whyLoyal(after, get(after, id)).find((r) => /break|broke/.test(r.text))?.points;
    expect([lost('cael'), lost('torra'), lost('aldous'), lost('pip')]).toEqual([-20, -3, -3, undefined]);
    const most = nextWeek(due(start(), 'aldous', 'raise'));
    expect(whyLoyal(most, get(most, 'aldous'))[0]).toMatchObject({ points: -40, double: true });
  });
  it('means nobody who saw takes comfort from another for a season', () => {
    const g = nextWeek(due(start(), 'cael', 'raise')), was = loyalty(g, 'pip');
    expect(doubts(g, 'pip')).toBe(true); expect(doubts(g, 'cael')).toBe(true); expect(doubts(start(), 'pip')).toBe(false);
    expect(loyalty(must(givePromise(g, 'pip', 'stay')), 'pip')).toBe(was);
    expect(promiseWorth(g, 'aldous', 'raise')).toBeCloseTo(PROMISES.worthMost / 2); expect(promiseWorth(start(), 'aldous', 'raise')).toBe(PROMISES.worthMost); expect(promiseWorth(start(), 'pip', 'raise')).toBe(PROMISES.worth);
    expect(doubts(weeksOn(g, SEASON.weeks), 'pip')).toBe(false);
  });
  it('is on the village’s notice that week, before you can turn it', () => {
    const def = SCREENS.find((s) => s.id === 'knights')!, g = due(due(start(), 'cael', 'raise'), 'pip', 'raise');
    expect(def.notice!(g)).toBe('Last week to keep your word to Cael and 1 more'); expect(def.waiting!(g)).toBe(true); expect(def.notice!(start())).toBeNull();
  });
});

describe('over whole careers', () => {
  it('never breaks one as a week ends without saying so first, however careless the house', () => {
    let broke = 0;
    for (const seed of [1, 7920, 15839]) { const { word } = play(seed, 4, PLANS.liar); expect(word.unwarned).toBe(0); broke += word.broke; }
    expect(broke).toBeGreaterThan(3);
  }, 60_000);
  it('never has more than four open, or lets one run past its week', () => {
    const { game } = play(1, 4, PLANS.sensible), open = game.house.knights.flatMap((k) => (k.promise ? [k.promise] : []));
    expect(open.length).toBeLessThanOrEqual(PROMISES.most); for (const p of open) expect(p.until).toBeGreaterThanOrEqual(turnOf(game.house));
  }, 60_000);
});

describe('the words', () => {
  it('call everybody "they", and fit', () => {
    for (const id of PROMISE_IDS) {
      for (const text of Object.values(PROMISE_TEXT[id])) expect(text, id).not.toMatch(/\b(he|she|him|her|hers|himself|herself)\b(?!\.\u201d)/i);
      expect(PROMISE_TEXT[id].asks.length, id).toBeLessThanOrEqual(190); expect(PROMISE_TEXT[id].kept).toContain('{name}'); expect(PROMISE_TEXT[id].broke).toContain('{name}'); expect(PROMISE_TEXT[id].rule).toMatch(/\{when\}\.$/);
    }
  });
});

describe('in the save', () => {
  it('comes back the same, refuses rubbish, and opens an older one with an oath in it', () => {
    const g = having(must(givePromise(start(), 'torra', 'grand')), 'pip', { oath: { id: 'poetry', since: 1, saved: 20 } }), { sections } = JSON.parse(JSON.stringify(saveOf(g))) as ReturnType<typeof saveOf>;
    expect(CHECKS['house']!(sections['house'])).toBeNull(); expect(gameFrom(sections)!.house).toEqual(g.house);
    for (const bad of [null, {}, { id: 'soup', since: 1, until: 2 }, { id: 'grand', since: 1 }]) expect(CHECKS['house']!(having(g, 'torra', { promise: bad as never }).house), JSON.stringify(bad)).not.toBeNull();
    const old = having(start(), 'pip', { oath: { id: 'poetry', since: 1, saved: 20 } });
    expect(get(nextWeek(gameFrom(JSON.parse(JSON.stringify(saveOf(old).sections)))!), 'pip').oath).toMatchObject({ id: 'poetry' });
  });
});

describe('on screen', () => {
  beforeEach(() => { stubDocument(); Object.assign(StubNode.prototype, { scrollTo: () => {} }); });
  const desk = (g: Game): { now: Game; desk: Desk<Game> } => { const at = { now: g, desk: {} as Desk<Game> }; at.desk = { game: () => at.now, set: (n: Game) => { at.now = n; }, saveNow: () => true, say: () => {}, tell: () => {}, go: () => {} } as unknown as Desk<Game>; return at; };
  const press = (node: StubNode, words: string): void => node.all().find((n) => n.tagName.toLowerCase() === 'button' && n.textContent.includes(words))!.click();
  it('Your knights shows it, opens on whoever it matters to, and gives the raise', () => {
    const at = desk(due(start(), 'aldous', 'raise')), node = knightsPage(at.desk).node as unknown as StubNode;
    expect(node.textContent).toContain('There’s a raise coming.'); expect(node.textContent).toContain('Will be broken when this week ends');
    press(node, 'Give the raise');
    expect(get(at.now, 'aldous').promise).toBeUndefined(); expect(node.textContent).not.toContain('Will be broken');
  });
  it('hiring somebody offers one promise, and warns whose place they would take', () => {
    const g = weeksOn(signedForGood(start()), 13), { game, r } = atTheGate(having({ ...g, house: { ...g.house, crowns: 5000, owed: 0 } }, 'cael', { promise: { id: 'place', since: 14, until: 24 } }), 'Archer', 99), at = desk(game), node = hiringPage(at.desk).node as unknown as StubNode;
    expect(node.textContent).toContain('Breaks your word to Cael');
    press(node, `Take on ${r.name}`); expect(node.textContent).toContain('Promise them something?');
    press(node, 'I won’t sell you'); expect(get(at.now, r.id).promise).toMatchObject({ id: 'stay' }); expect(node.textContent).not.toContain('Promise them something?');
  });
});
