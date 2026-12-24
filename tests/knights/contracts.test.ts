// Contracts: how long one lasts, what they ask and why, signing again, and what happens when nobody does.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  answerAtCourt, CHECKS, contractsEnding, gameFrom, givePromise, goingAnyway, houseOfRider, inTalks, newGame, nextWeek, promiseWorth, rivalsOf, sceneAt, saveOf, signAgain, termsFor, waitingAtCourt, whyLoyal, whyNoTalk, type Desk, type Game,
} from '../../src/knights/game';
import { askFor, CONTRACTS, feeFor, lastsUntil, lengthsFor, seasonOf, type Contract } from '../../src/knights/contracts';
import { askingWage, knightIn, SEASON, send, turnOf, type HouseKnight } from '../../src/knights/house';
import { involving } from '../../src/knights/memory';
import { LETTERS } from '../../src/knights/neighbours/content';
import { open } from '../../src/knights/ui/screens/contract';
import { StubNode, stubDocument } from '../ui/stubDom';
import { PLANS, play } from './gameBots';

vi.mock('../../src/knights/ui/faces', () => ({ face: () => new StubNode('span'), statIcon: () => new StubNode('span'), crowns: (n: number) => new StubNode('span', String(n)) }));
vi.mock('../../src/knights/joust/canvas', () => ({ toCanvas: () => new StubNode('canvas') }));

