// src/knights/save/upgrades.ts — bringing an older house save up to this version.
//
// To change the format: raise SAVE_VERSION by one and add the step that turns the previous
// version into it, e.g. `UPGRADES[1] = (save) => ({ ...save, sections: … })`. Steps run in
// order when a save is opened. The stored save is untouched until the next save, and even then
// the copy before it stays. An upgrade must pass on sections it does not know.

export const SAVE_VERSION = 2;

/** The parts of a save an upgrade may change. */
export interface UpgradableSave {
  summary: unknown;
  sections: Record<string, unknown>;
}

type Loose = Record<string, unknown>;
const isObject = (v: unknown): v is Loose => v !== null && typeof v === 'object' && !Array.isArray(v);
const each = (list: unknown, change: (item: Loose) => Loose): unknown => (Array.isArray(list) ? list.map((item: unknown) => (isObject(item) ? change(item) : item)) : list);

/** What the bigger map of version 2 put round the town's 18 × 16 tiles. Written out here because old saves will always need these, whatever the map is by then. */
const ROUND = { left: 10, top: 7, w: 38, h: 32 } as const;

/**
 * Version 2 has the land round the town on the map, so the town no longer starts in the corner. Everything
 * the village keeps by position moves with it: buildings, knights, and the tiles they have still to cross.
 * Whatever makes no sense is passed on as it is, for the village's own check to refuse.
 */
function growTheMap(save: UpgradableSave): UpgradableSave {
  const { village } = save.sections;
  if (!isObject(village) || !isObject(village.land) || !Array.isArray(village.land.rows)) return save;
  const by = (v: unknown, n: number): unknown => (typeof v === 'number' ? v + n : v), cell = (c: Loose): Loose => ({ ...c, x: by(c.x, ROUND.left), y: by(c.y, ROUND.top) });
  const rows = (village.land.rows as unknown[]).map((r) => (typeof r === 'string' ? `${','.repeat(ROUND.left)}${r}`.padEnd(ROUND.w, ',') : r)), blank = ','.repeat(ROUND.w);
  const land = { w: ROUND.w, h: ROUND.h, rows: [...Array.from({ length: ROUND.top }, () => blank), ...rows, ...Array.from({ length: Math.max(0, ROUND.h - ROUND.top - rows.length) }, () => blank)] };
  return { ...save, sections: { ...save.sections, village: {
    ...village, land, buildings: each(village.buildings, (b) => ({ ...b, gx: by(b.gx, ROUND.left), gy: by(b.gy, ROUND.top) })),
    residents: each(village.residents, (r) => ({ ...cell(r), doing: isObject(r.doing) && r.doing.kind === 'walk' ? { ...r.doing, route: each(r.doing.route, cell) } : r.doing })),
  } } };
}

/** `UPGRADES[n]` turns a version n save into version n + 1. */
export const UPGRADES: Readonly<Record<number, (save: UpgradableSave) => UpgradableSave>> = { 1: growTheMap };
