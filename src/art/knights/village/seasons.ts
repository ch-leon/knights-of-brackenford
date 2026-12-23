// src/art/knights/village/seasons.ts — what the time of year does to the village.
//
// A season is twelve weeks and has four looks of three weeks each. Everything is worked out from the
// week, so a screen passes that in and nothing here is saved. High summer is the art as it was first
// drawn: ask for no season and you get it. The rest swap colour for colour and add to it, rather than
// tinting finished pixels.
import { mix, noise2, PixelBuffer, shade } from '../../pixel';
import { DIRT, GRASS, OUTLINE, ROUGH, STONE, WHITE } from '../../grounds/palette';
import { dirtEdge, dirtTile, grassTile, pathEdge, pathTile, SEAM_T, SIDES, surroundTexture, type Side } from '../../grounds/tiles';

export const SEASONS = ['blossom', 'summer', 'harvest', 'snow'] as const;
export type Season = (typeof SEASONS)[number];
export const SEASON_NAMES: Readonly<Record<Season, string>> = { blossom: 'Blossom', summer: 'High summer', harvest: 'Harvest', snow: 'Snow' };

/** Weeks in a year. The Grand Tourney is in the last one. */
export const YEAR_WEEKS = 12;
/** Any whole week number as 1 to 12, so week 13 is the next year's first. */
export const weekOfYear = (week: number): number => ((((Math.floor(week) - 1) % YEAR_WEEKS) + YEAR_WEEKS) % YEAR_WEEKS) + 1;
export const seasonOf = (week: number): Season => SEASONS[Math.floor(((weekOfYear(week) - 1) * SEASONS.length) / YEAR_WEEKS)];

/** How much bunting is up: none, the square, the main street, then everywhere for the Grand Tourney. */
export const BUNTING_STAGES = 3;
export const buntingOf = (week: number): number => Math.max(0, weekOfYear(week) - (YEAR_WEEKS - BUNTING_STAGES));

// ── Colours ─────────────────────────────────────────────────────────────────

type Tones<T> = { readonly [K in keyof T]: number };
export interface Look {
  season: Season;
  grass: Tones<typeof GRASS>;
  rough: Tones<typeof ROUGH>;
  dirt: Tones<typeof DIRT>;
  stone: Tones<typeof STONE>;
  /** Petals or leaves lying about, and how much of the ground and the roofs they cover. */
  litter: readonly number[];
  lawnLitter: number;
  roofLitter: number;
  snow: boolean;
}

const SNOW = 0xf4f8fd, SNOW_SHADE = 0x9db4d2;
const PLAIN: Look = { season: 'summer', grass: GRASS, rough: ROUGH, dirt: DIRT, stone: STONE, litter: [], lawnLitter: 0, roofLitter: 0, snow: false };

export const LOOKS: Readonly<Record<Season, Look>> = {
  blossom: {
    ...PLAIN, season: 'blossom',
    grass: { dark: 0x5fae4a, mid: 0x73bf55, light: 0x89cd68, hi: 0xaee389, seam: 0x4b9a3c },
    rough: { dark: 0x3f8245, mid: 0x4a924c, light: 0x57a057, hi: 0x70b567 },
    litter: [0xf9c0d3, 0xffe6ee, 0xf3a5c0], lawnLitter: 0.022, roofLitter: 0.035,
  },
  summer: PLAIN,
  harvest: {
    ...PLAIN, season: 'harvest',
    grass: { dark: 0x969238, mid: 0xaaa544, light: 0xbdb553, hi: 0xd8cc72, seam: 0x827b2e },
    rough: { dark: 0x75763a, mid: 0x858442, light: 0x94914b, hi: 0xaca65a },
    litter: [0xd9642b, 0xe9a03a, 0xb5402c], lawnLitter: 0.022, roofLitter: 0.05,
  },
  snow: {
    season: 'snow', snow: true,
    grass: { dark: 0xc9d8e8, mid: 0xdde8f3, light: 0xebf2f9, hi: 0xffffff, seam: 0xb2c5da },
    rough: { dark: 0xafc3d8, mid: 0xbfd0e1, light: 0xcddbe8, hi: 0xe4edf5 },
    dirt: { dark: 0x7f7068, mid: 0x968679, light: 0xab9c8d, hi: 0xd5d2d0 },
    stone: { dark: 0x8b8f9c, mid: 0xb4b9c4, light: 0xd0d6df, hi: 0xf2f6fb, mortar: 0x7a7f8d },
    litter: [], lawnLitter: 0, roofLitter: 0,
  },
};

