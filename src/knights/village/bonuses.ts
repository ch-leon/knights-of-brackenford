// src/knights/village/bonuses.ts — what buildings gain from standing next to each other.
import type { StatId } from '../../art/knights/roster';
import { building } from '../../art/knights/village/catalogue';
import { BONUSES, TRADES, VILLAGE, type BonusRule, type Reach } from './tuning';
import type { Effect, Gains, Placed, Stats, Village } from './types';

export interface Bonus { rule: string; name: string; /** The neighbour it comes from. */ from: number; effect: Effect }

/** Side by side. Corners don't count. */
export function neighbours(a: Pick<Placed, 'id' | 'gx' | 'gy'>, b: Pick<Placed, 'id' | 'gx' | 'gy'>): boolean {
  const A = building(a.id), B = building(b.id);
  const dx = Math.max(b.gx - (a.gx + A.w), a.gx - (b.gx + B.w)), dy = Math.max(b.gy - (a.gy + A.h), a.gy - (b.gy + B.h));
  return dx <= VILLAGE.neighbourGap && dy <= VILLAGE.neighbourGap && (dx < 0 || dy < 0);
}

function reaches(rule: BonusRule, id: Placed['id']): boolean {
  const to: Reach = rule.b;
  if (to === 'visited') return id !== rule.a && TRADES[id].places > 0;
  return typeof to === 'string' ? to === id : to.includes(building(id).group);
}

export function findBonuses(buildings: readonly Placed[]): Map<number, Bonus[]> {
  const out = new Map<number, Bonus[]>(buildings.map((p) => [p.uid, []]));
  const give = (to: Placed, from: Placed, rule: BonusRule, effect?: Effect): void => {
    const list = out.get(to.uid)!;
    if (effect && !list.some((b) => b.rule === rule.id)) list.push({ rule: rule.id, name: rule.name, from: from.uid, effect });
  };
  for (const a of buildings) for (const rule of BONUSES) {
    if (rule.a !== a.id) continue;
    for (const b of buildings) if (b !== a && reaches(rule, b.id) && neighbours(a, b)) { give(a, b, rule, rule.toA); give(b, a, rule, rule.toB); }
  }
  return out;
}

const found = new WeakMap<readonly Placed[], Map<number, Bonus[]>>();
export function bonusesOf(buildings: readonly Placed[]): Map<number, Bonus[]> {
  let b = found.get(buildings);
  if (!b) found.set(buildings, b = findBonuses(buildings));
  return b;
}

export function addGains(a: Gains, b: Gains): Gains {
  const both = (x: Partial<Stats> = {}, y: Partial<Stats> = {}): Partial<Stats> => {
    const out = { ...x };
    for (const [k, n] of Object.entries(y) as [StatId, number][]) out[k] = (out[k] ?? 0) + n;
    return out;
  };
  const lessons = both(a.lessons, b.lessons), stats = both(a.stats, b.stats);
  return {
    ...(Object.keys(lessons).length ? { lessons } : {}),
    ...(Object.keys(stats).length ? { stats } : {}),
    ...(a.coins || b.coins ? { coins: (a.coins ?? 0) + (b.coins ?? 0) } : {}),
    ...(a.rest || b.rest ? { rest: (a.rest ?? 0) + (b.rest ?? 0) } : {}),
  };
}

export interface Offer { places: number; seconds: number; tires: number; appeal: number; gives: Gains }
/** What a building offers with its neighbours counted, and anything odd that lives there. */
export function offerOf(v: Pick<Village, 'buildings' | 'quirks' | 'shut' | 'runs'>, uid: number): Offer {
  const p = v.buildings.find((b) => b.uid === uid)!, t = TRADES[p.id];
  const offer: Offer = { places: t.places, seconds: t.seconds, tires: t.tires, appeal: 1, gives: t.gives };
  // Nobody visits a statue, whatever it stands beside.
  if (!t.places) return offer;
  if (v.shut?.some((s) => s.uid === uid)) return { ...offer, places: 0 };
  for (const { effect } of [...bonusesOf(v.buildings).get(uid)!, ...(v.quirks ?? []).filter((q) => q.id === p.id)]) {
    offer.places += effect.places ?? 0; offer.seconds *= 1 - (effect.quicker ?? 0); offer.appeal *= effect.appeal ?? 1;
    offer.gives = addGains(offer.gives, effect);
  }
  // Whoever runs it does all the work there, and is paid by the week (src/knights/game/estate.ts).
  if (v.runs?.some((r) => r.uid === uid)) offer.places = 0;
  return offer;
}
