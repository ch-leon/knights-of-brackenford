// src/knights/save/upgrades.ts — bringing an older house save up to this version.
//
// To change the format: raise SAVE_VERSION by one and add the step that turns the previous
// version into it, e.g. `UPGRADES[1] = (save) => ({ ...save, sections: … })`. Steps run in
// order when a save is opened. The stored save is untouched until the next save, and even then
// the copy before it stays. An upgrade must pass on sections it does not know.

export const SAVE_VERSION = 3;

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

/** The land as version 3 began it: the plots everybody has, the rest in the order they are won, and the houses with land of their own. */
const LAND_THEN = {
  start: ['hobb', 'damp', 'crooked'], order: ['rows', 'duck', 'squirrel', 'tilt', 'nettle', 'bridge', 'low', 'keepback', 'stumps'],
  houses: ['lastlight-teal', 'lastlight-ruby', 'lastlight-azure', 'silverwind', 'lionheart', 'royal-guard', 'sun-templar', 'emerald', 'dragon', 'shadow', 'silver-wing', 'rusty-hedge'], each: 5, full: 72,
} as const;

/** Version 3 has real plots of land, where a house used to keep only a count of the fields it had won. Each becomes a plot, and any that don't fit are paid for. */
function settleTheLand(save: UpgradableSave): UpgradableSave {
  const { house } = save.sections;
  // Saved before quests paid in land at all: it gets what a new house has.
  if (!isObject(house) || house.land === undefined) return save;
  // Not a number of fields, so the house's own check should see it as it is.
  if (!Number.isInteger(house.land) || (house.land as number) < 0) return save;
  const { start, order, houses, each: apiece, full } = LAND_THEN, won = house.land as number, over = Math.max(0, won - order.length) * full;
  const since = typeof house.season === 'number' && typeof house.week === 'number' ? (house.season - 1) * 12 + house.week : 1;
  const plots = Object.fromEntries([...start.map((id) => [id, { owner: 'you', since: 1, why: 'start' }]), ...order.map((id, i) => [id, i < won ? { owner: 'you', since, why: 'older' } : { owner: 'wild' }])]);
  const paid = over && isObject(house.diary) && Array.isArray(house.diary.lines) && typeof house.crowns === 'number'
    ? { crowns: house.crowns + over, diary: { ...house.diary, lines: [...house.diary.lines, { what: 'crowns', text: 'More land than fits round one village, so some of it was sold', crowns: over }] } } : {};
  return { ...save, sections: { ...save.sections, house: { ...house, ...paid, land: { plots, away: Object.fromEntries(houses.filter((id) => id !== house.colours).map((id) => [id, apiece])) } } } };
}

/** `UPGRADES[n]` turns a version n save into version n + 1. */
export const UPGRADES: Readonly<Record<number, (save: UpgradableSave) => UpgradableSave>> = { 1: growTheMap, 2: settleTheLand };
