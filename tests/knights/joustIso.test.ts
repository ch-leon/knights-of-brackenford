// The isometric camera on the joust: its switch, its art, and that it shows the same film as side-on.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bareheaded, FIDGETS, frameCount, knightFrame, NERVES, SIZES, KNIGHT_IDS, KNIGHTS, type State } from '../../src/art/knights';
import { AIR_FRAMES, JOUST_DAZED, JOUST_FALL_FRAMES, joustFallFrame } from '../../src/art/knights/fall';
import { HELMET_STEPS } from '../../src/art/knights/helmet';
import { stanceAt } from '../../src/art/knights/horse';
import { HEADINGS, ISO_SIZE, isoFallFrame, isoHorseFrame, isoKey, isoKnightFrame, project, type IsoSpec } from '../../src/art/knights/iso';
import { dressed } from '../../src/knights/armoury/dress';
import { personOf } from '../../src/labs/knights/folk';
import { TILE_H, TILE_W } from '../../src/config';
import { LANE } from '../../src/knights/joust/backdrop';
import { IsoView, isoSpot } from '../../src/knights/joust/isoView';
import { ISO_LANE } from '../../src/knights/joust/isoYard';
import { JoustScene } from '../../src/knights/joust/scene';
import { facing, filmTime, landingTime, riderAt, scriptFor } from '../../src/knights/joust/script';
import { SideView } from '../../src/knights/joust/sideView';
import { boutFromHash, hashFor, kitsFrom, matchFor } from '../../src/labs/knights/joust/state';
import { measuredIso } from '../../src/art/knights/iso/sprite';
import { measuredFigure } from '../../src/art/knights/sprite';
import { strikePose } from '../../src/knights/joust/impact';
import { Particles } from '../../src/knights/joust/particles';
import * as motion from '../../src/knights/ui/motion';
import { castOf, plantedHind, type Moment, type Plate } from '../../src/knights/joust/view';
import { other, ridePass, SIDES, tellOf, type JoustMatch } from '../../src/match/joust';

const opaque = (d: Uint8ClampedArray): number => { let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; };
const bout = { left: 'torra', right: 'bram', seed: 2 } as const;
/** Seed 2, spurring: Bram is unhorsed on the first pass, so the film has a hit, a fall and a cheer in it. */
const fall = (): JoustMatch => ridePass(matchFor(bout), { left: 'spur' });

type Seen = Omit<Moment, 'bits'>;
/** A canvas that takes every call and draws nothing. */
function fakeCanvas(): unknown {
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => undefined), set: () => true });
  return { width: 1, height: 1, getContext: () => ctx };
}

describe('the Side / Iso switch', () => {
  it('opens isometric unless the address says side, and ignores nonsense', () => {
    expect(boutFromHash('#joustlab?seed=4', 1).view).toBe('iso');
    expect(boutFromHash('#joustlab?seed=4&view=side', 1).view).toBe('side');
    expect(boutFromHash('#joustlab?seed=4&view=iso', 1).view).toBe('iso');
    expect(boutFromHash('#joustlab?seed=4&view=upside-down', 1).view).toBe('iso');
  });

  it('is kept in the address without changing the bout, and is left out for the usual view', () => {
    expect(hashFor(bout, 1, 'iso')).toBe('#joustlab?left=torra&right=bram&seed=2');
    expect(hashFor(bout, 1, 'side')).toBe('#joustlab?left=torra&right=bram&seed=2&view=side');
    for (const view of ['side', 'iso'] as const) expect(boutFromHash(hashFor(bout, 2, view), 9)).toEqual({ bout, speed: 2, view, field: 'quarterday', words: false });
    expect(boutFromHash(hashFor(bout, 1, 'iso', 'quarterday', true), 9).words).toBe(true);
  });
});