const start = (seed = 7): Game => { const g = newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' }); return { ...g, house: { ...g.house, crowns: 9000 } }; };
const get = (g: Game, id: string): HouseKnight => knightIn(g.house, id)!;
const having = (g: Game, id: string, change: Partial<HouseKnight>): Game => ({ ...g, house: { ...g.house, knights: g.house.knights.map((k) => (k.id === id ? { ...k, ...change } : k)) } });
const loyal = (g: Game, id: string, now: number): Game => having(g, id, { loyalty: { ...get(g, id).loyalty, now } });
const until = (g: Game, turn: number, ids = g.house.knights.map((k) => k.id)): Game => ids.reduce((o, id) => having(o, id, { contract: { signed: 1, until: turn } }), g);
const skipTo = (game: Game, turn: number): Game => { let g = game; while (turnOf(g.house) < turn) g = nextWeek(g); return g; };
const must = <T extends { ok: true; game: Game } | { ok: false; message: string }>(d: T): Game => { if (!d.ok) throw new Error(d.message); return d.game; };
const refused = (d: { ok: boolean; message?: string }): string => (d.ok ? 'allowed' : d.message!);
const saved = (game: Game): Game => {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
};
const news = (g: Game): string => g.house.lastWeek!.lines.map((l) => l.text).join('\n');

describe('how long one lasts', () => {
  it('is to the end of a season, and never so short that the talks are missed', () => {
    expect([1, 2, 3].map((n) => lastsUntil(1, n))).toEqual([12, 24, 36]);
    for (let turn = 1; turn <= 36; turn++) for (const n of [1, 2, 3]) {
      const end = lastsUntil(turn, n);
      expect(end % SEASON.weeks).toBe(0);
      // Somebody is always in the house when the talks open.
      expect(end - SEASON.weeks + CONTRACTS.talks).toBeGreaterThan(turn);
    }
  });
  it('is one season for Cael, two for Torra and Aldous, and three for Pip', () => {
    expect(Object.fromEntries(start().house.knights.map((k) => [k.id, seasonOf(k.contract.until)]))).toEqual({ torra: 2, cael: 1, pip: 3, aldous: 2 });
  });
  it('is one to three seasons, spread evenly, in a house saved before there were any', () => {
    const { sections } = JSON.parse(JSON.stringify(saveOf(skipTo(start(), 10)))) as { sections: Record<string, unknown> & { house: { knights: Record<string, unknown>[] } } };
    for (const k of sections.house.knights) delete k.contract;
    delete sections.contracts;
    const old = gameFrom(sections)!;
    expect(CHECKS.house!(sections.house)).toBeNull();
    // Week 10 is too late for a contract that ends this season.
    expect(old.house.knights.map((k) => seasonOf(k.contract.until))).toEqual([2, 3, 4, 2]); expect(old.contracts.free).toEqual([]);
  });
  it('costs a stranger’s fee more for longer', () => {
    expect([1, 2, 3].map((n) => feeFor(200, n as 1))).toEqual([170, 200, 240]);
  });
});

describe('what they ask', () => {
  it('is less from somebody Devoted, a fair wage from somebody Loyal, a quarter more from somebody Restless, and nothing will keep somebody Leaving', () => {
    expect([askFor(40, 'devoted', 7)!.wage, askFor(40, 'loyal', 7)!.wage, askFor(40, 'content', 0)!.wage, askFor(40, 'restless', 0)!.wage]).toEqual([36, 40, 40, 50]);
    expect(askFor(40, 'leaving', 0)).toBeNull();
  });
  it('is more when other houses would have them, and when the release price is left out', () => {
    const none = askFor(40, 'content', 0)!, all = askFor(40, 'content', 7)!;
    expect(all.wage).toBe(52); expect(none.tied).toBe(44); expect(all.tied).toBeGreaterThan(all.wage);
  });
  it('is one season at a time from somebody old', () => { expect(lengthsFor(CONTRACTS.oneAtATime)).toEqual([1]); expect(lengthsFor(30)).toEqual([1, 2, 3]); });
});

describe('signing again', () => {
  it('is for the last season, from week 8, and never with a house that owes wages', () => {
    const early = skipTo(start(), 7), open8 = nextWeek(early);
    expect(refused(signAgain(early, 'cael', 1, true))).toContain('week 8');
    expect(contractsEnding(early)).toEqual([]); expect(contractsEnding(open8).map((k) => k.id)).toEqual(['cael']);
    expect(refused(signAgain(open8, 'torra', 1, true))).toContain('week 8');
    expect(refused(signAgain({ ...open8, house: { ...open8.house, owed: 50 } }, 'cael', 1, true))).toContain('owes');
    expect(refused(signAgain({ ...open8, house: { ...open8.house, crowns: 3 } }, 'cael', 1, true))).toContain('you have 3');
    expect(refused(signAgain(loyal(open8, 'cael', 10), 'cael', 1, true))).toContain('won’t sign');
  });
  it('costs what it said, changes the wage, and lasts as long as it said after this season', () => {
    const g = skipTo(start(), 9), t = termsFor(g, get(g, 'cael'), 3, true)!, after = saved(must(signAgain(g, 'cael', 3, true))), k = get(after, 'cael');
    expect(after.house.crowns).toBe(g.house.crowns - t.fee); expect(k.wage).toBe(t.wage); expect(k.contract).toEqual(t.contract);
    expect(seasonOf(k.contract.until)).toBe(4); expect(contractsEnding(after)).toEqual([]);
    expect(get(skipTo(after, 13), 'cael')).toBeDefined();
  });
});

describe('your word for part of the wage', () => {
  it('takes some off, and is given as they sign, for as long as the new contract if it is about staying', () => {
    const g = skipTo(start(), 8), k = get(g, 'cael'), plain = termsFor(g, k, 2, true)!, terms = termsFor(g, k, 2, true, 'stay')!;
    expect(plain.word).toBe(0); expect(terms.word).toBe(promiseWorth(g, 'cael', 'stay')); expect(terms.wage).toBeLessThan(plain.wage);
    const after = get(saved(must(signAgain(g, 'cael', 2, true, 'stay'))), 'cael');
    expect(after.wage).toBe(terms.wage); expect(after.promise).toMatchObject({ id: 'stay', until: after.contract.until });
  });
  it('can only be given once', () => {
    const g = must(givePromise(skipTo(start(), 8), 'cael', 'raise'));
    expect(refused(signAgain(g, 'cael', 2, true, 'stay'))).toContain('already given'); expect(get(must(signAgain(g, 'cael', 2, true)), 'cael').promise!.id).toBe('raise');
  });
});

describe('at court', () => {
  it('Cael comes in week 8 to ask, and can be signed there and then for what it says', () => {
    const g = skipTo(start(), 8), v = waitingAtCourt(g).find((o) => o.matter === 'contract')!;
    expect(v.who).toBe('cael');
    const { answers } = sceneAt(g, v), t = termsFor(g, get(g, 'cael'), 2, true)!;
    expect(answers[0]).toMatchObject({ crowns: -t.fee });
    const done = must(answerAtCourt(g, v, 0) as { ok: true; game: Game });
    expect(get(done, 'cael').contract).toEqual(t.contract); expect(done.house.crowns).toBe(g.house.crowns - t.fee);
  });
  it('somebody Leaving says so, and can still be won round', () => {
    const g = loyal(skipTo(start(), 8), 'cael', 17), v = waitingAtCourt(g).find((o) => o.matter === 'contract')!;
    expect(sceneAt(g, v).says).toContain('won\u2019t be signing');
    const done = must(answerAtCourt(g, v, 0) as { ok: true; game: Game });
    expect(whyNoTalk(done, get(done, 'cael'))).toBeNull();
  });
});

describe('when it runs out', () => {
  it('they walk out for nothing, and you are told, and it is remembered', () => {
    const g = skipTo(start(), 12), after = saved(nextWeek(g));
    expect(knightIn(after.house, 'cael')).toBeUndefined(); expect(news(after)).toContain('ran out');
    expect(involving(after.memory, { person: 'cael' }).some((f) => f.what === 'ranOut')).toBe(true);
    expect(after.contracts.free.map((f) => f.knight.id)).toEqual(['cael']);
    const later = saved(skipTo(after, 16)), house = houseOfRider(later, 'cael');
    expect(later.contracts.free).toEqual([]); expect(house).not.toBeNull(); expect(rivalsOf(later).find((h) => h.house === house)!.riders.some((r) => r.name === 'Cael')).toBe(true);
  });
  it('never takes more than two in a season: the least loyal go, and the rest stay a season for what they asked, and mind', () => {
    const g = [['torra', 30], ['pip', 45], ['cael', 90], ['aldous', 90]].reduce((o, [id, now]) => loyal(o, id as string, now as number), until(skipTo(start(), 12), 12)), after = nextWeek(g);
    expect(after.house.knights.map((k) => k.id).sort()).toEqual(['aldous', 'cael']);
    for (const k of after.house.knights) { expect(k.contract.until).toBe(24); expect(whyLoyal(after, k).some((r) => r.points < 0 && r.text.includes('run out'))).toBe(true); }
  });
  it('waits for somebody on a quest to come home first', () => {
    const g = skipTo(start(), 12), sent = send(g.house, ['cael'], { kind: 'quest', id: 'q', title: 'A walk' }, 3);
    if (!sent.ok) throw new Error(sent.message);
    const next = nextWeek({ ...g, house: sent.house });
    expect(get(next, 'cael').contract.over).toBe(true); expect(whyNoTalk(next, get(next, 'cael'))).toContain('packed');
    expect(knightIn(skipTo(next, 15).house, 'cael')).toBeUndefined();
  });
  it('leaves two village volunteers when there is nobody else at all', () => {
    const g = skipTo(start(), 12), alone: Game = { ...g, house: { ...g.house, knights: g.house.knights.filter((k) => k.id === 'cael') } }, after = saved(nextWeek(alone));
    expect(after.house.knights).toHaveLength(CONTRACTS.volunteers); expect(news(after)).toContain('village');
    expect(contractsEnding(skipTo(after, 20)).length).toBeGreaterThan(0);
  });
  it('is no matter for somebody who is retiring', () => {
    const g = skipTo(start(), 12), told: Game = { ...g, ageing: { ...g.ageing, notices: { cael: 24 } } };
    expect(contractsEnding(told)).toEqual([]); expect(get(nextWeek(told), 'cael').contract.until).toBe(24);
  });
});

describe('a release price', () => {
  const priced = (seed: number): Game => { const g = skipTo(until(start(seed), 36), 7); return g.house.knights.reduce((o, k) => having(loyal(o, k.id, 50), k.id, { stats: { strength: 90, speed: 90, defense: 90, melee: 90, archery: 90, piety: 90 }, contract: { signed: 1, until: 36, release: 300 } as Contract }), g); };
  const met = (): Game => { for (let seed = 1; ; seed++) { const g = nextWeek(priced(seed)); if (g.house.knights.some((k) => k.contract.met)) return g; } };
  it('can be met by one house as the talks open, which leaves five weeks to talk them round', () => {
    const g = met(), [k, ...more] = g.house.knights.filter((o) => o.contract.met);
    expect(more).toEqual([]); expect(g.house.week).toBe(CONTRACTS.talks); expect(inTalks(g, k!)).toBe(true); expect(k!.contract.until).toBe(12);
    expect(get(must(signAgain(g, k!.id, 2, false)), k!.id).contract.met).toBeUndefined();
  });
  it('is paid on the day they go', () => {
    const g = met(), k = g.house.knights.find((o) => o.contract.met)!, after = nextWeek(skipTo(g, 12));
    expect(knightIn(after.house, k.id)).toBeUndefined(); expect(after.house.lastWeek!.lines.some((l) => l.crowns === 300)).toBe(true); expect(houseOfRider(after, k.id)).toBe(k.contract.met);
  });
  it('is never met for somebody Devoted, or somebody without one', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const g = priced(seed), fond = g.house.knights.reduce((o, k) => loyal(o, k.id, 95), g), none = until(g, 36);
      for (const o of [fond, none]) expect(nextWeek(o).house.knights.some((k) => k.contract.met)).toBe(false);
    }
  });
});

