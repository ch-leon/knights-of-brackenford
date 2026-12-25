// Each competition's field (src/knights/joust/fields): who gets which, that falls land where the mess
// is, and that nothing painted in front ever hides a rider.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ISO_SIZE } from '../../src/art/knights/iso';
import { PixelBuffer } from '../../src/art/pixel';
import { LAMPS } from '../../src/knights/joust/fields/serious';
import { KNIGHTS, livery } from '../../src/art/knights';
import { fieldOf, OWN_FIELD, type Dressing, type Mood } from '../../src/knights/joust/fields';
import type { Piece } from '../../src/knights/joust/fields/kit';
import { IsoView, isoSpot, restingSpot, sunShadow } from '../../src/knights/joust/isoView';
import { ISO_LANE, response } from '../../src/knights/joust/isoYard';
import { JoustScene } from '../../src/knights/joust/scene';
import { cheerTime, landingTime, riderAt, scriptFor } from '../../src/knights/joust/script';
import type { ViewId } from '../../src/knights/joust/view';
import { COMPETITION_IDS } from '../../src/knights/tourney/content';
import { boutFromHash, hashFor, matchFor } from '../../src/labs/knights/joust/state';
import { ridePass, startJoust, SIDES, type JoustMatch, type Side } from '../../src/match/joust';

interface Sheet { width: number; height: number; px?: Uint8ClampedArray; getContext(): unknown }
/** A canvas that keeps whole pictures put on it, and ignores the rest. */
function sheet(): Sheet {
  const c: Sheet = { width: 1, height: 1, getContext: () => ctx };
  const ctx = new Proxy({}, {
    get: (_t, k) => (k === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'putImageData' ? (d: { data: Uint8ClampedArray }) => { c.px = d.data; } : () => undefined), set: () => true,
  });
  return c;
}
beforeAll(() => { vi.stubGlobal('document', { createElement: sheet }); vi.stubGlobal('Image', class {}); });
afterAll(() => { vi.unstubAllGlobals(); });

const dressing: Dressing = { houses: { left: livery('emerald'), right: livery('dragon') }, emblems: { left: 'cross', right: 'claw' } };
const MOODS: readonly Mood[] = ([0, 1] as const).flatMap((beat) => [null, ...SIDES].map((fell) => ({ beat, fell })));
/** A joust in which the rider on `side` comes off, from whichever seed does it first. Without their traits, because Torra's Iron Seat never falls in the first pass. */
function fallOf(side: Side): JoustMatch {
  for (let seed = 1; seed < 2000; seed++) {
    const { riders: { left: { effects: _l, ...left }, right: { effects: _r, ...right } } } = matchFor({ left: 'torra', right: 'bram', seed });
    const m = ridePass(startJoust({ seed, left, right }));
    if (m.passes[0]!.fallen === side) return m;
  }
  throw new Error('nobody fell');
}
const solid = ({ image, x, y }: Piece, px: number, py: number): boolean => {
  const { width: w, height: h, px: d } = image as unknown as Sheet, i = Math.round(px - x), j = Math.round(py - y);
  return i >= 0 && j >= 0 && i < w && j < h && d![(j * w + i) * 4 + 3]! > 0;
};
const FIELDS = [...OWN_FIELD, 'quarterday'] as const;

describe('which field', () => {
  it('gives the odd ones their own, and everybody a field', () => {
    for (const id of ['pigfair', 'garden', 'bridge', 'grand', 'ogre'] as const) { expect(OWN_FIELD).toContain(id); expect(fieldOf(id)).not.toBe(fieldOf('quarterday')); }
    for (const id of COMPETITION_IDS) expect(fieldOf(id).ground).toBeTypeOf('function');
    expect(new Set(OWN_FIELD.map(fieldOf)).size).toBe(OWN_FIELD.length);
  });

  it('is kept in the lab\'s address, and ignored if there is no such competition', () => {
    const bout = { left: 'torra', right: 'bram', seed: 2 };
    expect(hashFor(bout, 1, 'iso', 'pigfair')).toBe('#joustlab?left=torra&right=bram&seed=2&field=pigfair');
    expect(boutFromHash(hashFor(bout, 1, 'iso', 'pigfair'), 9).field).toBe('pigfair');
    expect(boutFromHash('#joustlab?field=car-park', 9).field).toBe('quarterday');
  });
});