describe('one film, two cameras', () => {
  beforeEach(() => { vi.stubGlobal('document', { createElement: fakeCanvas }); vi.stubGlobal('Image', class {}); });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  const watch = (view: typeof SideView | typeof IsoView): Seen[] => {
    const seen: Seen[] = [];
    vi.spyOn(view.prototype, 'paint').mockImplementation((_p: Plate, m: Moment) => { seen.push({ riders: m.riders, beat: m.beat, burst: m.burst }); });
    return seen;
  };
  const open = (view: 'side' | 'iso'): JoustScene => {
    const scene = new JoustScene(fakeCanvas() as HTMLCanvasElement, false, view);
    scene.resize(844, 390, 82, 290, 2); scene.dress(fall(), { left: KNIGHTS.torra, right: KNIGHTS.bram }); scene.play(fall());
    return scene;
  };

  it('puts both riders at the same place, pose and moment in either view', () => {
    const side = watch(SideView), iso = watch(IsoView), a = open('side'), b = open('iso');
    expect(a.film).toEqual(b.film);
    for (let t = 0; t < 7000; t += 100) for (const s of [a, b]) { s.tick(100, 16); s.draw(); }
    expect(side).toHaveLength(70);
    expect(iso).toEqual(side);
    expect(iso.some((m) => m.riders.right.fall) && iso.some((m) => m.riders.left.state === 'cheer') && iso.some((m) => m.burst)).toBe(true);
  });

  it('shows the rival\'s tell in either view, held at its clearest under reduced motion', () => {
    const m = matchFor(bout), sign = tellOf(m, 'right')!.sign;
    for (const still of [false, true]) {
      const side = watch(SideView), iso = watch(IsoView);
      for (const view of ['side', 'iso'] as const) {
        const scene = new JoustScene(fakeCanvas() as HTMLCanvasElement, still, view);
        scene.resize(844, 390, 82, 290, 2); scene.dress(m, { left: KNIGHTS.torra, right: KNIGHTS.bram }); scene.ready(m, 1, { fidget: sign, nerves: 'sweats' });
        for (let t = 0; t < 1600; t += 100) { scene.tick(100, 16); scene.draw(); }
      }
      expect(iso).toEqual(side);
      for (const seen of side) { expect(seen.riders.right.fidget).toBe(sign); expect(seen.riders.left.fidget).toBeUndefined(); expect(seen.riders.right.nerves).toBe('sweats'); expect(seen.riders.left.nerves).toBeUndefined(); }
      if (still) expect(new Set(side.map((seen) => seen.riders.right.frame))).toEqual(new Set([3]));
      vi.restoreAllMocks();
    }
  });

  it('rebuilds the same dust and impact after seeking either way, regardless of frame cadence', () => {
    const scene = new JoustScene(fakeCanvas() as HTMLCanvasElement, false, 'iso', true);
    const m = fall();
    scene.dress(m, { left: KNIGHTS.torra, right: KNIGHTS.bram }); scene.play(m);
    const read = vi.fn();
    vi.spyOn(IsoView.prototype, 'paint').mockImplementation((_p, { bits }) => {
      bits.draw({ fillRect: read } as unknown as CanvasRenderingContext2D, 0, 0, ['dust', 'spark', 'splinter']);
    });
    const picture = () => { read.mockClear(); scene.draw(); return read.mock.calls; };
    const contact = scene.film!.contact;
    scene.tick(1050, 16);
    const charging = picture();
    expect(charging.length).toBeGreaterThan(0);
    for (let left = contact - scene.time; left > 0; left -= 17) scene.tick(Math.min(17, left), 17);
    const impact = picture();
    expect(impact.length).toBeGreaterThan(charging.length);
    scene.seek(4600); scene.seek(1050);
    expect(picture()).toEqual(charging);
    scene.seek(contact);
    expect(picture()).toEqual(impact);
    scene.seek(0);
    expect(picture()).toEqual([]);
  });

  it('holds intact lances and a seated rider while sparks travel, then releases the fall once', () => {
    const seen = watch(IsoView), scene = open('iso'), { contact, stop } = scene.film!;
    const spark = vi.spyOn(Particles.prototype, 'sparks'), debris = vi.spyOn(Particles.prototype, 'splinters');
    const bits = vi.mocked(IsoView.prototype.paint);
    const frame = () => {
      scene.draw();
      const pixels = vi.fn();
      bits.mock.calls[bits.mock.calls.length - 1]![1].bits.draw({ fillRect: pixels } as unknown as CanvasRenderingContext2D, 0, 0, ['spark']);
      return pixels.mock.calls;
    };
    scene.tick(contact, 16);
    const first = frame();
    expect(first.length).toBeGreaterThan(0);
    scene.tick(0, 16); expect(frame()).toEqual(first);
    scene.tick(stop / 2, 16); expect(frame()).not.toEqual(first);
    expect(seen[seen.length - 1]!.riders.left.snapped).toBe(false);
    expect(seen[seen.length - 1]!.riders.right).toMatchObject({ jolted: false, fall: null });
    expect(debris).not.toHaveBeenCalled();
    scene.look('side'); scene.look('iso');
    scene.tick(stop / 2 + 1, 16); frame();
    expect(seen[seen.length - 1]!.riders.left.snapped).toBe(true);
    expect(seen[seen.length - 1]!.riders.right.fall).not.toBeNull();
    expect(spark).toHaveBeenCalledOnce();
    expect(debris).toHaveBeenCalledOnce();
  });

  it.each([false, true])('gates both strikes together, including through pause and view changes (calm=%s)', (still) => {
    const gate = vi.spyOn(motion, 'pageGate').mockReturnValue(true);
    const sparks = vi.spyOn(Particles.prototype, 'sparks');
    const scene = new JoustScene(fakeCanvas() as HTMLCanvasElement, still, 'iso');
    const m = ridePass(matchFor({ ...bout, seed: 4 }), { left: 'high' });
    watch(IsoView); watch(SideView);
    scene.dress(m, { left: KNIGHTS.torra, right: KNIGHTS.bram }); scene.play(m);
    scene.tick(scene.film!.contact + 80, 16); scene.draw();
    scene.tick(0, 16); scene.draw(); scene.look('side'); scene.draw();
    expect(gate).toHaveBeenCalledOnce();
    expect(sparks).toHaveBeenCalledTimes(still ? 0 : 2);
    const plate = vi.mocked(SideView.prototype.paint).mock.calls[0]![0];
    expect(plate.alpha).toBe(motion.flashAt(80, still));
    expect(plate.hits.left?.outcome).toBe('shatter');
    expect(plate.hits.right?.outcome).toBe('crack');
    const frames = vi.mocked(SideView.prototype.paint).mock.calls;
    scene.seek(scene.time); scene.draw();
    expect(frames[1]![0].alpha).toBe(plate.alpha);
    expect(gate).toHaveBeenCalledOnce();
    gate.mockReturnValue(false);
    scene.seek(scene.time - 40); scene.draw();
    expect(frames[2]![0].alpha).toBe(0);
    if (!still) expect(frames[2]![1].riders).toEqual(frames[0]![1].riders);
    scene.seek(scene.film!.contact - 1); scene.tick(81, 16); scene.draw();
    expect(frames[3]![0].alpha).toBe(0);
    expect(gate).toHaveBeenCalledTimes(3);
  });

  it('leaves a clean miss alone and deflects only the glancing shaft', () => {
    const scene = open('iso'), gate = vi.spyOn(motion, 'pageGate'), sparks = vi.spyOn(Particles.prototype, 'sparks');
    const debris = vi.spyOn(Particles.prototype, 'splinters');
    watch(IsoView);
    scene.play(ridePass(matchFor({ ...bout, seed: 67 }), { left: 'high' }));
    scene.tick(2710, 16); scene.draw();
    expect(gate).not.toHaveBeenCalled(); expect(sparks).not.toHaveBeenCalled();
    scene.play(ridePass(matchFor({ ...bout, seed: 12 }), { left: 'high' }));
    scene.tick(2770, 16); scene.draw();
    const { hits } = vi.mocked(IsoView.prototype.paint).mock.calls[1]![0];
    expect(hits.left).toBeUndefined();
    expect(strikePose(hits, 'right', 20).tip![1]).toBeLessThan(hits.right!.tip[1]);
    expect(sparks).toHaveBeenCalledOnce(); expect(debris).not.toHaveBeenCalled();
  });

  it.each([false, true])('meets the shield face in both projections with long and oak lances (swap=%s)', (swap) => {
    const gear = ['heavy.plate2.tower.oak1.low', 'fast.light.small.long.high'];
    if (swap) gear.reverse();
    const b = { ...bout, gear: gear.join('~'), seed: swap ? 43 : 7 }, kits = kitsFrom(b.gear)!;
    const m = ridePass(matchFor(b), { left: 'high' }), s = scriptFor(m, false);
    const cast = castOf(m, { left: dressed(KNIGHTS.torra, kits.left), right: dressed(KNIGHTS.bram, kits.right) });
    for (const view of [new IsoView(), new SideView()]) {
      view.dress(cast);
      const hits = view.contacts(s);
      for (const side of SIDES) {
        const { x, y, tip, outcome } = hits[side]!, target = other(side);
        const rider = riderAt(s, target, s.contact), house = cast.houses[target], knight = cast.figures[target];
        const { state, frame } = rider;
        const iso = view.id === 'iso';
        const { anchors: { guard } } = iso
          ? measuredIso({ knight, house, heading: target === 'left' ? 'toward' : 'away', state, frame })
          : measuredFigure(knight, { house, state, frame, mode: 'mounted' });
        const ground = (who: typeof side) => {
          const along = riderAt(s, who, s.contact).x;
          return iso ? isoSpot(along, ISO_LANE[who]) : { x: along, y: LANE[who] };
        };
        const a = ground(side), z = ground(target);
        expect(outcome).toBe('crack');
        expect(x).toBe(Math.round(a.x) + tip[0] * (iso ? 1 : facing(side)));
        expect(y).toBe(Math.round(a.y) + tip[1]);
        expect(Math.hypot(x - Math.round(z.x) - guard[0] * (iso ? 1 : facing(target)), y - Math.round(z.y) - guard[1])).toBeLessThan(5);
        expect(strikePose(hits, target, 0).cracked).toBeUndefined();
        expect(strikePose(hits, target, 1).cracked).toBe(true);
      }
    }
  });

  it('prepares the 30 mounted fall pictures and 16 helmet turns only for the fallen rider, and reuses them', () => {
    const faller = vi.spyOn(IsoView.prototype, 'faller'), helm = vi.spyOn(IsoView.prototype, 'helmet');
    const scene = open('iso');
    vi.spyOn(performance, 'now').mockReturnValue(0);
    scene.tick(0, 0);
    expect(faller.mock.calls).toEqual(Array.from({ length: 30 }, (_, i) => ['right', i]));
    expect(helm).toHaveBeenCalledTimes(HELMET_STEPS);
    const first = faller.mock.results.map((r) => r.value);
    scene.play(fall()); scene.tick(0, 0);
    for (const [i, frame] of first.entries()) expect(faller.mock.results[30 + i]!.value).toBe(frame);
    expect(new Set(first).size).toBe(30);
  });

  it('keeps the crowd quiet until touchdown and the horse moving after separation', () => {
    const seen = watch(IsoView), scene = open('iso'), film = scene.film!;
    const start = film.contact + film.stop;
    for (const t of [start, start + 80, start + 440, landingTime(film)! - 1, landingTime(film)!]) {
      scene.seek(t); scene.draw();
    }
    expect(seen.slice(0, -1).map((m) => m.beat)).toEqual([0, 0, 0, 0]);
    expect(seen[0]!.riders.right.fall).toBeNull();
    expect(seen[4]!.riders.right.fall?.landed).toBe(true);
    expect(seen[4]!.riders.right.x).toBeLessThan(seen[1]!.riders.right.x);
    expect(seen[4]!.riders.right.fall!.x).toBeGreaterThan(seen[1]!.riders.right.fall!.x);
  });

  it('carries straight on when the camera is changed mid-pass', () => {
    const iso = watch(IsoView), scene = open('side');
    scene.tick(1800, 16);
    const { film, time } = scene;
    scene.look('iso');
    expect(scene.looking).toBe('iso');
    expect(scene.film).toBe(film); expect(scene.time).toBe(time);
    scene.draw();
    expect(iso[0]!.riders.left).toEqual(riderAt(film!, 'left', time));
    scene.look('side');
    expect(scene.film).toBe(film); expect(scene.time).toBe(time);
  });
});

