// The bigger map (save version 2): a village saved on the old one opens with everything where it was in the town, and goes on just as it would have.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TOWN, VILLAGE_H, VILLAGE_ROADS, VILLAGE_W } from '../../src/art/knights/village/layout';
import { CHECKS, gameFrom, nextWeek, saveOf, type Game } from '../../src/knights/game';
import { passTime, villageOf } from '../../src/knights/house';
import { decodeSave, encodeSave } from '../../src/knights/save/envelope';
import { UPGRADES, type UpgradableSave } from '../../src/knights/save/upgrades';
import { BUILDABLE, checkSpot, onLand, openSpots, planOf, type Village } from '../../src/knights/village';

/** A house in its fourth season with 18 buildings and knights halfway down the road, written by the last build before the map grew. */
const FILE = readFileSync(new URL('./fixtures/save-v1.json', import.meta.url), 'utf8');
interface Spot { gx: number; gy: number }
interface OldVillage { land: { w: number; h: number; rows: string[] }; buildings: (Spot & { uid: number; id: string })[]; residents: { id: string; x: number; y: number; doing: { kind: string; route?: { x: number; y: number }[] } }[] }
const old = (JSON.parse(FILE) as { version: number; sections: { village: OldVillage } }), before = old.sections.village;

const opened = (text: string): Game => {
  const read = decodeSave(text, CHECKS);
  if (read.status !== 'ok') throw new Error(JSON.stringify(read).slice(0, 300));
  return gameFrom(read.saved.sections)!;
};
/** Counted from the town's corner, whatever map it is on. Rounded, because 7.3 + 10 - 10 isn't quite 7.3. */
const fromTown = (v: unknown, gx: number, gy: number): unknown => JSON.parse(JSON.stringify(v), (k, x: unknown) => (typeof x !== 'number' ? x : Math.round((k === 'gx' || k === 'x' ? x - gx : k === 'gy' || k === 'y' ? x - gy : x) * 1e6) / 1e6));
/** The same game, but played on the old map: the town and nothing else. */
const onOldMap = (g: Game): Game => {
  const v = fromTown(g.village, TOWN.gx, TOWN.gy) as Game['village'];
  return { ...g, village: { ...v, land: before.land } };
};

describe('a village from before the map grew', () => {
  it('was saved on the old map, in the old shape', () => {
    expect(old.version).toBe(1); expect(before.land).toMatchObject({ w: 18, h: 16 }); expect(before.buildings).toHaveLength(18);
    expect(before.residents.some((r) => r.doing.kind === 'walk' && r.doing.route!.length > 0)).toBe(true);
  });
  it('opens with every building and every knight in the same place in the town', () => {
    const { village } = opened(FILE);
    expect(village.buildings).toHaveLength(before.buildings.length);
    expect(fromTown(village.buildings, TOWN.gx, TOWN.gy)).toEqual(before.buildings);
    expect(fromTown(village.residents, TOWN.gx, TOWN.gy)).toEqual(fromTown(before.residents, 0, 0));
  });
  it('opens on today’s land, with the town’s ground as it was under it', () => {
    const { village: { land } } = opened(FILE);
    expect(land).toEqual({ w: VILLAGE_W, h: VILLAGE_H, rows: VILLAGE_ROADS });
    expect(land.rows.slice(TOWN.gy, TOWN.gy + TOWN.h).map((r) => r.slice(TOWN.gx, TOWN.gx + TOWN.w))).toEqual(before.land.rows);
  });
  it('has a legal spot under every building, the same footpaths, and the same room to build', () => {
    const g = opened(FILE), v = villageOf(g), was = villageOf(onOldMap(g));
    for (const p of v.buildings) expect(checkSpot(v, p.id, p.gx, p.gy, p.uid), p.id).toEqual({ ok: true });
    expect(fromTown(planOf(v).footpaths, TOWN.gx, TOWN.gy)).toEqual(planOf(was).footpaths);
    for (const id of BUILDABLE) expect(fromTown(openSpots(v, id), TOWN.gx, TOWN.gy), id).toEqual(openSpots(was, id));
  });
  it('earns, trains and walks just as it would have on the old map, for six weeks', () => {
    let now = opened(FILE), was = onOldMap(now);
    for (let week = 0; week < 6; week++) {
      now = passTime(now, 311).game; was = passTime(was, 311).game;
      expect(now.house).toEqual(was.house);
      expect(fromTown({ ...now.village, land: 0 }, TOWN.gx, TOWN.gy)).toEqual(fromTown({ ...was.village, land: 0 }, 0, 0));
      now = nextWeek(now); was = nextWeek(was);
    }
  });
  it('comes back the same from a save in the new shape', () => {
    const g = opened(FILE), { summary, sections } = saveOf(g);
    expect(opened(encodeSave({ revision: 8, savedAt: 1, summary }, new Map(Object.entries(sections).map(([k, v]) => [k, JSON.stringify(v)]))))).toEqual(g);
  });
});

describe('moving a save to the bigger map', () => {
  const move = (sections: Record<string, unknown>): UpgradableSave => UPGRADES[1]!({ summary: {}, sections });
  it('leaves everything but the village alone, and a save with no village', () => {
    const { village, ...rest } = old.sections as Record<string, unknown>, out = move({ ...rest, village, later: { x: 1 } });
    const { village: moved, ...same } = out.sections;
    expect(same).toEqual({ ...rest, later: { x: 1 } }); expect(moved).not.toEqual(village);
    expect(move({ house: 1 }).sections).toEqual({ house: 1 });
  });
  it.each([[null], ['town'], [{}], [{ land: null }], [{ land: { rows: 'x' } }], [{ land: { rows: [1] }, buildings: [null, 'keep', { gx: '3' }], residents: 4 }]])('doesn’t fall over on a broken village: %j', (village) => {
    const out = move({ village }).sections.village;
    expect(CHECKS.village!(out)).not.toBeNull();
  });
});

describe('the land round the town', () => {
  it('can’t be built on, and no footpath crosses it', () => {
    const v: Village = villageOf(opened(FILE)), inside = (x: number, y: number): boolean => x >= TOWN.gx && y >= TOWN.gy && x < TOWN.gx + TOWN.w && y < TOWN.gy + TOWN.h;
    for (let y = 0; y < VILLAGE_H; y++) for (let x = 0; x < VILLAGE_W; x++) expect(onLand(v.land, x, y), `${x},${y}`).toBe(inside(x, y));
    expect(checkSpot(v, 'banner', 3, 3)).toMatchObject({ ok: false });
    expect(planOf(v).footpaths.every((f) => inside(f.x, f.y))).toBe(true);
  });
  it('is drawn on a map with straight edges', () => { expect(VILLAGE_ROADS).toHaveLength(VILLAGE_H); for (const r of VILLAGE_ROADS) expect(r).toHaveLength(VILLAGE_W); });
});
