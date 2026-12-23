// The odd contests as a game screen (src/knights/contest/screen): who it takes, what it reports, and picking up part way.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { figureKey, HOUSE_IDS } from '../../src/art/knights';
import { CONTEST_IDS, contestOver, MOVES, playRound, prospect, ranking, startContest, type Contest, type ContestId, type Move } from '../../src/knights/contest';
import { openContest, type ContestScreen, type ContestScreenOptions } from '../../src/knights/contest/screen';
import { filmOf, shownAt } from '../../src/knights/contest/screen/film';
import { ContestStage } from '../../src/knights/contest/screen/stage';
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