describe('the isometric camera', () => {
  it('runs the lane along the village grid', () => {
    const a = isoSpot(0), b = isoSpot(100), c = isoSpot(0, 100);
    expect((b.y - a.y) / (b.x - a.x)).toBeCloseTo(TILE_H / TILE_W);
    expect((c.y - a.y) / (c.x - a.x)).toBeCloseTo(-TILE_H / TILE_W);
    // A rider's own length lies along the lane they ride.
    for (const h of HEADINGS) { const [x, y] = project(h, 10, 0, 0); expect(y / x).toBeCloseTo(TILE_H / TILE_W); }
  });

  it('keeps both riders in shot, clear of the scoreboard and the buttons, for the clash', () => {
    const view = new IsoView(), s = scriptFor(fall(), false), shot = view.shoot(s, s.contact), zoom = 208 / shot.tall;
    expect(view.shoot(s, s.contact).tall).toBeLessThan(view.shootWaiting(3000, false, false).tall);
    for (const side of SIDES) {
      const r = isoSpot(riderAt(s, side, s.contact).x, ISO_LANE[side]);
      expect(Math.abs(r.x - shot.x) * zoom).toBeLessThan(844 / 2 - 60);
      // Hooves above the dock, helmet below the caller.
      expect(r.y).toBeLessThan(shot.y + 6); expect(shot.y - (r.y - 82)).toBeLessThan(shot.tall);
    }
  });

  it('never moves under reduced motion', () => {
    const view = new IsoView(), s = scriptFor(fall(), true);
    expect(view.shoot(s, 0)).toEqual(view.shoot(s, s.contact)); expect(view.shoot(s, 0)).toEqual(view.shoot(s, s.length));
    expect(view.shootWaiting(0, true, true)).toEqual(view.shootWaiting(5000, true, true));
  });
});