/** Every flat ground colour, and the same colour under a tile's seam, matched to this look's. */
const swaps = new Map<Season, ReadonlyMap<number, number>>();
function swapsOf(look: Look): ReadonlyMap<number, number> {
  let map = swaps.get(look.season);
  if (map) return map;
  const all = new Map<number, number>();
  const pair = <T extends Record<string, number>>(from: T, to: Tones<T>, seam: keyof T, t: number): void => {
    for (const k of Object.keys(from) as (keyof T)[]) { all.set(from[k], to[k]); all.set(mix(from[k], from[seam], t), mix(to[k], to[seam], t)); }
  };
  pair(GRASS, look.grass, 'seam', SEAM_T); pair(ROUGH, look.rough, 'dark', 0); pair(DIRT, look.dirt, 'dark', 0.35); pair(STONE, look.stone, 'dark', 0);
  // The pavers have one tone of their own, and the lawn has daisies.
  if (look.snow) { all.set(0xbcae95, 0xbdc3ce); for (const c of [WHITE, 0xffe36b, 0xf7a8c8, 0xffb02e, 0xf2c94c]) all.set(c, look.grass.hi); }
  if (look.season === 'harvest') { all.set(WHITE, look.litter[0]); all.set(0xf7a8c8, look.litter[1]); }
  swaps.set(look.season, map = all);
  return map;
}
/** One ground colour as this look has it. */
export const groundTone = (look: Look, c: number): number => (look.season === 'summer' ? c : swapsOf(look).get(c) ?? c);

function reseason(buf: PixelBuffer, look: Look): PixelBuffer {
  if (look.season !== 'summer') for (let y = 0; y < buf.h; y++) for (let x = 0; x < buf.w; x++) {
    const px = buf.get(x, y);
    if (px.alpha) buf.set(x, y, groundTone(look, px.color));
  }
  return buf;
}

/** A petal or a leaf at this pixel, or nothing. */
export function litterAt(look: Look, x: number, y: number, share: number, seed: number): number | null {
  return share && noise2(x, y, seed) < share ? look.litter[Math.floor(noise2(x, y, seed + 1) * look.litter.length)] : null;
}

/** The ground's tiles in one season's colours. */
export interface GroundTiles { grass: PixelBuffer[]; dirt: PixelBuffer; path: PixelBuffer; curb: Map<Side, PixelBuffer>; fringe: Map<Side, PixelBuffer>; surround: PixelBuffer }
export function groundTiles(season: Season = 'summer'): GroundTiles {
  const look = LOOKS[season], tile = (b: PixelBuffer): PixelBuffer => reseason(b, look);
  const edges = (make: (s: Side) => PixelBuffer): Map<Side, PixelBuffer> => new Map(SIDES.map((s) => [s, tile(make(s))]));
  const lawn = (v: 0 | 1 | 2): PixelBuffer => {
    const b = tile(grassTile(v));
    // The plain tile is the commonest, so what falls on it would show as a pattern.
    if (v) for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const c = b.get(x, y).alpha ? litterAt(look, x, y, look.lawnLitter, 141 + v) : null; if (c !== null) b.set(x, y, c); }
    return b;
  };
  return { grass: [lawn(0), lawn(1), lawn(2)], dirt: tile(dirtTile()), path: tile(pathTile()), curb: edges(pathEdge), fringe: edges(dirtEdge), surround: tile(surroundTexture()) };
}

// ── Roofs and tops ──────────────────────────────────────────────────────────

type RoofSkin = (c: number) => (u: number, v: number, z: number, along: number) => number;
const grey = (c: number): number => ((c >> 16) & 255) + ((c >> 8) & 255) + (c & 255);

/** Snow on a face lit `light` times as brightly as the sunny side of a wall. */
export const snowTone = (light = 1.1): number => mix(SNOW, SNOW_SHADE, Math.max(0, Math.min(0.85, (1.12 - light) * 1.9)));

