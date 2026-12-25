// src/knights/village/build.ts — putting buildings up, moving them and taking them down.
import { BUILDING_IDS, building, type BuildingId } from '../../art/knights/village/catalogue';
import { bonusesOf, findBonuses, type Bonus } from './bonuses';
import { footprint, isRoad, makePlan, onLand, planOf, routeTo, townBox } from './land';
import { TRADES, VILLAGE } from './tuning';
import type { Cell, Placed, Village } from './types';

export type Refusal = 'offLand' | 'road' | 'taken' | 'noRoad' | 'cutsOff' | 'coins' | 'keep' | 'gone';
export type Check = { ok: true } | { ok: false; why: Refusal; /** The building in the way, or the one left with no way in. */ uid?: number };

/** Everything the player can put up. The keep comes with the village. */
export const BUILDABLE: readonly BuildingId[] = BUILDING_IDS.filter((id) => id !== 'keep');

export const placedOf = (v: Village, uid: number): Placed | undefined => v.buildings.find((p) => p.uid === uid);
export function buildingOn(v: Village, x: number, y: number): Placed | undefined {
  return v.buildings.find((p) => { const { w, h } = building(p.id); return x >= p.gx && y >= p.gy && x < p.gx + w && y < p.gy + h; });
}

/** The list as it would be. A new building is last, with the uid it would get. */
function withOne(v: Village, id: BuildingId, gx: number, gy: number, moving?: number): Placed[] {
  return moving === undefined ? [...v.buildings, { uid: v.nextUid, id, gx, gy }] : v.buildings.map((p) => (p.uid === moving ? { ...p, gx, gy } : p));
}

/** What this one costs here today. Show this, not the number in the tuning file. */
export const costOf = ({ cut = 1 }: Pick<Village, 'cut'>, id: BuildingId): number => Math.ceil(TRADES[id].cost * cut);

/** Whether a building can go here. Give `moving` when it is already up and only changing places. */
export function checkSpot(v: Village, id: BuildingId, gx: number, gy: number, moving?: number): Check {
  if (moving === undefined && id === 'keep') return { ok: false, why: 'keep' };
  const tiles = footprint({ id, gx, gy });
  if (tiles.some((t) => !onLand(v.land, t.x, t.y))) return { ok: false, why: 'offLand' };
  for (const t of tiles) {
    const there = buildingOn(v, t.x, t.y);
    if (there && there.uid !== moving) return { ok: false, why: 'taken', uid: there.uid };
  }
  if (tiles.some((t) => isRoad(v.land, t.x, t.y))) return { ok: false, why: 'road' };
  const mine = moving ?? v.nextUid, { cutOff } = makePlan(v.land, withOne(v, id, gx, gy, moving));
  if (cutOff.includes(mine)) return { ok: false, why: 'noRoad' };
  if (cutOff.length) return { ok: false, why: 'cutsOff', uid: cutOff[0] };
  if (moving === undefined && v.coins < costOf(v, id)) return { ok: false, why: 'coins' };
  return { ok: true };
}

/** Send everyone on by the new map: into the same building if it is still there, or to think again. */
function resettle(v: Village, changed?: number): void {
  const plan = planOf(v);
  for (const r of v.residents) {
    const d = r.doing;
    if (d.kind === 'use') {
      const door = d.at === changed ? undefined : plan.doors.get(d.at);
      if (door) { r.x = door.x; r.y = door.y; } else r.doing = { kind: 'idle', left: 1 };
    } else if (d.kind === 'walk') {
      const goal = d.to === null ? d.route[d.route.length - 1] : plan.doors.get(d.to);
      const route = goal && routeTo(plan, r, goal);
      r.doing = route ? { ...d, route } : { kind: 'idle', left: 1 };
    }
  }
}

export function place(v: Village, id: BuildingId, gx: number, gy: number): Check & { uid?: number } {
  const check = checkSpot(v, id, gx, gy);
  if (!check.ok) return check;
  const uid = v.nextUid;
  v.buildings = withOne(v, id, gx, gy); v.nextUid++; v.coins -= costOf(v, id);
  resettle(v);
  return { ok: true, uid };
}

export function move(v: Village, uid: number, gx: number, gy: number): Check {
  const p = placedOf(v, uid);
  if (!p) return { ok: false, why: 'gone' };
  const check = checkSpot(v, p.id, gx, gy, uid);
  if (!check.ok || (p.gx === gx && p.gy === gy)) return check;
  v.buildings = withOne(v, p.id, gx, gy, uid);
  resettle(v, uid);
  return check;
}

export const refundFor = (id: BuildingId): number => Math.floor(TRADES[id].cost * VILLAGE.refund);

export function remove(v: Village, uid: number): Check {
  const p = placedOf(v, uid);
  if (!p) return { ok: false, why: 'gone' };
  if (p.id === 'keep') return { ok: false, why: 'keep' };
  v.buildings = v.buildings.filter((b) => b.uid !== uid); v.coins += refundFor(p.id);
  for (const r of v.residents) if (r.last === uid) r.last = null;
  resettle(v, uid);
  return { ok: true };
}

export interface NewBonus extends Bonus { /** The building that gains. */ to: number }
/** The bonuses a building would bring here, for itself and for its neighbours, that aren't there without it. */
export function bonusesAt(v: Village, id: BuildingId, gx: number, gy: number, moving?: number): NewBonus[] {
  const before = moving === undefined ? bonusesOf(v.buildings) : findBonuses(v.buildings.filter((p) => p.uid !== moving)), out: NewBonus[] = [];
  for (const [to, list] of findBonuses(withOne(v, id, gx, gy, moving))) for (const b of list) if (!before.get(to)?.some((o) => o.rule === b.rule)) out.push({ ...b, to });
  return out;
}

/** Every corner tile a building could stand on, money aside. */
export function openSpots(v: Village, id: BuildingId, moving?: number): Cell[] {
  const out: Cell[] = [];
  const { x0, y0, x1, y1 } = townBox(v.land);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const c = checkSpot(v, id, x, y, moving); if (c.ok || c.why === 'coins') out.push({ x, y }); }
  return out;
}

/** A good first guess: somewhere open near `near`, leaning towards spots that earn a bonus. */
export function suggestSpot(v: Village, id: BuildingId, near: Cell, spots = openSpots(v, id)): Cell | null {
  const { w, h } = building(id);
  let best: Cell | null = null, least = Infinity;
  for (const s of spots) {
    const score = Math.hypot(s.x + w / 2 - near.x, s.y + h / 2 - near.y) - 4 * Math.min(2, bonusesAt(v, id, s.x, s.y).length);
    if (score < least) { best = s; least = score; }
  }
  return best;
}
