// The Popinjay as a game screen (src/knights/popinjay): who it takes, what it reports, picking it up part
// way, and the drawings it needs.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ARCHER_SIZE, archerFrame, DRAWN, KNIGHT_IDS, KNIGHTS, PARROT_SIZE, parrotArt, type Figure } from '../../src/art/knights';
import type { PixelBuffer } from '../../src/art/pixel';
import { ARCHERY_TUNING, feathersLeft, nextTurn, shoot, skipTo, STANDS, type Popinjay, type Shot, type Stand } from '../../src/knights/archery';
import { makeRecruit } from '../../src/knights/people';
import { openPopinjay, type PopinjayScreen, type PopinjayScreenOptions } from '../../src/knights/popinjay';
import { AIM, arrowAt, filmOf, PARROT, pullAt, swingAt } from '../../src/knights/popinjay/film';
import { standNote } from '../../src/knights/popinjay/screen';
import { POPINJAY_CSS } from '../../src/knights/popinjay/style';
import { currentPopinjay, isOver, makeShot, settle, type Competition } from '../../src/knights/tourney';
import { comfortProblems } from '../../src/knights/ui/rules';
import { hashFor, open as openLab, stateFromHash } from '../../src/labs/knights/popinjay/state';
import { popinjayLabRequested } from '../../src/labs/knights/route';
import { StubNode, stubDocument } from '../ui/stubDom';
import { open as enter } from './tourneyBots';

