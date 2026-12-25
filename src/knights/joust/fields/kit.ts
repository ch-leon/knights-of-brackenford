// src/knights/joust/fields/kit.ts — the parts every field is built from: ground, stands, barriers
// and patches to land in, all on the village's grid.
//
// Measured in the grounds painter's units (src/art/grounds/iso3d.ts): u runs down the lane and v
// toward the viewer, 32 to a tile, with (0, 0) at the middle of the barrier.
import { dirtEdge, dirtTile, grassTile } from '../../../art/grounds/tiles';
import { IsoPainter, pmod, ramp, UNIT, valueNoise } from '../../../art/grounds/iso3d';
import { OUTLINE } from '../../../art/grounds/palette';
import { lawnVariant, type Livery } from '../../../art/knights';
import { GROUND, supporter, type Prop } from '../../../art/knights/iso';
import { CREAM, luma, WOOD, type Ramp } from '../../../art/knights/palette';
import { mix, noise2, PixelBuffer } from '../../../art/pixel';
import { TILE_H, TILE_W } from '../../../config';
import { SIDES, type Side } from '../../../match/joust';
import { makeRng } from '../../../utils/rng';
import { gridToScreen } from '../../../world/iso';
import { toCanvas } from '../canvas';
import { BARRIER } from '../backdrop';
import { START } from '../script';

/** Half the barrier's length, and its height. */
export const TILT = BARRIER * GROUND.x;
const FENCE_TALL = 22;
export const STAND = { long: 140, front: -98, step: 18, rows: 3 } as const;
/** The laid ground, in tiles either way of the middle, and half the picture it fills. Past it the surround shows. */
export const LAWN = { gx: 18, back: 10, front: 9, x: 900, y: 450 } as const;
const SHADE = 0x26224a;

export type Ctx = CanvasRenderingContext2D;
/** A picture, and where its corner goes in the yard. */
export type Piece = Built;
/** A picture and the pixel of it that stands on a point. */
export interface Built { image: HTMLCanvasElement; x: number; y: number; section?: { seed: number; early?: HTMLCanvasElement } }
export type Houses = Readonly<Record<Side, Livery>>;

export const put = (art: Built, u: number, v: number, z = 0): Piece => ({ ...art, x: Math.round(u - v - art.x), y: Math.round((u + v) / 2 - z - art.y) });
export const stood = (p: Prop, u: number, v: number, z = 0): Piece => put({ image: toCanvas(p.buf), x: p.x, y: p.y }, u, v, z);

/** Paint something `long` by `deep` on its own layers, each outlined. Its far corner is its origin. `below` is room under the ground. */
export function built(long: number, deep: number, tall: number, layers: readonly ((l: IsoPainter) => void)[], below = 0): Built {
  const w = long + deep + 16, h = tall + (long + deep) / 2 + 12 + below, buf = new PixelBuffer(w, h), x = deep + 8, y = tall + 4;
  for (const paint of layers) { const l = new PixelBuffer(w, h); paint(new IsoPainter(l, x, y)); l.outline(OUTLINE); buf.blit(l); }
  return { image: toCanvas(buf), x, y };
}

// ── Ground ──────────────────────────────────────────────────────────────────

/** A seamless tile of one material, mottled from dark to light with a little grit. */
export function floorTile(tones: readonly number[], seed: number, grit: readonly [dark: number, light: number]): PixelBuffer {
  const buf = new PixelBuffer(TILE_W, TILE_H);
  new IsoPainter(buf, TILE_W / 2, 0).top(0, 0, UNIT, UNIT, 0, 0, (u, v) => {
    const s = noise2(pmod(Math.floor(u), UNIT), pmod(Math.floor(v), UNIT), seed + 5);
    if (s < 0.05) return grit[0];
    if (s > 0.96) return grit[1];
    return ramp(tones, Math.min(0.999, 0.65 * valueNoise(u, v, 8, seed, UNIT / 8) + 0.35 * valueNoise(u, v, 4, seed + 1, UNIT / 4)));
  });
  return buf;
}

export type Tiles = (gx: number, gy: number) => PixelBuffer;
const isLane = (gy: number): boolean => gy === 0 || gy === -1;
let turf: readonly PixelBuffer[] | null = null, earth: PixelBuffer | null = null;
/** The village's own lawn, with `lane` down the middle. */
export const lawnWith = (lane: PixelBuffer = (earth ??= dirtTile())): Tiles => {
  const grass = turf ??= ([0, 1, 2] as const).map((v) => grassTile(v));
  return (gx, gy) => (isLane(gy) ? lane : grass[lawnVariant(gx, gy)]!);
};

