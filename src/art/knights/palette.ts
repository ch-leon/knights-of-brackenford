// src/art/knights/palette.ts — house colours, and the two ways art takes them.
//
//   1. Drawn art (knights, horses, village) never holds a house colour. It asks a
//      Livery for a ramp of five tones, so changing house repaints it from scratch.
//   2. Imported sprites have their colours baked in. recolourCloth() moves only the
//      cloth pixels onto the new house's ramp, tone for tone.
//
// Neither blends a tint over finished pixels, which is what turns steel and skin muddy.
import { PixelBuffer } from '../pixel';
import { dye, type Ramp } from '../../labs/art/chibi/ink';
import type { Badge, Pattern } from './arms';

export type { Ramp };

/**
 * The prototype's houses (Lastlight's three crest colours, and its rival Silverwind), then
 * the eight heraldry presets on docs/knights/chibi-order-sheet.jpg.
 */
export const HOUSE_IDS = [
  'lastlight-teal', 'lastlight-ruby', 'lastlight-azure', 'silverwind',
  'lionheart', 'royal-guard', 'sun-templar', 'emerald', 'dragon', 'shadow', 'silver-wing', 'rusty-hedge',
] as const;
export type HouseId = (typeof HOUSE_IDS)[number];

export interface House {
  id: HouseId;
  name: string;
  /** Tabard, caparison, plume, banners. */
  cloth: number;
  /** Borders, emblems, lance stripes. */
  trim: number;
}

export const HOUSES: Readonly<Record<HouseId, House>> = {
  'lastlight-teal': { id: 'lastlight-teal', name: 'Lastlight Teal', cloth: 0x149488, trim: 0xf4c653 },
  'lastlight-ruby': { id: 'lastlight-ruby', name: 'Lastlight Ruby', cloth: 0xc42a5c, trim: 0xf4c653 },
  'lastlight-azure': { id: 'lastlight-azure', name: 'Lastlight Azure', cloth: 0x3a93e0, trim: 0xf4c653 },
  silverwind: { id: 'silverwind', name: 'Silverwind', cloth: 0x9a5cc9, trim: 0xe9dcff },
  lionheart: { id: 'lionheart', name: 'Lionheart Red', cloth: 0xcf3730, trim: 0xf2bb3c },
  'royal-guard': { id: 'royal-guard', name: 'Royal Guard', cloth: 0x2f4fb4, trim: 0xe9b949 },
  'sun-templar': { id: 'sun-templar', name: 'Sun Templar', cloth: 0xefe4cb, trim: 0xdf9f2c },
  emerald: { id: 'emerald', name: 'Emerald Order', cloth: 0x2f9a45, trim: 0xe8c04a },
  dragon: { id: 'dragon', name: 'Dragon Knight', cloth: 0x3b3643, trim: 0xe03a33 },
  shadow: { id: 'shadow', name: 'Shadow Paladin', cloth: 0x553c86, trim: 0xb79be6 },
  'silver-wing': { id: 'silver-wing', name: 'Silver Wing', cloth: 0xb4cde6, trim: 0x3b86d0 },
  'rusty-hedge': { id: 'rusty-hedge', name: 'Rusty Hedge', cloth: 0x935c37, trim: 0xd8b47c },
};

export function isHouseId(id: unknown): id is HouseId {
  return typeof id === 'string' && (HOUSE_IDS as readonly string[]).includes(id);
}

export interface Livery {
  cloth: Ramp;
  trim: Ramp;
  /** How the two are laid out where there is room to show it (arms.ts). Missing means all cloth. */
  pattern?: Pattern;
  /** The house's badge, for things nobody wears: the keep and the banner. */
  badge?: Badge;
}

const liveries = new Map<HouseId, Livery>();
/** A house's cloth and trim, each as five tones from deep shadow to glint. */
export function livery(id: HouseId): Livery {
  let found = liveries.get(id);
  if (!found) liveries.set(id, found = { cloth: dye(HOUSES[id].cloth), trim: dye(HOUSES[id].trim) });
  return found;
}

