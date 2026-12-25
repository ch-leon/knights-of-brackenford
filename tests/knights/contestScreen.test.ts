// The odd contests as a game screen (src/knights/contest/screen): who it takes, what it reports, and picking up part way.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { figureKey, HOUSE_IDS, wearing } from '../../src/art/knights';
import { CONTEST_IDS, contestOver, MOVES, playRound, prospect, ranking, startContest, type Contest, type ContestId, type Move } from '../../src/knights/contest';
import { openContest, type ContestScreen, type ContestScreenOptions } from '../../src/knights/contest/screen';
import { poet } from '../../src/knights/contest/screen/recital';
import { trickShot } from '../../src/knights/contest/screen/trickShot';
import { flight, meal, reading, shot } from '../../src/knights/contest/screen/acting';
import { FILM, filmOf, shownAt } from '../../src/knights/contest/screen/film';
import { ContestStage, type Pose } from '../../src/knights/contest/screen/stage';
import { CONTEST_CSS } from '../../src/knights/contest/screen/style';
import { makeRecruit } from '../../src/knights/people';
import { currentContest, enter, isOver, makeMove, rivalHouses, type Competition } from '../../src/knights/tourney';
import { figuresIn, open as openLab } from '../../src/labs/knights/contests/state';
import { comfortProblems } from '../../src/knights/ui/rules';
import { StubNode, stubDocument } from '../ui/stubDom';

const people = Array.from({ length: 5 }, (_, i) => makeRecruit(i + 20));
const figures = Object.fromEntries(people.map((p, i) => [p.id, { look: p.look, mount: p.mount, house: HOUSE_IDS[i]! }]));
const fresh = (id: ContestId, seed = 3): Contest => startContest(id, seed, people);
const me = people[0]!;
/** What the house game does: your move, then on to your next one, or to the end once you are out. */
function play(c: Contest, move: Move): Contest {
  let at = playRound(c, { [me.id]: move });
  while (at.standings[me.id]!.out && !contestOver(at)) at = playRound(at);
  return at;
}
/** Everything the canvas is asked for, so a scene can be drawn with no browser. */
const ctx = new Proxy({}, { get: (_t, k) => (k === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => undefined), set: () => true });