/** Lay a field tile by tile, as the village lays its own. `ragged` lets the grass creep over the lane's edges. */
export function lay(at: Tiles, ragged = true, back: number = LAWN.back): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = LAWN.x * 2; c.height = LAWN.y * 2;
  const ctx = c.getContext('2d')!, ready = new Map<PixelBuffer, HTMLCanvasElement>(), fringe = { n: toCanvas(dirtEdge('n')), s: toCanvas(dirtEdge('s')) };
  const drawn = (b: PixelBuffer): HTMLCanvasElement => { let k = ready.get(b); if (!k) ready.set(b, k = toCanvas(b)); return k; };
  ctx.translate(LAWN.x, LAWN.y);
  for (let gx = -LAWN.gx; gx < LAWN.gx; gx++) for (let gy = -back; gy < LAWN.front; gy++) {
    const p = gridToScreen(gx, gy);
    ctx.drawImage(drawn(at(gx, gy)), p.x - 32, p.y);
    if (ragged && isLane(gy)) ctx.drawImage(gy === 0 ? fringe.s : fringe.n, p.x - 32, p.y);
  }
  // Chalk where each rider starts.
  ctx.fillStyle = '#faf1da';
  for (const f of [-START, START]) for (let v = -UNIT + 5; v < UNIT - 5; v++) { const u = f * GROUND.x; ctx.fillRect(Math.round(u - v), Math.round((u + v) / 2), 3, 1); }
  return c;
}

/** A ragged patch on the ground, about `long` by `deep` with its middle as its origin. `at` colours it from its rim (0) in to its middle (1). */
export function patch(long: number, deep: number, seed: number, at: (inward: number, u: number, v: number, x: number, y: number) => number): Built {
  const w = long + deep + 4, h = (long + deep) / 2 + 4, buf = new PixelBuffer(w, h), x = w / 2, y = h / 2;
  new IsoPainter(buf, x, y).top(-long / 2, -deep / 2, long / 2, deep / 2, 0, 0, (u, v, px, py) => {
    const inward = 1 - Math.hypot(u / (long / 2), v / (deep / 2)) + (valueNoise(u + 200, v + 200, 9, seed) - 0.5) * 0.34;
    return inward <= 0 ? CLEAR : at(Math.min(1, inward), u, v, px, py);
  });
  for (let i = 0; i < buf.data.length; i += 4) if (buf.data[i] === 1 && buf.data[i + 1] === 2 && buf.data[i + 2] === 3) buf.data[i + 3] = 0;
  return { image: toCanvas(buf), x, y };
}
/** No field is this colour, so patch() uses it for "nothing here". */
const CLEAR = 0x010203;

// ── Stands and barriers ─────────────────────────────────────────────────────

const plank = { top: mix(WOOD[3], 0xffffff, 0.12), left: WOOD[2], right: WOOD[1] };

// The two scenery beats already store the seated and standing pictures.
// Keep the small first group rising in a third picture, only on the seated beat.
export function section(seed: number, beat: 0 | 1, paint: (phase: number) => Built): Built {
  return { ...paint(beat * 2), section: beat ? { seed } : { seed, early: paint(1).image } };
}

