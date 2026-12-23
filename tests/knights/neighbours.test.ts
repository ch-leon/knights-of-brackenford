// The neighbours (src/knights/neighbours): the letters themselves, when they come, and what answering does.
import { describe, expect, it, vi } from 'vitest';
import { endWeek, knightIn, newHouse, send, type HouseState } from '../../src/knights/house';
import {
  answerLetter, cantAnswer, FEELING_LIMITS, FEELINGS, feelingOf, hearResult, LETTER_IDS, letterOf, LETTERS_TUNING as T, NEIGHBOUR_IDS, neighboursStep, OCCASIONS, startNeighbours,
  type HasNeighbours, type LetterId, type Meeting, type NeighbourId, type Post,
} from '../../src/knights/neighbours';
import { enter, rideOut, rivalHouses, seasonCalendar, type Competition } from '../../src/knights/tourney';
import { letterLabRequested } from '../../src/labs/knights/route';
import { hashFor, pretendMet, seedFromHash } from '../../src/labs/knights/letters/state';

function deepFreeze<X>(x: X): X {
  if (x && typeof x === 'object' && !Object.isFrozen(x)) { Object.freeze(x); Object.values(x).forEach(deepFreeze); }
  return x;
}
const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
const house = (seed = 7): HouseState => newHouse({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
const start = (seed = 7): HasNeighbours => { const h = house(seed); return deepFreeze({ house: h, neighbours: startNeighbours(h) }); };
const week = (g: HasNeighbours): HasNeighbours => deepFreeze(endWeek(g, [neighboursStep()]));
const seat = (g: HasNeighbours, who: NeighbourId): HasNeighbours['neighbours']['neighbours'][number] => g.neighbours.neighbours.find((n) => n.who === who)!;
const feel = (g: HasNeighbours, who: NeighbourId, feeling: number): HasNeighbours => ({ ...g, neighbours: { ...g.neighbours, neighbours: g.neighbours.neighbours.map((n) => (n.who === who ? { ...n, feeling } : n)) } });
/** One letter on the table, and nothing else. */
const holding = (letter: LetterId, over: Partial<Post> = {}, g = start()): HasNeighbours =>
  ({ ...g, neighbours: { ...g.neighbours, post: [{ letter, house: seat(g, letterOf(letter).from).house, turn: 1, details: {}, ...over }] } });
const answer = (g: HasNeighbours, letter: LetterId, choice: number): Extract<ReturnType<typeof answerLetter<HasNeighbours>>, { ok: true }> => {
  const got = answerLetter(g, letter, choice);
  if (!got.ok) throw new Error(got.message);
  return got;
};

describe('the letters', () => {
  it('gives every neighbour a letter for every occasion, and two for a quiet week', () => {
    for (const who of NEIGHBOUR_IDS) for (const on of OCCASIONS) expect(LETTER_IDS.filter((id) => letterOf(id).from === who && letterOf(id).on === on), `${who} ${on}`).toHaveLength(on === 'quiet' ? 2 : 1);
  });

  it('can always be answered for nothing, and an ordinary one can go well or badly', () => {
    for (const id of LETTER_IDS) {
      const { answers, on } = letterOf(id), moves = answers.map((a) => a.feeling);
      expect(answers.some((a) => (a.crowns ?? 0) >= 0 && !a.sell), id).toBe(true);
      if (on !== 'friend') expect(Math.max(...moves), id).toBeGreaterThan(0);
      if (on !== 'feud' && on !== 'friend') expect(Math.min(...moves), id).toBeLessThanOrEqual(on === 'quiet' ? 0 : -1);
    }
  });

  it('gives a feud a way out, and a friend something worth having', () => {
    for (const id of LETTER_IDS) {
      const { answers, on } = letterOf(id);
      if (on === 'feud') expect(Math.max(...answers.map((a) => a.feeling)), id).toBe(3);
      if (on === 'friend') for (const a of answers) expect((a.crowns ?? 0) > 0 || (a.renown ?? 0) > 0, id).toBe(true);
    }
  });

  it('only uses words it will be given, and fits on a phone', () => {
    for (const id of LETTER_IDS) {
      const l = letterOf(id), words = [l.text, ...l.answers.flatMap((a) => [a.say, a.then])], used = words.flatMap((w) => [...w.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!));
      const given = l.on === 'gloat' || l.on === 'sulk' ? ['knight', 'rider', 'title'] : l.offer ? ['knight', 'price'] : [];
      expect(used.filter((u) => !given.includes(u)), id).toEqual([]);
      expect(l.text.length, id).toBeLessThanOrEqual(300);
      for (const a of l.answers) { expect(a.say.length, id).toBeLessThanOrEqual(60); expect(a.then.length, id).toBeLessThanOrEqual(120); }
      if (l.after) expect(LETTER_IDS).toContain(l.after);
      expect(words.join(' '), id).not.toMatch(/[—–]/);
    }
  });
});

describe('the neighbours', () => {
  it('are one to each rival house, always the same ones, with a letter already waiting', () => {
    for (const seed of seeds(30)) {
      const { neighbours: s, house: h } = start(seed);
      expect(s.neighbours.map((n) => n.house)).toEqual(rivalHouses(seed, 1, h.colours).map((r) => r.house));
      expect(new Set(s.neighbours.map((n) => n.who)).size).toBe(7);
      expect(s.post).toHaveLength(1);
      expect(start(seed)).toEqual(start(seed));
    }
  });

  it('have a word for every feeling, worst to best', () => {
    const [low, high] = FEELING_LIMITS, words: string[] = [];
    for (let feeling = low; feeling <= high; feeling++) words.push(feelingOf({ feeling }));
    expect([...new Set(words)]).toEqual(FEELINGS.map((f) => f.id));
    expect(feelingOf({ feeling: 0 })).toBe('civil');
  });

  it('are plain data: half a season saved as text carries on the same', () => {
    let g = start(3);
    for (let i = 0; i < 6; i++) g = week(g);
    let back = JSON.parse(JSON.stringify(g)) as HasNeighbours;
    for (let i = 0; i < 12; i++) { g = week(g); back = week(back); }
    expect(back).toEqual(g);
  });

  it('never use dice of their own', () => {
    const dice = vi.spyOn(Math, 'random');
    week(week(start()));
    expect(dice).not.toHaveBeenCalled();
    dice.mockRestore();
  });
});

describe('when a letter comes', () => {
  it('never piles up, never doubles up, and only comes when it should', () => {
    const seen = new Set<LetterId>();
    for (const seed of seeds(40)) {
      let g = start(seed), n = 0;
      for (let w = 0; w < 48; w++) {
        const before = new Set(g.neighbours.post.map((p) => p.letter)), was = g;
        g = week(g);
        const { post } = g.neighbours;
        expect(post.length).toBeLessThanOrEqual(T.most);
        expect(new Set(post.map((p) => p.house)).size).toBe(post.length);
        for (const p of post.filter((x) => !before.has(x.letter))) {
          const l = letterOf(p.letter);
          seen.add(p.letter);
          if (l.after) expect(typeof g.neighbours.past[l.after as LetterId]?.answer).toBe('number');
          if (l.on === 'feud' || l.on === 'friend') expect(feelingOf(seat(g, l.from))).toBe(l.on);
          expect(['gloat', 'sulk']).not.toContain(l.on);
          const last = was.neighbours.past[p.letter];
          if (last) expect(p.turn - last.turn).toBeGreaterThanOrEqual(T.rest[l.on]);
        }
        // Kind to half of them and rude to the rest, so every feeling turns up.
        for (const p of g.neighbours.post) {
          const { answers, from } = letterOf(p.letter), kind = NEIGHBOUR_IDS.indexOf(from) % 2 === 0;
          const best = answers.map((a, i) => ({ i, f: a.feeling, ok: !a.sell && cantAnswer(g.house, p, a) === null })).filter((a) => a.ok).sort((a, b) => (kind ? b.f - a.f : a.f - b.f))[0]!;
          if (n++ % 5) g = answer(g, p.letter, best.i).game;
        }
      }
    }
    const missing = LETTER_IDS.filter((id) => !seen.has(id) && !['gloat', 'sulk'].includes(letterOf(id).on));
    expect(missing.filter((id) => letterOf(id).on === 'quiet')).toEqual([]);
    expect([...seen].some((id) => letterOf(id).on === 'feud')).toBe(true);
    expect([...seen].some((id) => letterOf(id).on === 'friend')).toBe(true);
  });

  it('gloats when they beat you and sulks when you beat them, by name', () => {
    for (const youWon of [true, false]) {
      let came = 0;
      for (const seed of seeds(60)) {
        const g = start(seed), to = g.neighbours.neighbours.find((n) => n.house !== g.neighbours.post[0]!.house)!, after = week(pretendMet(g, to.house, youWon));
        expect(after.neighbours.met).toEqual([]);
        const p = after.neighbours.post.find((x) => ['gloat', 'sulk'].includes(letterOf(x.letter).on));
        if (!p) continue;
        came++;
        expect(p.house).toBe(to.house);
        expect(letterOf(p.letter)).toMatchObject({ from: to.who, on: youWon ? 'sulk' : 'gloat' });
        expect(p.details.knight).toBe('Torra');
        expect(p.details.rider).toBeTruthy();
      }
      expect(came / 60).toBeGreaterThan(T.chance.met - 0.2); expect(came / 60).toBeLessThan(T.chance.met + 0.2);
    }
  });

  it('takes silence for an answer after a few weeks, and says so', () => {
    let g = holding('soup-sample');
    for (let i = 1; i < T.open; i++) { g = week(g); expect(g.neighbours.post.some((p) => p.letter === 'soup-sample')).toBe(true); }
    g = week(g);
    expect(g.neighbours.post.some((p) => p.letter === 'soup-sample')).toBe(false);
    expect(seat(g, 'soup').feeling).toBe(T.silence);
    expect(g.house.lastWeek!.lines.some((l) => l.text.includes('stopped waiting'))).toBe(true);
  });
});

describe('hearing about a competition', () => {
  const ridden = (seed: number): { c: Competition; g: HasNeighbours }[] => {
    const g = start(seed), h = g.house, rivals = rivalHouses(seed, 1, h.colours);
    return seasonCalendar(seed, 1).flatMap((o) => {
      const got = enter(o, { house: h.colours, crowns: 999, renown: 999 }, h.knights.slice(0, 1).map((k) => ({ id: k.id, name: k.name, house: h.colours, order: k.order, stats: k.stats })), rivals);
      return got.ok ? [{ c: rideOut(got.competition), g }] : [];
    });
  };

  it('remembers one meeting for each rival house you rode against, and gets the winner right', () => {
    let met = 0;
    for (const { c, g } of seeds(12).flatMap(ridden)) {
      const heard = hearResult(g.neighbours, c).met;
      expect(new Set(heard.map((m: Meeting) => m.house)).size).toBe(heard.length);
      for (const m of heard) {
        met++;
        const them = c.entrants.filter((e) => e.house === m.house && e.id.startsWith('rival-')).map((e) => e.id);
        const between = c.bouts.filter((b) => [b.left, b.right].some((id) => c.mine.includes(id)) && [b.left, b.right].some((id) => them.includes(id)));
        const won = between.filter((b) => c.mine.includes(b.winner)).length, lost = between.length - won;
        expect(between.length).toBeGreaterThan(0);
        if (won !== lost) expect(m.youWon).toBe(won > lost); else expect(m.youWon).toBe(c.mine.includes(between[between.length - 1]!.winner));
        expect(c.entrants.some((e) => e.name === m.rider && them.includes(e.id))).toBe(true);
      }
      expect(hearResult(g.neighbours, c).neighbours).toEqual(g.neighbours.neighbours);
    }
    expect(met).toBeGreaterThan(20);
  });
});

describe('answering', () => {
  it('moves the feeling, the crowns and the renown, and clears the table', () => {
    const g = holding('soup-judge'), got = answer(g, 'soup-judge', 0);
    expect(seat(got.game, 'soup').feeling).toBe(2);
    expect([got.was, got.now]).toEqual(['civil', 'friendly']);
    expect(got.game.house.crowns - g.house.crowns).toBe(-20);
    expect(got.game.house.renown).toBe(3);
    expect(got.game.neighbours.post).toEqual([]);
    expect(answerLetter(got.game, 'soup-judge', 0).ok).toBe(false);
  });

  it('stops at either end of the scale', () => {
    const [low, high] = FEELING_LIMITS;
    expect(seat(answer(feel(holding('soup-judge'), 'soup', high), 'soup-judge', 0).game, 'soup').feeling).toBe(high);
    expect(seat(answer(feel(holding('soup-judge'), 'soup', low), 'soup-judge', 2).game, 'soup').feeling).toBe(low);
  });

  it('will not spend crowns you haven\'t got', () => {
    const g = holding('soup-judge'), poor = { ...g, house: { ...g.house, crowns: 5 } };
    expect(answerLetter(poor, 'soup-judge', 0)).toEqual({ ok: false, message: 'That costs 20 crowns and you have 5.' });
    expect(answerLetter(poor, 'soup-judge', 1).ok).toBe(true);
  });

  it('sells your best knight for the price in the letter, and only if they are still there and free', () => {
    const g = holding('bills-buy', { details: { knight: 'Torra', price: '200' }, offer: { knightId: 'torra', crowns: 200 } });
    const sold = answer(g, 'bills-buy', 0).game;
    expect(knightIn(sold.house, 'torra')).toBeUndefined();
    expect(sold.house.crowns - g.house.crowns).toBe(200);
    const away = send(g.house, ['torra'], { kind: 'quest', id: 'q', title: 'A quest' }, 3);
    if (!away.ok) throw new Error(away.message);
    expect(answerLetter({ ...g, house: away.house }, 'bills-buy', 0).ok).toBe(false);
    expect(answerLetter({ ...g, house: { ...g.house, knights: g.house.knights.slice(1) } }, 'bills-buy', 0)).toEqual({ ok: false, message: 'Torra doesn\'t live here any more.' });
  });
});

describe('over a career', () => {
  /** Three seasons, answering every letter by one rule. Returns letters a season, crowns moved, and how the seven end up. */
  function play(seed: number, pick: (feelings: number[]) => number): { letters: number; crowns: number; feelings: string[] } {
    let g = start(seed), letters = 1, crowns = 0;
    for (let w = 0; w < 36; w++) {
      for (const p of g.neighbours.post) {
        const { answers } = letterOf(p.letter), allowed = answers.map((a, i) => ({ a, i })).filter(({ a }) => !a.sell && cantAnswer(g.house, p, a) === null);
        const choice = allowed[pick(allowed.map(({ a }) => a.feeling))]!, before = g.house.crowns;
        g = answer(g, p.letter, choice.i).game; crowns += g.house.crowns - before;
      }
      g = { ...g, house: { ...g.house, crowns: 400 } };
      const met = g.neighbours.neighbours[(w * 5 + seed) % 7]!;
      if (w % 3 === 0) g = pretendMet(g, met.house, w % 2 === 0);
      g = week(g); letters += g.neighbours.post.length;
    }
    return { letters: letters / 3, crowns, feelings: g.neighbours.neighbours.map(feelingOf) };
  }
  const kind = (f: number[]): number => f.indexOf(Math.max(...f)), rude = (f: number[]): number => f.indexOf(Math.min(...f));
  const middle = (n: number[]): number => [...n].sort((a, b) => a - b)[Math.floor(n.length / 2)]!;

  it('writes about once a fortnight, and makes real friends or real enemies in three seasons', () => {
    const nice = seeds(30).map((s) => play(s, kind)), nasty = seeds(30).map((s) => play(s, rude)), share = (runs: typeof nice, f: string): number => runs.flatMap((r) => r.feelings).filter((x) => x === f).length / (runs.length * 7);
    const letters = middle(nice.map((r) => r.letters));
    if (process.env.LETTER_SURVEY) console.log({ letters, friends: share(nice, 'friend'), feuds: share(nasty, 'feud'), kindCrowns: middle(nice.map((r) => r.crowns)), rudeCrowns: middle(nasty.map((r) => r.crowns)) });
    expect(letters).toBeGreaterThan(4); expect(letters).toBeLessThan(9);
    expect(share(nice, 'friend')).toBeGreaterThan(0.4);
    expect(share(nasty, 'feud')).toBeGreaterThan(0.25);
    for (const r of [...nice, ...nasty]) expect(Math.abs(r.crowns)).toBeLessThan(400);
  });
});

describe('the letter lab', () => {
  it('opens at its own address, and remembers the seed', () => {
    expect(letterLabRequested('#letterlab')).toBe(true);
    expect(letterLabRequested('#letterlab?seed=12')).toBe(true);
    expect(letterLabRequested('#letterlabs')).toBe(false);
    expect(seedFromHash(hashFor(12), 1)).toBe(12);
  });
});
