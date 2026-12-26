// src/art/knights/assets.ts — the pictures imported from the standalone prototype.
//
// Each is cut from docs/knights/chibi-order-sheet.jpg by tools/slice.mjs (see README.md). They are
// the reference the drawn knights are held to. The original portraits remain in the imported lab. Vite turns
// each one into a URL; nothing is fetched until something shows it.
import { GEAR_IDS, KNIGHT_IDS, STAT_IDS, type GearId, type KnightId, type StatId } from './roster';

const FILES = import.meta.glob<string>('./assets/**/*.png', { eager: true, query: '?url', import: 'default' });

export type AssetGroup = 'standing' | 'portraits' | 'expressions' | 'actions' | 'icons' | 'estate' | 'scenery';
export interface Asset { group: AssetGroup; name: string; url: string }

export const ASSETS: readonly Asset[] = Object.entries(FILES).map(([path, url]) => {
  const [group, file] = path.replace('./assets/', '').split('/');
  return { group: group as AssetGroup, name: file.replace(/\.png$/, ''), url };
});

const byPath = new Map(ASSETS.map((a) => [`${a.group}/${a.name}`, a.url]));

/** The URL of an imported picture. Throws on a name that isn't there, so a typo can't ship as a blank. */
export function assetUrl(group: AssetGroup, name: string): string {
  const url = byPath.get(`${group}/${name}`);
  if (url === undefined) throw new Error(`No knights asset ${group}/${name}`);
  return url;
}

const urls = <T extends string>(ids: readonly T[], group: AssetGroup, prefix = ''): Readonly<Record<T, string>> =>
  Object.fromEntries(ids.map((id) => [id, assetUrl(group, prefix + id)])) as Record<T, string>;

/** The named cast at rest and after a revealed result. Keep the lab's original sheet intact. */
const portraits = (moment: 'ready' | 'victory' | 'defeat') => urls(KNIGHT_IDS, 'expressions', moment + '-');
export const PORTRAITS = portraits('ready');
export const RESULT_PORTRAITS = { victory: portraits('victory'), defeat: portraits('defeat') } as const;
export const STANDING: Readonly<Record<KnightId, string>> = urls(KNIGHT_IDS, 'standing');
export const STAT_ICONS: Readonly<Record<StatId, string>> = urls(STAT_IDS, 'icons', 'stat-');
export const GEAR_ICONS: Readonly<Record<GearId, string>> = urls(GEAR_IDS, 'icons', 'gear-');

/** The prototype's lance sheet: one pose bounced through four cells, two by two. */
export const TILT_SHEET = { cellW: 144, cellH: 128, columns: 2, frames: 4 } as const;
/** The sheets recolourCloth() starts from (see AZURE_CLOTH in palette.ts). */
export const RECOLOUR_SOURCES = { tilt: assetUrl('actions', 'tilt-azure'), cheer: assetUrl('actions', 'cheer-azure') } as const;