/** A covered stand of supporters. `beat` 1 has half of them on their feet. */
export function stand(c: Livery, awning: Ramp, seed: number, beat: 0 | 1, rows: number = STAND.rows): Built {
  const { long, step } = STAND, deep = step * rows, top = (row: number): number => 12 + (rows - 1 - row) * 14, rise = (rows - STAND.rows) * 14;
  const seats = (phase: number) => (l: IsoPainter): void => {
    const rng = makeRng(seed);
    for (let row = 0; row < rows; row++) {
      l.box(0, row * step, long, (row + 1) * step, 0, top(row), plank, { left: (u) => (pmod(u, 20) < 1 ? WOOD[0] : WOOD[2]) });
      for (let u = 9 + (row % 2) * 6; u < long - 5; u += 13) {
        const seat = rng.next(), pick = [rng.next(), rng.next(), rng.next()] as const, loyal = rng.next() < 0.6, up = rng.next() < 0.55;
        if (seat < 0.08) continue;
        const at = l.p(u, row * step + step * 0.55, top(row));
        supporter(l.buf, at.x, at.y, loyal ? c : null, pick, up && (phase === 2 || (phase === 1 && pick[1] < 0.45)), 'bench');
      }
    }
    // Under the awning is in shade, so the riders stay the brightest thing in the yard.
    const { buf } = l;
    for (let y = 0; y < buf.h; y++) for (let x = 0; x < buf.w; x++) { const px = buf.get(x, y); if (px.alpha) buf.set(x, y, mix(px.color, SHADE, 0.4)); }
  };
  const rail = (l: IsoPainter): void => {
    // The front, hung with cloth.
    l.box(0, deep, long, deep + 3, 0, 17, { top: WOOD[4], left: WOOD[2], right: WOOD[1] }, {
      left: (u, z) => { const p = pmod(u, 28); return z > 3 && z < 14 && p > 5 && p < 23 ? (z < 5.5 ? c.trim[3] : p > 12 && p < 16 ? c.trim[2] : c.cloth[2]) : WOOD[pmod(u, 14) < 1 ? 0 : 2]; },
    });
  };
  const back = 82 + rise, front = 72 + rise, lip = deep * 0.62;
  const posts = (l: IsoPainter): void => { for (const u of [2, long / 2, long - 2]) l.box(u - 1.5, lip - 1.5, u + 1.5, lip + 1.5, top(1), front, { top: WOOD[4], left: WOOD[3], right: WOOD[1] }); };
  const roof = (l: IsoPainter): void => {
    for (let u = 0, i = 0; u < long; u += 10, i++) {
      const r = i % 2 ? CREAM : awning;
      l.poly([[u, -4, back], [u + 10, -4, back], [u + 10, lip, front], [u, lip, front]], r[i % 2 ? 2 : 3]);
      l.wallV(lip, u, u + 10, front - 6, front, r[i % 2 ? 1 : 2]);
    }
    l.poly([[long, -4, back], [long, lip, front], [long, lip, front - 6], [long, -4, back - 6]], awning[1]);
  };
  return section(seed, beat, (phase) => built(long, deep + 3, 90 + rise, [seats(phase), rail, posts, roof]));
}

/** The barrier down the middle, hung with both houses' cloth. `rail` is what its posts and rails are made of. */
export function barrier(houses: Houses, rail: Ramp = WOOD): Built {
  const long = TILT * 2, panel = 22;
  const cloth = (u: number, z: number): number => {
    const i = Math.floor(u / panel), p = pmod(u, panel) - panel / 2, c = u < TILT ? houses.left : houses.right, r = i % 2 ? CREAM : c.cloth;
    if (Math.abs(p) < 1.2 && z > 7 && z < 15 || Math.abs(p) < 4 && Math.abs(z - 11) < 1.1) return i % 2 ? (luma(c.cloth[2]) > 190 ? c.trim[1] : c.cloth[2]) : c.trim[luma(c.cloth[2]) > 190 ? 1 : 3];
    return r[z > 15 ? 3 : z < 6 ? 1 : 2];
  };
  return built(long, 6, 26, [
    (l) => l.box(0, 2, long, 4, 4, 18, { top: CREAM[3], left: CREAM[2], right: CREAM[1] }, { left: cloth }),
    (l) => l.box(0, 1, long, 5, 17, 20, { top: rail[4], left: rail[2], right: rail[1] }),
    ...posts(long, rail),
  ]);
}
/** Something solid instead of cloth between the lanes, as tall as the usual one. */
export function solidBarrier(deep: number, face: { top: number; left: number; right: number }, shade: (u: number, z: number, x: number, y: number) => number, tops?: (u: number, v: number, x: number, y: number) => number): Built {
  const long = TILT * 2;
  return built(long, deep, 26, [(l) => l.box(0, 0, long, deep, 0, 19, face, { left: shade, right: shade, ...(tops ? { top: tops } : {}) })]);
}
const posts = (long: number, rail: Ramp): ((l: IsoPainter) => void)[] => Array.from({ length: Math.floor(long / 44) + 1 }, (_, i) => (l: IsoPainter): void => l.box(Math.min(i * 44, long - 5), 0, Math.min(i * 44, long - 5) + 5, 6, 0, FENCE_TALL, { top: rail[4], left: rail[2], right: rail[0] }));

/** A low rail on our side, so the lane has two edges without hiding anything in it. */
export const railing = (long: number, rail: Ramp = WOOD): Built => built(long, 4, 18, [
  (l) => { for (const z of [5, 11]) l.box(0, 1, long, 3, z, z + 2.5, { top: rail[4], left: rail[3], right: rail[1] }); },
  (l) => { for (let u = 0; u <= long - 4; u += 34) l.box(u, 0, u + 4, 4, 0, 16, { top: rail[4], left: rail[2], right: rail[0] }); },
]);