describe.each(FIELDS)('%s', (id) => {
  const field = fieldOf(id);

  it('looks alive, and is painted the same every time', () => {
    const paint = (m: Mood): string => [...field.floor(dressing, m), ...field.far(dressing, m)].map(({ image, x, y }) => { let n = 0; const d = (image as unknown as Sheet).px!; for (let i = 0; i < d.length; i += 4) n = (n * 31 + d[i]! + d[i + 1]! * 3 + d[i + 3]!) | 0; return `${x},${y},${n}`; }).join();
    const calm = paint({ beat: 0, fell: null });
    expect(paint({ beat: 0, fell: null })).toBe(calm);
    expect(paint({ beat: 1, fell: null })).not.toBe(calm);
    // Somebody notices when a rider lands. The ordinary yard has seen it all before.
    if (id !== 'quarterday') for (const fell of SIDES) expect(paint({ beat: 0, fell })).not.toBe(calm);
  });

  it('never hides a rider behind something nearer', () => {
    for (const m of MOODS) for (const p of field.near(dressing, m)) for (const side of SIDES) for (let along = -210; along <= 210; along += 6) {
      const at = isoSpot(along, ISO_LANE[side]);
      for (let up = 4; up < 84; up += 4) for (const dx of [-14, 0, 14]) if (solid(p, at.x + dx, at.y - up)) throw new Error(`something at ${p.x}, ${p.y} covers the ${side} rider at ${along}`);
    }
  });

  it('catches a fallen rider clear of the barrier and of whatever is in front', () => {
    for (const side of SIDES) {
      const s = scriptFor(fallOf(side), false), { fall } = riderAt(s, side, s.length), at = restingSpot(side, fall!.x, field.landing, fall!.gone);
      expect(Math.abs(field.landing.across[side])).toBeGreaterThan(Math.abs(ISO_LANE[side])); expect(Math.sign(field.landing.across[side])).toBe(Math.sign(ISO_LANE[side]));
      for (const m of MOODS) for (const p of field.near(dressing, m)) expect(solid(p, at.x, at.y - 8), `${side} lands behind something`).toBe(false);
      // Still in the picture: no further down it than a fall in the ordinary yard. Under reduced motion the camera never moves, so that is lower.
      const shot = new IsoView(); shot.dress({ figures: { left: KNIGHTS.torra, right: KNIGHTS.bram }, houses: { left: 'emerald', right: 'dragon' }, field: id });
      for (const still of [false, true]) { const film = scriptFor(fallOf(side), still), cam = shot.shoot(film, film.length); expect(at.y - cam.y, `${side}, still ${still}`).toBeLessThan(still ? 34 : 20); }
    }
  });

  it('runs a whole pass in either view', () => {
    for (const view of ['iso', 'side'] as ViewId[]) {
      const scene = new JoustScene(sheet() as unknown as HTMLCanvasElement, false, view), m = fallOf('left');
      scene.resize(844, 390, 82, 290, 1); scene.dress(m, { left: KNIGHTS.torra, right: KNIGHTS.bram }, id); scene.play(m);
      for (let t = 0; t < 6500; t += 250) { scene.tick(250, 16); scene.draw(); }
      expect(scene.film!.pass.fallen).toBe('left');
    }
  });
});

describe('the stands and the light', () => {
  it('waits for a fall, then different groups stand in sequence and settle again', () => {
    const match = fallOf('right'), film = scriptFor(match, false), land = landingTime(film)!;
    const seats = (t: number) => [31, 32, 33, 34, 35].map(seed => response(seed, cheerTime(film, t)));
    expect(seats(land + 59)).toEqual([0, 0, 0, 0, 0]);
    expect(new Set(seats(land + 250)).size).toBeGreaterThan(1);
    expect(seats(land + 530)).toEqual([2, 2, 2, 2, 2]);
    expect(seats(land + 1800)).toEqual([0, 0, 0, 0, 0]);
    for (const outcome of ['miss', 'glance'] as const) expect(cheerTime({ ...film, pass: { ...film.pass, outcome, fallen: null } }, 3300)).toBeLessThan(0);
    expect(cheerTime(scriptFor(match, true), 3700)).toBeLessThan(0);
  });
  it('keeps all three pictures aligned and every pool centred on its post', () => {
    for (const id of ['quarterday', 'bridge', 'stranger'] as const) {
      const field = fieldOf(id);
      const parts = (beat: 0 | 1) => [...field.far(dressing, { beat, fell: null }), ...field.floor(dressing, { beat, fell: null })].filter(p => p.section);
      const quiet = parts(0), loud = parts(1);
      expect(quiet.length).toBeGreaterThan(0);
      expect(new Set(quiet.map(p => p.section!.seed)).size).toBe(quiet.length);
      for (const { image, section } of quiet) {
        const up = loud.find(p => p.section!.seed === section!.seed)!;
        expect([section!.early!.width, up.image.height]).toEqual([image.width, image.height]);
      }
    }
    for (const beat of [0, 1] as const) {
      const pools = fieldOf('stranger').floor(dressing, { beat, fell: null });
      for (const [u, v] of [...LAMPS.far, ...LAMPS.near]) {
        expect(pools.filter(p => p.x + p.image.width / 2 === u - v && p.y + p.image.height / 2 === (u + v) / 2)).toHaveLength(2);
      }
    }
  });
  it('grounds the hoof and keeps a high helm within the lane', () => {
    const b = new PixelBuffer(ISO_SIZE.w, ISO_SIZE.h);
    b.set(ISO_SIZE.x, ISO_SIZE.y, 0xffffff); b.set(ISO_SIZE.x, ISO_SIZE.y - 120, 0xffffff);
    const cast = sunShadow(b);
    expect(cast.get(66, 50).alpha).toBeGreaterThan(0);
    expect(cast.get(35, 52).alpha).toBeGreaterThan(0);
  });
});