const ctx = new Proxy({}, { get: (_t, k) => (k === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => undefined), set: () => true });
let frames: ((now: number) => void)[] = [], now = 0, screens: PopinjayScreen[] = [];
const keys: Record<string, ((e: unknown) => void)[]> = {};
beforeEach(() => {
  stubDocument(); frames = []; now = 0; screens = [];
  for (const k of Object.keys(keys)) delete keys[k];
  vi.spyOn(StubNode.prototype, 'getContext').mockReturnValue(ctx as never);
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('Image', class {});
  vi.stubGlobal('window', {
    devicePixelRatio: 1, addEventListener: (k: string, f: (e: unknown) => void) => { (keys[k] ??= []).push(f); },
    removeEventListener: (k: string, f: (e: unknown) => void) => { keys[k] = (keys[k] ?? []).filter((x) => x !== f); },
  });
  vi.stubGlobal('requestAnimationFrame', (f: (n: number) => void) => frames.push(f));
  vi.stubGlobal('cancelAnimationFrame', () => { frames = []; });
});
afterEach(() => { for (const s of screens) s.close(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const lab = openLab({ knight: 'cael', seed: 12 });
const show = (o: Partial<PopinjayScreenOptions> = {}): PopinjayScreen => {
  const s = openPopinjay(document.body, { ...lab, me: 'cael', onCall: (stand, g) => skipTo(shoot(g, stand), 'cael'), endings: [{ label: 'Continue', act: () => {} }], ...o });
  screens.push(s);
  return s;
};
const node = (s: PopinjayScreen): StubNode => s.root as unknown as StubNode;
const call = (s: PopinjayScreen, stand: Stand): void => node(s).querySelector(`[data-stand="${stand}"]`)!.click();
const press = (s: PopinjayScreen, label: string): void => node(s).all().find((n) => n.tagName === 'BUTTON' && n.textContent === label)!.click();
const run = (ms: number): void => { for (const end = now + ms; now < end;) { now += 100; frames.splice(0).forEach((f) => f(now)); } };
/** The archers before you have shot by now. */
const settleIn = (s: PopinjayScreen): void => { if (s.phase() === 'film') press(s, 'Skip to my turn'); };
const said = (s: PopinjayScreen): string => node(s).querySelector('.pj-caller')!.textContent;

describe('who can shoot', () => {
  it('takes strangers in the colours they came in', () => {
    const figures: Record<string, Figure> = { ...lab.figures, ...Object.fromEntries(lab.game.archers.filter((a) => a.id !== 'cael').map((a, i) => [a.id, makeRecruit(20 + i)])) };
    const s = show({ figures, occasion: 'Week 3' });
    run(300);
    for (const a of lab.game.archers) expect(node(s).words()).toContain(a.name);
    expect(node(s).words()).toContain('Week 3');
  });

  it('refuses a missing look, somebody else\'s turn or a finished contest, and leaves nothing behind', () => {
    let over: Popinjay = lab.game; while (!over.verdict) over = shoot(over);
    const { cael: _gone, ...others } = lab.figures;
    expect(() => show({ figures: others })).toThrow(/Cael/);
    expect(() => show({ me: lab.game.archers.find((a) => a.id !== 'cael')!.id })).toThrow(/turn/);
    expect(() => show({ game: over })).toThrow(/over/);
    expect((document.body as unknown as StubNode).childNodes).toHaveLength(0);
    expect((document.head as unknown as StubNode).childNodes).toHaveLength(0);
  });
});

describe('reporting each call', () => {
  it('asks once, before the arrow flies, with the contest as it stood', () => {
    const calls: [Stand, number][] = [], s = show({ onCall: (stand, g) => { calls.push([stand, g.shots.length]); return skipTo(shoot(g, stand), 'cael'); } });
    settleIn(s); call(s, 'far');
    keys['keydown']!.forEach((f) => f({ key: '1' }));
    expect(calls).toEqual([['far', lab.game.shots.length]]);
    expect(s.phase()).toBe('film');
  });

  it('stays on the choice when it could not be saved, and lets the player try again', () => {
    let ok = false;
    const s = show({ onCall: (stand, g) => (ok ? skipTo(shoot(g, stand), 'cael') : null) });
    settleIn(s); call(s, 'near'); expect(s.phase()).toBe('call'); expect(s.game()).toBe(lab.game);
    ok = true; keys['keydown']!.forEach((f) => f({ key: '1' })); expect(s.phase()).toBe('film');
  });

  it('will not show an arrow other than the one called, or stop at somebody else', () => {
    for (const wrong of [(g: Popinjay) => g, (g: Popinjay) => skipTo(shoot(g, 'far'), 'cael'), (g: Popinjay) => ({ ...skipTo(shoot(g, 'near'), 'cael'), seed: 99 }), (g: Popinjay) => shoot(g, 'near')]) {
      const s = show({ onCall: (_c, g) => wrong(g) });
      settleIn(s); expect(() => call(s, 'near')).toThrow(/onCall/); expect(s.phase()).toBe('call');
    }
  });

  it('can be closed from inside the call', () => {
    const s: PopinjayScreen = show({ onCall: (stand, g) => { s.close(); return skipTo(shoot(g, stand), 'cael'); } });
    settleIn(s); call(s, 'near');
    expect((document.body as unknown as StubNode).childNodes).toHaveLength(0); expect(keys['keydown']).toEqual([]);
  });
});

describe('watching', () => {
  it('does not give away a shot before it lands', () => {
    const s = show(); settleIn(s); call(s, 'near');
    const mine = s.game().shots[lab.game.shots.length]!;
    run(300); expect(said(s)).toBe('Cael steps up.');
    run(1400); expect(said(s)).toBe(mine.headline);
  });

  it('plays everyone else, then asks again, and skipping gets to the same place', () => {
    const slow = show(), quick = show();
    for (const s of [slow, quick]) { settleIn(s); call(s, 'near'); }
    press(quick, 'Skip to my turn'); expect(quick.phase()).toBe('call');
    run(3000); expect(slow.phase()).toBe('film');
    run(20_000); expect(slow.phase()).toBe('call'); expect(slow.game()).toEqual(quick.game());
  });

  it('picks up part way without showing old arrows again', () => {
    const later = skipTo(shoot(lab.game, 'near'), 'cael'), s = show({ game: later });
    run(100);
    expect(s.phase()).toBe('call'); expect(node(s).words()).toContain(`${feathersLeft(later)} feather`);
  });

  it('offers what comes next only at the end', () => {
    const done = vi.fn(), s = show({ endings: [{ label: 'Bracket', act: () => {} }, { label: 'Continue', act: done }] });
    for (let i = 0; i < 90 && s.phase() !== 'over'; i++) { if (s.phase() === 'call') { expect(node(s).words()).not.toContain('Continue'); call(s, 'near'); } else run(2000); }
    expect(s.phase()).toBe('over'); run(100);
    expect(said(s)).toBe(s.game().verdict!.text);
    press(s, 'Continue'); expect(done).toHaveBeenCalledWith(s.game());
  });
});

describe('a competition from the calendar', () => {
  it('plays through, saving before every arrow', () => {
    const cael = { id: 'cael', name: 'Cael', house: 'lastlight-teal', order: 'Archer', stats: KNIGHTS.cael.stats } as const;
    let c: Competition = enter('popinjay', 4, [cael]);
    const { me, game } = currentPopinjay(c)!, figures = Object.fromEntries(game.archers.map((a, i) => [a.id, i ? makeRecruit(i) : KNIGHTS.cael]));
    const s = show({ me, game, figures, onCall: (stand) => { const next = makeShot(c, stand); c = JSON.parse(JSON.stringify(next.competition)) as Competition; return next.game; } });
    for (let i = 0; i < 90 && s.phase() !== 'over'; i++) { if (s.phase() === 'call') { call(s, 'middle'); expect(currentPopinjay(c)!.game).toEqual(s.game()); } else run(3000); }
    expect(isOver(c)).toBe(true); expect(settle(c).finishes).toHaveLength(1);
    expect(currentPopinjay(enter('pies'))).toBeNull(); expect(() => makeShot(enter('pies'), 'near')).toThrow();
  });
});

describe('the choices', () => {
  it('say the real chance, and what a hit would leave', () => {
    const turn = nextTurn(lab.game)!, { text, wins } = standNote(turn, 'near');
    expect(text).toBe(`${Math.round(turn.chances.near * 100)}% to hit, leaves ${turn.left - 1}`); expect(wins).toBe(false);
    for (const stand of STANDS) expect(standNote({ left: ARCHERY_TUNING.stands[stand].feathers, chances: turn.chances }, stand)).toMatchObject({ wins: true, text: expect.stringMatching(/to win it$/) as string });
  });
  it('keep to the phone rules', () => { expect(comfortProblems(POPINJAY_CSS)).toEqual([]); });
});

describe('an arrow', () => {
  const shot = (o: Partial<Shot>): Shot => ({ ...lab.game.shots[0]!, reasons: [], ...o });
  it('reaches the parrot when it hits and goes past when it does not', () => {
    for (const stand of STANDS) for (let at = 0; at < 4; at++) {
      const hit = filmOf(shot({ stand, hit: true }), at, false), miss = filmOf(shot({ stand, hit: false }), at, false), end = arrowAt(hit, hit.strike - 1)!;
      expect(Math.hypot(end.x - PARROT.x, end.y - PARROT.y)).toBeLessThan(4);
      expect(arrowAt(hit, hit.strike)).toBeNull(); expect(arrowAt(hit, hit.loose - 1)).toBeNull();
      const by = arrowAt(miss, miss.strike)!; expect(Math.abs(by.y - PARROT.y)).toBeGreaterThan(20);
      expect(arrowAt(miss, miss.strike + 400)!.x).toBeGreaterThan(20);
      expect(pullAt(hit, hit.loose - 1)).toBe(1); expect(swingAt(miss, miss.strike + 80)).toBe(0); expect(swingAt(hit, hit.strike + 80)).not.toBe(0);
    }
  });
  it('is not flown at all when motion is reduced', () => {
    const f = filmOf(shot({ hit: true }), 0, true);
    expect(f.arrive).toBe(0); for (let t = 0; t < f.length; t += 50) expect(arrowAt(f, t)).toBeNull();
  });
});

describe('the drawings', () => {
  const solid = (b: PixelBuffer, x: number, y: number): boolean => b.data[(y * b.w + x) * 4 + 3]! > 0;
  const inside = (b: PixelBuffer): boolean => {
    for (let x = 0; x < b.w; x++) if (solid(b, x, 0) || solid(b, x, b.h - 1)) return false;
    for (let y = 0; y < b.h; y++) if (solid(b, 0, y) || solid(b, b.w - 1, y)) return false;
    return true;
  };
  it('keep every archer and bow inside the frame', () => {
    for (const id of KNIGHT_IDS) for (const stand of STANDS) for (const draw of [0, DRAWN]) {
      const b = archerFrame(KNIGHTS[id], { house: 'emerald', draw, aim: AIM[stand], nocked: true });
      expect([b.w, b.h]).toEqual([ARCHER_SIZE.w, ARCHER_SIZE.h]); expect(inside(b), `${id} ${stand} ${draw}`).toBe(true);
    }
  });
  it('take a feather off the parrot each time', () => {
    const all = Array.from({ length: ARCHERY_TUNING.feathers + 1 }, (_, n) => parrotArt(n));
    for (const b of all) { expect(b.w).toBe(PARROT_SIZE.w); expect(inside(b)).toBe(true); }
    for (let n = 1; n < all.length; n++) expect(all[n]!.data).not.toEqual(all[n - 1]!.data);
  });
});

describe('#popinjaylab', () => {
  it('keeps the knight and the dice in the address', () => {
    expect(popinjayLabRequested('#popinjaylab?seed=4')).toBe(true); expect(popinjayLabRequested('#popinjaylabs')).toBe(false);
    const s = { knight: 'iri', seed: 77 } as const;
    expect(stateFromHash(hashFor(s), 1)).toEqual(s); expect(stateFromHash('#popinjaylab?knight=bob&seed=-2', 5)).toEqual({ knight: 'cael', seed: 5 });
  });
});