let frames: ((now: number) => void)[] = [], now = 0, open: ContestScreen[] = [];
const keys: Record<string, ((e: unknown) => void)[]> = {};
beforeEach(() => {
  stubDocument(); frames = []; now = 0; open = [];
  for (const k of Object.keys(keys)) delete keys[k];
  vi.spyOn(StubNode.prototype, 'getContext').mockReturnValue(ctx as never);
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('Image', class {});
  vi.stubGlobal('window', {
    addEventListener: (k: string, f: (e: unknown) => void) => { (keys[k] ??= []).push(f); },
    removeEventListener: (k: string, f: (e: unknown) => void) => { keys[k] = (keys[k] ?? []).filter((x) => x !== f); },
  });
  vi.stubGlobal('requestAnimationFrame', (f: (n: number) => void) => frames.push(f));
  vi.stubGlobal('cancelAnimationFrame', () => { frames = []; });
});
afterEach(() => { for (const s of open) s.close(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const show = (o: Partial<ContestScreenOptions> = {}): ContestScreen => {
  const s = openContest(document.body, { contest: fresh('pies'), figures, onCall: (move, c) => play(c, move), endings: [{ label: 'Continue', act: () => {} }], ...o });
  open.push(s);
  return s;
};
const node = (s: ContestScreen): StubNode => s.root as unknown as StubNode;
const pick = (s: ContestScreen, m: Move): void => node(s).querySelector(`[data-move="${m}"]`)!.click();
const press = (s: ContestScreen, label: string): void => node(s).all().find((n) => n.tagName === 'BUTTON' && n.textContent === label && !n.hidden)!.click();
const run = (ms: number): void => { for (const end = now + ms; now < end;) { now += 100; frames.splice(0).forEach((f) => f(now)); } };
const said = (s: ContestScreen): string => node(s).querySelector('.oc-caller')!.textContent;

describe('every contest', () => {
  for (const id of CONTEST_IDS) it(`${id} plays from the first round to the last`, () => {
    const done = vi.fn(), s = show({ contest: fresh(id), endings: [{ label: 'Continue', act: done }] });
    for (let i = 0; s.phase() === 'call'; i++) {
      pick(s, MOVES[i % 3]!); expect(s.phase()).toBe('play');
      run(60_000); expect(s.phase()).toBe('after');
      if (!contestOver(s.contest())) press(s, 'Next round');
    }
    expect(contestOver(s.contest())).toBe(true);
    const { place } = ranking(s.contest()).find((r) => r.id === me.id)!;
    expect(said(s)).toContain(place === 1 ? 'wins' : ['', '', '2nd', '3rd', '4th', '5th'][place]);
    press(s, 'Continue'); expect(done).toHaveBeenCalledWith(s.contest());
  });

  it('shows exactly the odds that will be rolled', () => {
    for (const id of CONTEST_IDS) {
      const c = fresh(id), s = show({ contest: c });
      for (const m of MOVES) {
        const p = prospect(c, me.id, m), words = node(s).querySelector(`[data-move="${m}"]`)!.textContent;
        expect(words).toContain(`${p.gain[0]} to ${p.gain[1]}`); expect(words).toContain(`${Math.round(p.risk * 100)}%`);
      }
    }
  });
});

describe('reporting each move', () => {
  it('asks once per round, before anything is shown', () => {
    const asked: [Move, number][] = [], s = show({ contest: fresh('poetry'), onCall: (m, c) => { asked.push([m, c.rounds.length]); return play(c, m); } });
    pick(s, 'safe'); pick(s, 'bold');
    expect(asked).toEqual([['safe', 0]]); expect(s.contest().rounds).toHaveLength(1);
  });

  it('stays on the move when it could not be saved, and lets the player try again', () => {
    let ok = false;
    const s = show({ onCall: (m, c) => (ok ? play(c, m) : null) });
    pick(s, 'solid'); expect(s.phase()).toBe('call'); expect(s.contest().rounds).toHaveLength(0);
    ok = true; pick(s, 'solid'); expect(s.phase()).toBe('play');
  });

  it('will not show a round other than the one called', () => {
    for (const wrong of [(c: Contest) => c, (c: Contest) => play(c, 'safe'), () => play(fresh('pies', 9), 'bold')]) {
      const s = show({ onCall: (_m, c) => wrong(c) });
      expect(() => pick(s, 'bold')).toThrow(/onCall/); expect(s.phase()).toBe('call');
    }
  });

  it('can be closed by whoever is asked, and lets go of the page', () => {
    const s: ContestScreen = show({ onCall: (m, c) => { s.close(); return play(c, m); } });
    pick(s, 'safe');
    expect((document.body as unknown as StubNode).childNodes).toHaveLength(0);
    expect(Object.values(keys).flat()).toHaveLength(0); expect(frames).toHaveLength(0);
  });

  it('takes 1, 2 and 3 from a keyboard, and nothing while paused', () => {
    const s = show(), key = (k: string): void => keys.keydown!.forEach((f) => f({ key: k }));
    s.pause(true); key('2'); expect(s.phase()).toBe('call');
    s.pause(false); key('2'); expect(s.contest().rounds[0]!.turns[0]!.move).toBe('solid');
  });
});

describe('what it takes', () => {
  it('refuses one that is over, or a rider nobody can draw, and leaves nothing behind', () => {
    let over = fresh('hats'); while (!contestOver(over)) over = playRound(over);
    expect(() => show({ contest: over })).toThrow(/over/);
    expect(() => show({ figures: { [me.id]: figures[me.id]! } })).toThrow(/looks like/);
    expect((document.body as unknown as StubNode).childNodes).toHaveLength(0);
  });

  it('opens a half-played one where it was left', () => {
    const half = playRound(playRound(fresh('dragons'))), s = show({ contest: half });
    run(100);
    expect(node(s).querySelector('.oc-badge')!.textContent).toBe('Round 3 of 4');
    expect(node(s).querySelector('.oc-score')!.textContent).toBe(String(half.standings[me.id]!.score));
  });
});

describe('the film', () => {
  it('keeps each score back until its turn lands, and ends on the real one', () => {
    const before = fresh('hats', 8), after = play(before, 'solid'), film = filmOf(before, after);
    for (const b of film.beats) {
      expect(shownAt(film, b.lands - 1, b.turn.id)).toMatchObject({ score: 0, gained: null });
      expect(shownAt(film, b.lands, b.turn.id)).toMatchObject({ score: b.turn.gained, gained: b.turn.gained });
    }
    for (const p of people) expect(shownAt(film, film.length, p.id)).toMatchObject(after.standings[p.id]!);
  });

  it('shows every round that goes by once your knight is out', () => {
    let found = 0;
    for (let seed = 1; seed < 60; seed++) {
      const before = fresh('pies', seed), after = play(before, 'bold');
      if (!after.rounds[0]!.turns[0]!.mishap || after.rounds.length < 3) continue;
      found++;
      const film = filmOf(before, after);
      expect(film.beats.map((b) => b.turn)).toEqual(after.rounds.flatMap((r) => r.turns));
      for (const p of people) expect(shownAt(film, film.length, p.id)).toMatchObject(after.standings[p.id]!);
      expect(shownAt(film, film.length, me.id).out).toBe(true);
    }
    expect(found).toBeGreaterThan(0);
  });
});

describe('the pie table and the saddle', () => {
  const pose = (move: Move, at: number, mishap = false, strain = 0): Pose => ({
    act: { move, at, mishap }, last: null, cue: null, strain, out: false, fell: false, scored: false, lead: 0, won: false,
  });

  it('holds a pinch, takes two scoops, or lifts the whole pie, no matter how it ends', () => {
    for (const mishap of [true, false]) {
      const eating = (move: Move, at: number) => meal(pose(move, at * FILM.lands, mishap), false);
      expect(eating('safe', 0.5)).toMatchObject({ bite: 'pinch', lift: 0.7 });
      expect(eating('safe', 0.75)).toEqual(eating('safe', 0.5));
      expect([0.29, 0.57, 0.95].map((at) => eating('solid', at).lift)).toEqual([1, 0, 1]);
      expect(eating('bold', 0.95)).toMatchObject({ bite: 'whole', lift: 1, eaten: 0 });
      expect(eating('bold', 1).bite).toBe(mishap ? 'wince' : 'gulp');
    }
    expect(meal(pose('bold', 0.7, false, 52), false).bite).toBe('full');
    expect(meal(pose('bold', 0.7, false, 26), false).bite).toBe('cheer');
  });

  it('keeps the three dragon calls distinct and never races on a refusal', () => {
    for (const mishap of [true, false]) {
      const before = MOVES.map((m) => flight(pose(m, FILM.lands - 0.001, mishap), 0, false).ride);
      expect(before).toEqual(['offer', 'grip', 'spur']);
      expect(flight(pose('bold', FILM.lands, mishap), 0, false).ride).toBe(mishap ? 'brake' : 'race');
    }
    for (let i = 42; i < 100; i++) expect(flight(pose('bold', i / 100, true), 0, false).dx).toBeLessThanOrEqual(0);
  });

  it('uses the actual caption for the prop and the landing', () => {
    for (const [move, seed, cue] of [
      ['safe', 12, 'sausage'], ['safe', 4, 'scratch'], ['safe', 90, 'bag'], ['solid', 30, 'pond'], ['solid', 43, 'cloud'], ['bold', 12, 'nap'],
    ] as const) {
      const game = openLab({ contest: 'dragons', knight: 'iri', seed });
      const film = filmOf(currentContest(game)!, makeMove(game, move).contest), beat = film.beats[0]!;
      expect(beat.cue).toBe(cue);
      const at = (n: number) => flight({ ...pose(move, n, beat.turn.mishap), cue: beat.cue }, 0, false);
      expect(at(0.4).snack).toBe(cue === 'sausage' || cue === 'bag' ? cue : null);
      expect(at(FILM.lands).snack).toBeNull();
      expect(at(0.86).napping).toBe(cue === 'nap');
      expect(at(0.86).grounded).toBe(beat.turn.mishap && cue !== 'cloud');
    }
  });

  it('holds one calm frame on each side of the outcome', () => {
    for (const move of MOVES) for (const mishap of [true, false]) for (const [a, b] of [[0.03, 0.4], [0.42, 0.96]]) {
      expect(meal(pose(move, a, mishap), true)).toEqual(meal(pose(move, b, mishap), true));
      expect(flight(pose(move, a, mishap), 0, true)).toEqual(flight(pose(move, b, mishap), 400, true));
    }
  });

  it('plays every remaining turn at the original pace after Torra exits on the first pie', () => {
    const game = openLab({ contest: 'pies', knight: 'torra', seed: 12 });
    const before = currentContest(game)!, after = makeMove(game, 'bold').contest, film = filmOf(before, after);
    expect(after.rounds).toHaveLength(5);
    expect(film.beats[0]!.turn.mishap).toBe(true);
    const s = show({ contest: before, figures: figuresIn(game), onCall: () => after });
    pick(s, 'bold');
    for (const b of film.beats) {
      expect(said(s)).toBe(b.turn.line);
      expect(b.to - b.from).toBe(700 + b.turn.line.length * 15);
      expect(b.lands).toBe(b.from + (b.to - b.from) * 0.42);
      run(b.to - now);
    }
    expect(s.phase()).toBe('after');
    expect(s.contest()).toEqual(after);
  });
});

describe('the poetry audience and the Hat Shoot targets', () => {
  function staged(id: 'poetry' | 'hats', move: Move, seed: number) {
    const game = openLab({ contest: id, knight: id === 'poetry' ? 'pip' : 'cael', seed });
    const film = filmOf(currentContest(game)!, makeMove(game, move).contest), { cue, turn } = film.beats[0]!;
    return (at: number): Pose => ({
      act: { move, at, mishap: turn.mishap }, last: null, cue, strain: 0,
      out: false, fell: false, scored: false, lead: 0, won: false,
    });
  }

  it('holds the room until the line lands and throws a turnip only for the recorded turnip', () => {
    for (const [move, seed, response] of [
      ['safe', 12, 'moon'], ['solid', 12, 'pause'], ['bold', 12, 'cheers'],
      ['safe', 16, 'ham'], ['solid', 45, 'heckle'], ['bold', 7, 'mother'], ['bold', 24, 'turnip'],
    ] as const) {
      const at = staged('poetry', move, seed);
      for (const calm of [true, false]) {
        expect(reading(at(FILM.lands - 0.001), calm)).toMatchObject({ response: null, flub: false });
        expect(reading(at(FILM.lands), calm)).toMatchObject({ response, flub: seed !== 12 });
      }
      expect(reading(at(0.45), true)).toEqual(reading(at(0.81), true));
    }
  });

  it('aims at separate rows and keeps the correct hats on every miss', () => {
    const near = shot(staged('hats', 'safe', 12)(0.2), false);
    const far = shot(staged('hats', 'solid', 12)(0.2), false);
    expect(far.x).toBeGreaterThan(near.x);
    expect(far.y).toBeLessThan(near.y);
    for (const [move, seed, response] of [
      ['safe', 105, 'root'], ['solid', 9, 'fence'], ['bold', 1, 'judge'], ['bold', 6, 'crack'],
    ] as const) {
      const at = staged('hats', move, seed);
      for (const calm of [true, false]) {
        expect(shot(at(0.25), calm)).toMatchObject({ back: move === 'bold', hit: false, response: null, fly: 0 });
        expect(shot(at(0.72), calm)).toMatchObject({ hit: false, response, fly: 0 });
      }
    }
    for (const [move, seed, count] of [['safe', 12, 1], ['solid', 3, 2], ['bold', 12, 3]] as const) {
      const at = staged('hats', move, seed);
      expect(shot(at(FILM.lands - 0.001), false)).toMatchObject({ count, hit: false, fly: 0 });
      expect(shot(at(FILM.lands), false)).toMatchObject({ count, hit: true });
      expect(shot(at(0.65), false).fly).toBeGreaterThan(0);
      expect(shot(at(0.45), true)).toEqual(shot(at(0.81), true));
    }
  });

  it('draws a generated face and a trophy hat without changing either', () => {
    const recruit = figures[me.id]!, prize = wearing(recruit, { headgear: 'antlers', house: 'emerald', metal: 'silver' });
    const ink = new Set<string>(), pose = staged('hats', 'bold', 12);
    for (const who of [recruit, prize]) {
      const original = JSON.stringify(who);
      for (const move of MOVES) ink.add(poet(who, move, 2, null, false, 0).art.data.join());
      for (const time of [0.2, 0.8]) ink.add(trickShot(who, shot(pose(time), false), true, 0).art.data.join());
      expect(JSON.stringify(who)).toBe(original);
    }
    expect(ink.size).toBe(10);
  });
});

describe('a competition from the entry desk to the prizes', () => {
  it('can be saved and opened again between any two moves', () => {
    const rivals = rivalHouses(4, 1, 'lastlight-teal');
    for (const competition of CONTEST_IDS) {
      const entry = enter({ id: 'o', competition, season: 1, week: 2, seed: 6 }, { house: 'lastlight-teal', crowns: 99, renown: 99 }, [{ ...me, house: 'lastlight-teal' }], rivals);
      if (!entry.ok) throw new Error(entry.message);
      let saved: string = JSON.stringify(entry.competition);
      const load = (): Competition => JSON.parse(saved) as Competition;
      while (!isOver(load())) {
        const c = load(), s = show({ contest: currentContest(c)!, figures: figuresIn({ ...c, entrants: c.entrants }), onCall: (m) => { const next = makeMove(c, m); saved = JSON.stringify(next.competition); return next.contest; } });
        pick(s, 'safe'); s.close();
        expect(currentContest(load())).toEqual(s.contest());
      }
    }
  });

  it('the lab gives a passer-by the same face every time', () => {
    for (let seed = 1; seed < 12; seed++) {
      const c = openLab({ contest: 'hats', knight: 'torra', seed }), a = figuresIn(c), b = figuresIn(c);
      for (const e of c.entrants) expect(figureKey(a[e.id]!)).toBe(figureKey(b[e.id]!));
    }
  });
});

it('keeps to the phone comfort rules', () => { expect(comfortProblems(CONTEST_CSS)).toEqual([]); });

it('stands everybody clear of a notch, in one row or two', () => {
  for (const id of CONTEST_IDS) for (const [w, h] of [[844, 390], [390, 844]] as const) {
    const stage = new ContestStage(document.createElement('canvas'), id, people.map((p) => figures[p.id]!), true);
    for (const s of stage.resize(w, h, 84, h - 110, 38, 47, w - 47)) { expect(s.x - s.w / 2).toBeGreaterThanOrEqual(46.9); expect(s.x + s.w / 2).toBeLessThanOrEqual(w - 46.9); }
  }
});