describe('a wage left behind', () => {
  it('is minded once a season by somebody worth far more than they get', () => {
    const g = having(until(skipTo(start(), 12), 60), 'pip', { wage: 4, stats: get(start(), 'torra').stats }), after = nextWeek(g);
    expect(askingWage(get(g, 'pip'))).toBeGreaterThan(4 * CONTRACTS.underpaid);
    expect(whyLoyal(after, get(after, 'pip')).some((r) => r.text.includes('much less than they are worth'))).toBe(true);
    expect(whyLoyal(after, get(after, 'torra')).some((r) => r.text.includes('much less'))).toBe(false);
  });
});

describe('the neighbours', () => {
  const letter = (Object.keys(LETTERS) as (keyof typeof LETTERS)[]).find((id) => 'offer' in LETTERS[id])!;
  it('take back an offer for somebody who has said they are retiring, and never make one', () => {
    const g = skipTo(start(), 13), told: Game = { ...g, ageing: { ...g.ageing, notices: { torra: 24 } }, neighbours: { ...g.neighbours, post: [{ letter, house: g.neighbours.neighbours[0]!.house, turn: 13, details: { knight: 'Torra', price: '100' }, offer: { knightId: 'torra', crowns: 100 } }] } };
    expect(goingAnyway(told)).toContain('torra');
    let now = nextWeek(told);
    for (let i = 0; i < 8; i++, now = nextWeek(now)) expect(now.neighbours.post.some((p) => p.offer?.knightId === 'torra')).toBe(false);
  });
});