// Materials no house ever recolours. Shadows lean violet and lights lean warm, like the sheet.
export const STEEL: Ramp = [0x343a52, 0x626b86, 0x939db4, 0xc3cbd9, 0xf3f6fb];
export const IRON: Ramp = [0x1b1a28, 0x302f42, 0x4a4a60, 0x6e6f88, 0xa4a6bd];
export const SILVER: Ramp = [0x3d5478, 0x7a96b8, 0xb2cbe2, 0xddecf8, 0xffffff];
export const GOLD: Ramp = [0x6b3d1c, 0xb07424, 0xe3aa35, 0xf9d765, 0xfff6c4];
export const LEATHER: Ramp = [0x2f1c1c, 0x55322a, 0x7d4e35, 0xa6734a, 0xd2a26c];
export const WOOD: Ramp = [0x3a2219, 0x68402a, 0x93613a, 0xbb8850, 0xe0b67a];
export const CREAM: Ramp = [0x776a77, 0xb8a99d, 0xe8dcc3, 0xf9f2df, 0xffffff];
export const FUR: Ramp = [0x3b2a26, 0x65493a, 0x937055, 0xc0a07d, 0xe8d3b3];
export const SKIN: Ramp = [0x74383a, 0xc66b56, 0xed9f78, 0xffc79b, 0xffe2bd];
export const TAN: Ramp = [0x6b3434, 0xb0644a, 0xdd9468, 0xf6bb8a, 0xffdcb2];

/** Perceived brightness, 0 to 255. */
export function luma(c: number): number {
  return 0.299 * ((c >> 16) & 255) + 0.587 * ((c >> 8) & 255) + 0.114 * (c & 255);
}

/** Hue (degrees), saturation and value of a colour, each as an artist would read them. */
export function hsv(c: number): { h: number; s: number; v: number } {
  const r = ((c >> 16) & 255) / 255, g = ((c >> 8) & 255) / 255, b = (c & 255) / 255;
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const h = d === 0 ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: max === 0 ? 0 : d / max, v: max };
}

export interface ClothKey {
  /** Hue window of the source cloth, in degrees. */
  hue: readonly [from: number, to: number];
  /** Steel is faintly blue: anything greyer than this is left alone. */
  minSat: number;
}

/**
 * The prototype's azure sheets are the ones to recolour from. Azure is the only house hue the
 * sheet uses nowhere else; ruby shares its hue with skin, lips and leather, teal with the shine
 * on steel.
 */
export const AZURE_CLOTH: ClothKey = { hue: [205, 228], minSat: 0.42 };

/** Whether a pixel is source cloth under `key`. */
export function isCloth(color: number, key: ClothKey = AZURE_CLOTH): boolean {
  const { h, s } = hsv(color);
  return s >= key.minSat && h >= key.hue[0] && h <= key.hue[1];
}

/**
 * Recolour an imported sprite's cloth. Its distinct cloth tones are ranked by brightness and
 * snapped onto the target ramp, so shading survives, every new pixel is a house tone, and
 * everything that isn't cloth keeps its exact colour.
 */
export function recolourCloth(src: PixelBuffer, target: Ramp, key: ClothKey = AZURE_CLOTH): PixelBuffer {
  const out = new PixelBuffer(src.w, src.h, new Uint8ClampedArray(src.data));
  const tones = new Map<number, number>();
  for (let i = 0; i < src.data.length; i += 4) {
    if (!src.data[i + 3]) continue;
    const c = (src.data[i] << 16) | (src.data[i + 1] << 8) | src.data[i + 2];
    if (!tones.has(c) && isCloth(c, key)) tones.set(c, luma(c));
  }
  if (!tones.size) return out;
  const low = Math.min(...tones.values()), span = Math.max(1, Math.max(...tones.values()) - low);
  const map = new Map([...tones].map(([c, l]) => [c, target[Math.round(((l - low) / span) * 4)]]));
  for (let i = 0; i < out.data.length; i += 4) {
    if (!out.data[i + 3]) continue;
    const to = map.get((out.data[i] << 16) | (out.data[i + 1] << 8) | out.data[i + 2]);
    if (to === undefined) continue;
    out.data[i] = to >> 16; out.data[i + 1] = (to >> 8) & 255; out.data[i + 2] = to & 255;
  }
  return out;
}
