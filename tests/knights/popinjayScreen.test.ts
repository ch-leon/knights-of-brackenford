// The Popinjay as a game screen (src/knights/popinjay): who it takes, what it reports, picking it up part
// way, and the drawings it needs.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ARCHER_SIZE, archerFrame, DRAWN, KNIGHT_IDS, KNIGHTS, PARROT_SIZE, parrotArt, type Figure } from '../../src/art/knights';
import { arrowArt, bowPose, SHAFT } from '../../src/art/knights/archer';
import { kit, torsoAt } from '../../src/art/knights/body';
import { livery } from '../../src/art/knights/palette';
import { featherArt, pinOf } from '../../src/art/knights/parrot';
import type { PixelBuffer } from '../../src/art/pixel';
import { ARCHERY_TUNING, feathersLeft, nextTurn, shoot, skipTo, STANDS, type Popinjay, type Shot, type Stand } from '../../src/knights/archery';
import { makeRecruit } from '../../src/knights/people';
import { openPopinjay, type PopinjayScreen, type PopinjayScreenOptions } from '../../src/knights/popinjay';
import { AIM, arrowAt, bowAt, feathersAt, filmOf, PARROT, PEG_Y, pullAt, STAND_X, swingAt, type Film } from '../../src/knights/popinjay/film';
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
const run = (ms: number): void => { for (const end = now + ms; now < end;) { now = Math.min(end, now + 100); frames.splice(0).forEach((f) => f(now)); } };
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
    run(1800);
    expect(s.phase()).toBe('call'); expect(node(s).querySelector('[data-stand="near"]')).toBeTruthy();
    expect(node(s).words()).toContain(`${feathersLeft(lab.game)} feathers`);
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
  it('changes the caller, score and bird together at strike, including with reduced motion', () => {
    for (const calm of [false, true]) {
      vi.stubGlobal('matchMedia', () => ({ matches: calm }));
      const s = show(); settleIn(s); call(s, 'middle');
      const at = lab.game.shots.length, mine = s.game().shots[at]!, f = filmOf(mine, at, calm);
      const count = () => node(s).querySelector('.pj-tag')!.textContent;
      const score = () => node(s).querySelector('.is-mine')!.querySelector('.pj-took')!.textContent;
      run(f.strike - 1);
      expect(said(s)).toBe('Cael steps up.'); expect(score()).toBe('Took 0'); expect(count()).toContain('14 feathers');
      run(1);
      expect(said(s)).toBe(mine.headline); expect(score()).toBe('Took 2'); expect(count()).toContain('12 feathers');
      expect(node(s).words()).toContain(mine.reasons[0]!.text);
      s.close();
    }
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
    expect(said(s)).toContain('Cael again'); expect(s.game()).toEqual(later);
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
  const held = (f: Film, figure: Figure = KNIGHTS.cael) => bowPose(figure, { house: 'emerald', ...bowAt(f, f.loose - 1) });
  const flying = (f: Film, t: number) => arrowAt(f, t, held(f).tip);

  it('keeps the string on the hand and transfers exactly one shaft at loose, even in plate', () => {
    const recruit = makeRecruit(77);
    const plate: Figure = { ...recruit, look: { ...recruit.look, armour: 'plate' } };
    for (const figure of [KNIGHTS.cael, KNIGHTS.bram, KNIGHTS.pip, recruit, plate]) for (const stand of STANDS) {
      const f = filmOf(shot({ stand, hit: true }), 0, false), { tip } = held(f, figure);
      expect(bowAt(f, f.arrive).action).toBe('plant');
      for (const t of [f.arrive, f.arrive + 120, f.arrive + 225, f.arrive + 325, f.loose - 1]) {
        const bow = bowAt(f, t), { pose, nock } = bowPose(figure, { house: 'emerald', ...bow });
        const { nearShoulder } = torsoAt(kit(figure, livery('emerald')).f, pose);
        expect(nearShoulder[0] + pose.near[0]).toBeCloseTo(nock[0]);
        expect(nearShoulder[1] + pose.near[1]).toBeCloseTo(nock[1]);
        expect(bow.nocked).toBe(true); expect(arrowAt(f, t, tip)).toBeNull();
      }
      for (const dt of [0, 16, 32, 48]) {
        const bow = bowAt(f, f.loose + dt), { nock } = bowPose(figure, { house: 'emerald', ...bow });
        const arrow = arrowAt(f, f.loose + dt, tip)!;
        expect(bow.nocked).toBe(false);
        expect(arrow.angle).toBeCloseTo(-AIM[stand] * Math.PI / 180);
        expect(arrow.x - STAND_X[stand] - SHAFT * Math.cos(arrow.angle)).toBeCloseTo(nock[0]);
        expect(arrow.y - SHAFT * Math.sin(arrow.angle)).toBeCloseTo(nock[1]);
      }
      expect(bowAt(f, f.loose + 100)).toMatchObject({ action: 'follow', draw: 0, nocked: false });
      expect(bowAt(f, f.length - 1).action).toBe('rest');
    }
  });

  it('detaches just the pins the recorded shot removed, including the last one', () => {
    for (const [left, feathers] of [[0, 1], [1, 2], [8, 3], [13, 3]] as const) {
      const f = filmOf(shot({ hit: true, feathers }), 0, false);
      expect(feathersAt(f, f.strike - 1, left + feathers)).toEqual([]);
      const loose = feathersAt(f, f.strike, left);
      expect(loose).toHaveLength(feathers);
      loose.forEach((p, i) => {
        const [[x, y], angle] = pinOf(left + i);
        expect(p).toMatchObject({ id: left + i, x, y: PEG_Y + y, rotation: angle * Math.PI / 180 });
      });
      expect(feathersAt(f, f.strike + 180, left)).toHaveLength(feathers);
      expect(feathersAt(f, f.length - 1, left)).toEqual([]);
    }
  });

  it('reaches the parrot when it hits and goes past when it does not', () => {
    for (const stand of STANDS) for (let at = 0; at < 4; at++) {
      const hit = filmOf(shot({ stand, hit: true }), at, false), miss = filmOf(shot({ stand, hit: false }), at, false), end = flying(hit, hit.strike - 1)!;
      expect(Math.hypot(end.x - PARROT.x, end.y - PARROT.y)).toBeLessThan(4);
      expect(flying(hit, hit.strike)).toBeNull(); expect(flying(hit, hit.loose - 1)).toBeNull();
      expect(feathersAt(miss, miss.strike + 100, 16)).toEqual([]);
      const by = flying(miss, miss.strike)!; expect(Math.abs(by.y - PARROT.y)).toBeGreaterThan(20);
      expect(flying(miss, miss.strike + 400)!.x).toBeGreaterThan(20);
      expect(pullAt(hit, hit.loose - 1)).toBe(1); expect(swingAt(miss, miss.strike + 80)).toBe(0); expect(swingAt(hit, hit.strike + 80)).not.toBe(0);
    }
  });
  it('is not flown at all when motion is reduced', () => {
    const f = filmOf(shot({ hit: true }), 0, true);
    expect(bowAt(f, 0)).toEqual(bowAt(f, f.loose - 1));
    expect(bowAt(f, f.strike).action).toBe('rest');
    expect(feathersAt(f, f.strike + 80, 5)).toEqual([]);
    expect(swingAt(f, f.strike + 80)).toBe(0);
    expect(f.arrive).toBe(0); for (let t = 0; t < f.length; t += 50) expect(flying(f, t)).toBeNull();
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
  it('fit the new actions, arrows and detached plumes in their sprites', () => {
    for (const stand of STANDS) {
      const f = filmOf({ ...lab.game.shots[0]!, stand }, 0, false);
      for (const t of [50, f.arrive, f.loose - 1, f.loose + 32, f.loose + 120, f.strike + 200, f.strike + 500]) {
        for (const figure of [KNIGHTS.bram, KNIGHTS.iri, makeRecruit(77)]) {
          expect(inside(archerFrame(figure, { house: 'emerald', ...bowAt(f, t) }))).toBe(true);
        }
      }
    }
    for (let i = 0; i < ARCHERY_TUNING.feathers; i++) expect(inside(featherArt(i))).toBe(true);
    for (let angle = -90; angle <= 90; angle++) expect(inside(arrowArt(angle)), String(angle)).toBe(true);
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