describe('the isometric riders', () => {
  const inside = (d: Uint8ClampedArray, w: number, h: number, checkBottom = true): boolean => {
    for (let x = 0; x < w; x++) if (d[x * 4 + 3] || (checkBottom && d[((h - 1) * w + x) * 4 + 3])) return false;
    for (let y = 0; y < h; y++) if (d[y * w * 4 + 3] || d[(y * w + w - 1) * 4 + 3]) return false;
    return true;
  };

  it.each([...HEADINGS])('draws every knight in every state the film uses, whole and in frame (%s)', (heading) => {
    for (const knight of KNIGHT_IDS) for (const state of ['idle', 'walk', 'lanceCharge', 'cheer'] as State[]) {
      const seen = new Set<string>();
      for (let frame = 0; frame < frameCount(state); frame++) {
        const f = isoKnightFrame({ knight, house: KNIGHTS[knight].house, heading, state, frame });
        expect(opaque(f.data)).toBeGreaterThan(2000);
        expect(inside(f.data, ISO_SIZE.w, ISO_SIZE.h), `${knight} ${heading} ${state} ${frame} is cropped`).toBe(true);
        seen.add(f.data.join());
      }
      expect(seen.size, `${knight} ${heading} ${state}`).toBeGreaterThan(2);
    }
  });

  it.each([...HEADINGS])('keeps named and hired riders in frame with the longest and heaviest kit (%s)', (heading) => {
    const kits = kitsFrom('heavy.plate2.tower2.long2.high~steady.plate.tower.oak2.high')!;
    for (const id of [...KNIGHT_IDS, 'r1z-solid-Archer']) {
      const who = personOf(id)!;
      const riders = [dressed(who, kits.left), dressed(who, kits.right)];
      for (const knight of riders) {
        for (const state of ['idle', 'walk', 'lanceCharge', 'cheer'] as const) for (let frame = 0; frame < frameCount(state); frame++) {
          for (const jolted of state === 'lanceCharge' && frame >= 2 ? [false, true] : [false]) {
            const { data, w, h } = isoKnightFrame({ knight, house: 'emerald', heading, state, frame, jolted });
            expect(inside(data, w, h), [id, knight.look.lance, state, frame, jolted].join(' ')).toBe(true);
          }
        }
      }
    }
  });

  it('leaves the glints in both of Bramble’s eyes clear of the reins and lance through the gallop', () => {
    for (let frame = 2; frame < frameCount('lanceCharge'); frame++) {
      const { x, y } = ISO_SIZE, { data, w } = isoKnightFrame({ knight: 'torra', house: 'lastlight-teal', heading: 'toward', state: 'lanceCharge', frame });
      let eyes = 0;
      for (let row = y - 50; row < y - 20; row++) for (let col = x + 18; col < x + 42; col++) {
        const i = (row * w + col) * 4;
        if (data[i] === 255 && data[i + 1] === 255 && data[i + 2] === 255) eyes++;
      }
      expect(eyes, 'frame ' + frame).toBe(2);
    }
  });

  it('keeps Torra’s plume inside the shared side and foot frames', () => {
    for (const mode of ['foot', 'mounted'] as const) for (const state of ['idle', 'walk', 'lanceCharge', 'cheer', 'slash'] as const) {
      for (let frame = 0; frame < frameCount(state); frame++) {
        const { data, w, h } = knightFrame({ knight: 'torra', house: 'emerald', mode, state, frame });
        // On foot the sword already reaches the bottom row in slash frame 5.
        // The plume needs room at the top and sides throughout the swing.
        const swordAtFoot = mode === 'foot' && state === 'slash' && frame === 5;
        expect(inside(data, w, h, !swordAtFoot), [mode, state, frame].join(' ')).toBe(true);
      }
    }
  });

  it('redresses the same hired rider when the lance or house changes', () => {
    const who = personOf('r1z-solid-Archer')!, kits = kitsFrom('heavy.plate2.tower2.long2.high~heavy.plate2.tower2.oak2.high')!;
    const long = dressed(who, kits.left), oak = dressed(who, kits.right);
    expect(long.look.face).toBe(who.look.face);
    const base: IsoSpec = { knight: long, house: 'emerald', heading: 'toward', state: 'lanceCharge', frame: 4 };
    const versions: IsoSpec[] = [base, { ...base, knight: oak }, { ...base, house: 'lastlight-ruby' }];
    expect(new Set(versions.map(isoKey)).size).toBe(3);
    expect(new Set(versions.map((s) => isoKnightFrame(s).data.join())).size).toBe(3);
  });

  it('draws every tell for every knight, whole, in frame and unlike the others in shape', () => {
    const shape = (d: Uint8ClampedArray): boolean[] => Array.from({ length: d.length / 4 }, (_, i) => d[i * 4 + 3]! > 0);
    for (const knight of KNIGHT_IDS) for (const view of ['side', 'iso'] as const) {
      const { house } = KNIGHTS[knight], { w, h } = view === 'side' ? SIZES.mounted : ISO_SIZE;
      const draw = (frame: number, fidget?: (typeof FIDGETS)[number]): Uint8ClampedArray => (view === 'side'
        ? knightFrame({ knight, house, state: 'idle', frame, mode: 'mounted', ...(fidget ? { fidget } : {}) }) : isoKnightFrame({ knight, house, heading: 'away', state: 'idle', frame, ...(fidget ? { fidget } : {}) })).data;
      for (const f of FIDGETS) for (let frame = 0; frame < 8; frame++) expect(inside(draw(frame, f), w, h), `${knight} ${view} ${f} ${frame} is cropped`).toBe(true);
      const shapes = [undefined, ...FIDGETS].map((f) => shape(draw(3, f)));
      shapes.forEach((a, i) => shapes.slice(i + 1).forEach((b) => expect(a.filter((on, k) => on !== b[k]).length, `${knight} ${view}`).toBeGreaterThan(350)));
    }
  });

  it('shows each tell and nervous habit from both ends, in every frame, and never crops one', () => {
    const inside = (d: Uint8ClampedArray, w: number, h: number): boolean => { for (let x = 0; x < w; x++) if (d[x * 4 + 3] || d[((h - 1) * w + x) * 4 + 3]) return false; for (let y = 0; y < h; y++) if (d[y * w * 4 + 3] || d[(y * w + w - 1) * 4 + 3]) return false; return true; };
    const { w, h } = ISO_SIZE, side = SIZES.mounted;
    for (const knight of ['torra', 'bram', 'aldous'] as const) for (const nerves of NERVES) for (const fidget of FIDGETS) for (let frame = 0; frame < 8; frame++) {
      const base = { knight, house: 'emerald', state: 'idle', frame, fidget } as const, at = `${knight} ${nerves} ${fidget} ${frame}`;
      for (const heading of HEADINGS) {
        const plain = isoKnightFrame({ ...base, heading }).data, shown = isoKnightFrame({ ...base, heading, nerves }).data;
        expect(inside(shown, w, h), `${at} ${heading}`).toBe(true);
        expect(opaque(shown) - opaque(plain), `${at} ${heading}`).toBeGreaterThan(40);
      }
      const plain = knightFrame({ ...base, mode: 'mounted' }).data, shown = knightFrame({ ...base, mode: 'mounted', nerves }).data;
      expect(inside(shown, side.w, side.h), at).toBe(true); expect(opaque(shown) - opaque(plain), at).toBeGreaterThan(40);
    }
    const spec: IsoSpec = { knight: 'torra', house: 'emerald', heading: 'away', state: 'idle', frame: 3, fidget: 'seat' };
    expect(new Set([isoKey(spec), ...NERVES.map((nerves) => isoKey({ ...spec, nerves }))]).size).toBe(3);
    // Only while they wait: nobody whistles through a charge.
    expect(isoKnightFrame({ ...spec, state: 'lanceCharge', nerves: 'whistles' }).data).toEqual(isoKnightFrame({ ...spec, state: 'lanceCharge' }).data);
  });

  it('gives each direction, house, broken lance and hit its own picture and key', () => {
    const base: IsoSpec = { knight: 'torra', house: 'emerald', heading: 'toward', state: 'lanceCharge', frame: 4 };
    const all: IsoSpec[] = [base, { ...base, heading: 'away' }, { ...base, house: 'dragon' }, { ...base, snapped: true }, { ...base, snapped: true, jolted: true }];
    expect(new Set(all.map(isoKey)).size).toBe(all.length);
    expect(new Set(all.map((s) => isoKnightFrame(s).data.join())).size).toBe(all.length);
  });

  it.each(HEADINGS)('keeps all 24 poses, the bounce and four star frames inside the picture (%s)', (heading) => {
    const fixed = { ...KNIGHTS.bram, look: { ...KNIGHTS.bram.look, keepsHat: true as const } };
    expect(bareheaded(fixed)).toBe(fixed); expect(bareheaded('cael')).toBe(KNIGHTS.cael);
    for (const rider of [...KNIGHT_IDS.map((id) => KNIGHTS[id]), personOf('r1z-solid-Archer')!, fixed]) {
      const shown = bareheaded(rider), seen = new Set<string>();
      for (let f = 0; f < JOUST_FALL_FRAMES; f++) {
        const { data, w, h } = isoFallFrame(shown, 'emerald', heading, f);
        expect(opaque(data)).toBeGreaterThan(500);
        expect(inside(data, w, h), `${rider.id} ${heading} ${f}`).toBe(true);
        if (heading === 'toward') {
          const side = joustFallFrame(shown, 'emerald', f);
          expect(inside(side.data, side.w, side.h)).toBe(true);
        }
        if (f < AIR_FRAMES) seen.add(data.join());
      }
      expect(seen.size).toBe(24);
    }
    expect(opaque(isoHorseFrame('bay', heading, 'lanceCharge', 4, 'emerald', 'cross').data)).toBeGreaterThan(1500);
  });

  it.each([false, true])('samples the same arc and four resting star frames on either clock (calm=%s)', (calm) => {
    for (const seed of [2, 15]) {
      const match = ridePass(matchFor({ left: 'iri', right: 'aldous', seed }), { left: 'high' });
      const film = scriptFor(match, calm), side = film.pass.fallen!;
      const at = (ms: number) => riderAt(film, side, filmTime(film, film.contact + ms)).fall!;
      expect(landingTime(film)).toBe(calm ? 3340 : 4560);
      for (let i = 0; i < 24; i++) {
        const p = (i + 0.5) / 24, f = at(p * 640);
        expect(f.frame).toBe(i); expect(f.landed).toBe(false);
        expect(f.height).toBeCloseTo(52 - 39 * p + 72 * p * (1 - p));
      }
      expect(at(640)).toMatchObject({ frame: 24, landed: true, height: 13 });
      expect(at(740)).toMatchObject({ frame: 25, height: 20 });
      for (let i = 0; i < 12; i++) expect(at(841 + i * 130).frame).toBe(JOUST_DAZED + i % 4);
    }
  });
});