/** People standing about in a loose row `long` by `deep`, painted back to front. `coat` says who wears what. */
export function throng(long: number, deep: number, seed: number, beat: 0 | 1, coat: (i: number, roll: number) => Livery | null, extra?: (l: IsoPainter, at: { x: number; y: number }, i: number, up: boolean) => void): Built {
  const rng = makeRng(seed), folk: { u: number; v: number; pick: [number, number, number]; roll: number; up: boolean }[] = [];
  for (let v = 6; v < deep; v += 13) for (let u = 7 + rng.next() * 6; u < long - 4; u += 12 + rng.next() * 7) folk.push({ u, v: v + rng.next() * 4, pick: [rng.next(), rng.next(), rng.next()], roll: rng.next(), up: rng.next() < 0.5 });
  folk.sort((a, b) => a.u + a.v - b.u - b.v);
  // Each on their own layer, so a crowd at one level still reads as people.
  return section(seed, beat, (phase) => built(long, deep, 48, folk.map((f, i) => (l: IsoPainter): void => {
    const at = l.p(f.u, f.v, 8), up = f.up && (phase === 2 || (phase === 1 && f.pick[1] < 0.45));
    supporter(l.buf, at.x, at.y, coat(i, f.roll), f.pick, up, extra ? 'garden' : 'rail'); extra?.(l, at, i, up);
  })));
}

// ── Where riders come down, and the weather ─────────────────────────────────

/** The middle of the ground a fallen rider covers, and how much of it to dress. */
export const FALL = { u: 118, v: 50, long: 150, deep: 46 } as const;
/** Set out the same thing for each side to land in, at (u, v). `hit` is true for the one somebody is in. */
export const atBothEnds = (fell: Side | null, lay: (u: number, v: number, hit: boolean, side: Side) => Piece[]): Piece[] =>
  SIDES.flatMap((side) => lay(side === 'left' ? -FALL.u : FALL.u, side === 'left' ? FALL.v : -FALL.v, fell === side, side));
/** Things scattered over that ground, back to front. The same spots every time. */
export function strewn(n: number, seed: number, one: (i: number) => Prop): (u: number, v: number) => Piece[] {
  const spots = Array.from({ length: n }, (_, i) => ({ du: ((i + 0.5) / n - 0.5) * (FALL.long - 24) + (noise2(i, seed, 171) - 0.5) * 14, dv: (i % 2 ? 1 : -1) * 9 + (noise2(i, seed, 172) - 0.5) * 8 })).sort((a, b) => a.du + a.dv - b.du - b.dv);
  return (u, v) => spots.map((s, i) => stood(one(i), u + s.du, v + s.dv));
}

/** A soft pool of colour you can see through: mist, or light on the ground. */
export function pool(long: number, deep: number, color: number, strength: number): Built {
  const w = long + deep + 4, h = (long + deep) / 2 + 4, buf = new PixelBuffer(w, h);
  new IsoPainter(buf, w / 2, h / 2).top(-long / 2, -deep / 2, long / 2, deep / 2, 0, 0, (u, v) => { const k = 1 - Math.hypot(u / (long / 2), v / (deep / 2)); return k <= 0 ? CLEAR : Math.ceil(k * 5); });
  // Five flat steps, like everything else here, not a smooth fade.
  for (let i = 0; i < buf.data.length; i += 4) {
    const step = buf.data[i + 3] ? (buf.data[i] === 1 && buf.data[i + 1] === 2 ? 0 : buf.data[i + 2]!) : 0;
    buf.data[i] = color >> 16; buf.data[i + 1] = (color >> 8) & 255; buf.data[i + 2] = color & 255; buf.data[i + 3] = Math.round((step / 5) * strength * 255);
  }
  return { image: toCanvas(buf), x: w / 2, y: h / 2 };
}

/** The same pictures by moonlight. */
export function moonlit(pieces: readonly Piece[], dark = 0.5): Piece[] {
  for (const p of pieces) for (const image of p.section?.early ? [p.image, p.section.early] : [p.image]) { const ctx = image.getContext('2d')!; ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = `rgba(24, 28, 74, ${dark})`; ctx.fillRect(0, 0, image.width, image.height); ctx.globalCompositeOperation = 'source-over'; }
  return [...pieces];
}