describe('over whole careers', () => {
  it('nobody goes without at least four weeks of warning, and never more than two at one season’s end', () => {
    for (const plan of ['sensible', 'plain'] as const) for (const seed of [1, 7920, 15839]) {
      const c = play(seed, 5, PLANS[plan]);
      expect(Math.min(...c.warned, 99), `${plan} ${seed}`).toBeGreaterThanOrEqual(4);
      const each: Record<number, number> = {};
      for (const f of c.game.memory.facts) if (f.what === 'ranOut') each[seasonOf(f.turn - 6)] = (each[seasonOf(f.turn - 6)] ?? 0) + f.to.people.length;
      expect(Math.max(0, ...Object.values(each))).toBeLessThanOrEqual(CONTRACTS.mostWalk);
      if (plan === 'plain') expect(c.warned.length).toBeGreaterThan(0);
    }
  }, 60_000);
});

describe('the page', () => {
  beforeEach(() => stubDocument());
  const desk = (g: Game): Desk<Game> & { now: Game; went: string[] } => {
    const d = { now: g, went: [] as string[], game: () => d.now, set: (n: Game) => { d.now = n; }, keep: () => {}, saveNow: () => true, go: (s: string) => { d.went.push(s); }, home: () => {}, nextWeek: () => {}, say: () => {}, tell: () => {}, leave: () => {} };
    return d;
  };
  it('says what signing costs and what not signing does', () => {
    const g = skipTo(start(), 8), text = (open(desk(g), 'cael').node as unknown as StubNode).textContent;
    expect(text).toContain('Sign nothing, and Cael walks out'); expect(text).toContain(`${termsFor(g, get(g, 'cael'), 2, true)!.fee} crowns now`);
  });
  it('says that a word about staying lasts as long as the new contract', () => {
    const node = open(desk(skipTo(start(), 8)), 'cael').node as unknown as StubNode;
    node.all().find((n) => n.tagName.toLowerCase() === 'button' && n.textContent.includes('I won’t sell you'))!.click();
    expect(node.textContent).toContain('before the end of season 3');
  });
  it('says why there is nothing to sign', () => {
    const g = loyal(skipTo(start(), 8), 'cael', 5);
    expect((open(desk(g), 'cael').node as unknown as StubNode).textContent).toContain('won’t sign again');
  });
});