describe('tracking the charge', () => {
  beforeEach(() => { vi.stubGlobal('Image', class {}); });
  afterEach(() => vi.unstubAllGlobals());

  it('fits a whole rider every 10 ms and both by 2.23 s in both views', () => {
    // Bounds include the raised lance, plume and the far hooves. The scene guarantees
    // at least three art pixels of width per vertical pixel between the HUD bands.
    const iso = new IsoView(), sideOn = new SideView();
    for (const [left, right] of [['torra', 'bram'], ['iri', 'aldous']] as const) {
      for (const call of ['high', 'brace', 'spur'] as const) for (const still of [false, true]) {
        const s = scriptFor(ridePass(matchFor({ left, right, seed: 2 }), { left: call }), still);
        for (const view of [iso, sideOn]) {
          const opening = view.shoot(s, 0);
          for (let t = 0; t <= s.contact; t += 10) {
            const shot = view.shoot(s, t);
            if (still) expect(shot).toEqual(opening);
            const visible = SIDES.filter((side) => {
              const r = riderAt(s, side, t), ground = view === iso ? isoSpot(r.x, ISO_LANE[side]) : { x: r.x, y: LANE[side] };
              const above = r.frame < 2 ? 110 : 100;
              return Math.abs(ground.x - shot.x) + 82 <= shot.tall * 1.5 &&
                ground.y + 15 <= shot.y && ground.y - above >= shot.y - shot.tall;
            });
            expect(visible.length, `${view.id} ${call} at ${t}`).toBeGreaterThanOrEqual(still || t >= 2230 ? 2 : 1);
          }
        }
      }
    }
  });

  it('keeps each supporting hoof within one art pixel of its ground mark through each stance', () => {
    const s = scriptFor(fall(), false);
    for (const side of SIDES) {
      const marks = new Map<string, number>();
      let previous = '';
      const states = new Set<string>();
      for (let t = 0; t <= s.length; t += 10) {
        const r = riderAt(s, side, t);
        if (r.state !== 'lanceCharge' && r.state !== 'walk') continue;
        if (r.state !== previous) marks.clear();
        previous = r.state; states.add(r.state);
        if (t < 220) expect(r.frame).toBe(t < 130 ? 0 : 1);
        else if (r.state === 'lanceCharge') expect(r.frame).toBeGreaterThanOrEqual(2);
        const pose = stanceAt(r.state, r.frame, false, r.step);
        for (const leg of ['nearHind', 'farHind', 'nearFore', 'farFore'] as const) {
          if (pose[leg].y < 0) { marks.delete(leg); continue; }
          const ground = r.x + facing(side) * pose[leg].x;
          if (!marks.has(leg)) marks.set(leg, ground);
          expect(Math.abs(ground - marks.get(leg)!), `${side} ${leg} at ${t}`).toBeLessThan(1.001);
        }
        const dust = plantedHind(side, r);
        expect(!!dust).toBe(pose.nearHind.y === 0 || pose.farHind.y === 0);
      }
      expect([...states]).toEqual(['lanceCharge', 'walk']);
    }
  });
});