/** A roof's own skin with the season lying on it. `c` is the roof's plain colour and `eave` the height it starts at. */
export function dressRoof(look: Look, skin: RoofSkin, c: number, eave: number): RoofSkin {
  if (look.season === 'summer') return skin;
  return (lit) => {
    const under = skin(lit), white = snowTone(grey(lit) / Math.max(1, grey(c))), soft = shade(white, 0.95);
    return (u, v, z, along) => {
      const bare = under(u, v, z, along), a = Math.floor(along), k = Math.floor(z);
      if (!look.snow) return litterAt(look, a, k, look.roofLitter * (z < eave + 5 ? 2.5 : 1), 151) ?? bare;
      // It has slid off the last few courses, and off a patch here and there.
      const edge = eave + 2.5 + noise2(Math.floor(along / 3), 1, 153) * 4;
      if (z < edge) return bare;
      if (noise2(Math.floor(along / 5), Math.floor(z / 3), 154) < 0.09) return bare;
      return z < edge + 1 || noise2(a, k, 155) < 0.08 ? soft : white;
    };
  };
}

/** Snow settled on whatever a small finished picture shows the sky: two pixels, just inside its outline. */
export function frost(buf: PixelBuffer, deep = 2): PixelBuffer {
  const src = new PixelBuffer(buf.w, buf.h, new Uint8ClampedArray(buf.data));
  for (let x = 0; x < buf.w; x++) for (let y = 0; y < buf.h; y++) {
    if (!src.get(x, y).alpha) continue;
    const first = src.get(x, y).color === OUTLINE || grey(src.get(x, y).color) < 150 ? y + 1 : y;
    for (let i = 0; i < deep; i++) if (src.get(x, first + i).alpha && src.get(x, first + i + 1).alpha) buf.set(x, first + i, i ? 0xd3e0ee : SNOW);
    break;
  }
  return buf;
}

// ── Dusk ────────────────────────────────────────────────────────────────────

/** When the light starts to go, as a part of the day. The nights draw in through the year. */
const DUSK: Readonly<Record<Season, number>> = { blossom: 0.74, summer: 0.8, harvest: 0.7, snow: 0.62 };
const DUSK_FALLS = 0.12, DAWN_LIFTS = 0.05;
const SUNSET = 0xffc79a, NIGHT = 0x6d76b4;

/** When the sun starts to go down that week, as a part of the day. */
export const sunsetOf = (week: number): number => DUSK[seasonOf(week)];

/** How dark it is, 0 to 1. `part` is how much of the day has gone, 0 to 1. The light is back just as the new day starts. */
export function duskAt(week: number, part: number): number {
  const p = part - Math.floor(part);
  return Math.max(0, Math.min(1, (p - sunsetOf(week)) / DUSK_FALLS, (1 - p) / DAWN_LIFTS));
}
/** What to multiply the picture by: white by day, warm as the sun goes, then blue. */
export const duskTint = (dark: number): number => (dark < 0.45 ? mix(0xffffff, SUNSET, dark / 0.45) : mix(SUNSET, NIGHT, (dark - 0.45) / 0.55));

/** Only the pixels of a picture that give out light, to put back over the dark. */
export function glowOf(buf: PixelBuffer, lit: ReadonlySet<number>): PixelBuffer | null {
  const out = new PixelBuffer(buf.w, buf.h);
  let any = false;
  for (let y = 0; y < buf.h; y++) for (let x = 0; x < buf.w; x++) {
    const px = buf.get(x, y);
    if (px.alpha && lit.has(px.color)) { out.set(x, y, px.color); any = true; }
  }
  return any ? out : null;
}

/** The pool of light round a lamp, in flat steps. Its middle goes on the lamp's foot. */
export function haloArt(): { buf: PixelBuffer; x: number; y: number } {
  const w = 104, h = 76, buf = new PixelBuffer(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ground = Math.hypot((x - 52) / 50, (y - 50) / 25), flame = Math.hypot((x - 52) / 20, (y - 21) / 20);
    const a = (ground < 0.45 ? 0.46 : ground < 0.72 ? 0.3 : ground < 1 ? 0.15 : 0) + (flame < 0.5 ? 0.34 : flame < 1 ? 0.18 : 0);
    if (a) buf.set(x, y, 0xffb25a, a);
  }
  return { buf, x: 52, y: 50 };
}
