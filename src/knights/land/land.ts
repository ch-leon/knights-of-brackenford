// src/knights/land/land.ts — the rules of who holds which plot. Pure. The game moves land with `movePlot` in
// src/knights/house/holdings.ts, which uses `transfer` and does what follows from it.
import { HOUSE_IDS, isHouseId, type HouseId } from '../../art/knights/palette';
import { PLOT_IDS, PLOTS } from '../../art/knights/village/plots';
import { LAND } from './tuning';
import type { Holder, Holding, LandMove, LandState, PlotId } from './types';

const inOrder: readonly PlotId[] = [...LAND.start, ...LAND.order];

/** The land as a new house finds it. */
export function newLand(yours: HouseId): LandState {
  const plots = Object.fromEntries(PLOT_IDS.map((id): [PlotId, Holding] => [id, (LAND.start as readonly PlotId[]).includes(id) ? { owner: 'you', since: 1, why: 'start' } : { owner: 'wild' }])) as Record<PlotId, Holding>;
  return { plots, away: Object.fromEntries(HOUSE_IDS.filter((id) => id !== yours).map((id) => [id, LAND.rivals])) };
}

/** The plots round your village somebody has, in the order they are won. */
export const plotsOf = (land: LandState, who: Holder): PlotId[] => inOrder.filter((id) => land.plots[id].owner === who);
/** All the plots a rival house has, round its own village and round yours. */
export const plotsHeld = (land: LandState, who: HouseId): number => (land.away[who] ?? 0) + plotsOf(land, who).length;
/** What the next land you win will be, or null when there is none left. */
export const nextPlot = (land: LandState): PlotId | null => plotsOf(land, 'wild')[0] ?? null;
const midOf = (id: PlotId): { x: number; y: number } => { const { gx, gy, w, h } = PLOTS[id]; return { x: gx + w / 2, y: gy + h / 2 }; };
const BESIDE = Object.fromEntries(PLOT_IDS.map((id): [PlotId, readonly PlotId[]] => { const a = midOf(id), far = (o: PlotId): number => { const b = midOf(o); return Math.hypot(a.x - b.x, a.y - b.y); }; return [id, PLOT_IDS.filter((o) => o !== id).sort((x, y) => far(x) - far(y)).slice(0, 2)]; })) as Record<PlotId, readonly PlotId[]>;
/** The two plots nearest this one, whoever has them. What spreads from a plot reaches these and no further. */
export const beside = (id: PlotId): readonly PlotId[] => BESIDE[id];
export const groundOf = (id: PlotId): (typeof PLOTS)[PlotId]['ground'] => PLOTS[id].ground;

export type Transfer =
  /** `plot` is null when it was one round a rival's own village, which you can't see. */
  | { ok: true; land: LandState; plot: PlotId | null }
  /** `full`: you were due a plot and there is no room for one. The rival who lost it still has. `nothing`: whoever it was to come from hasn't got it. */
  | { ok: false; why: 'full'; land: LandState } | { ok: false; why: 'nothing' };

/**
 * One plot, from one holder to another. Name the plot, or leave it out and it is:
 * - a wild one: the next in the order;
 * - one of yours: the last in the order, so what you began with goes last;
 * - a rival's: one they have round your village if there is one. Otherwise they lose one round their own, and if
 *   you are the winner the next wild plot here becomes yours in its place.
 */
export function transfer(land: LandState, { from, to, why, plot }: LandMove, turn: number): Transfer {
  if (from === to || (plot && land.plots[plot].owner !== from)) return { ok: false, why: 'nothing' };
  const here = plotsOf(land, from), pick = plot ?? (from === 'you' ? here[here.length - 1] : here[0]);
  const give = (l: LandState, id: PlotId): LandState => ({ ...l, plots: { ...l.plots, [id]: to === 'wild' ? { owner: to } : { owner: to, since: turn, why } } });
  if (pick) return { ok: true, land: give(land, pick), plot: pick };
  if (from === 'wild') return to === 'you' ? { ok: false, why: 'full', land } : { ok: false, why: 'nothing' };
  if (from === 'you' || !land.away[from]) return { ok: false, why: 'nothing' };
  const less: LandState = { ...land, away: { ...land.away, [from]: land.away[from] - 1 } };
  if (to === 'wild') return { ok: true, land: less, plot: null };
  if (to !== 'you') return { ok: true, land: { ...less, away: { ...less.away, [to]: (less.away[to] ?? 0) + 1 } }, plot: null };
  const next = nextPlot(land);
  return next ? { ok: true, land: give(less, next), plot: next } : { ok: false, why: 'full', land: less };
}

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const isCount = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 0;
/** Whether a saved piece of land is whole. */
export function isLand(v: unknown): v is LandState {
  if (!isRecord(v) || !isRecord(v.plots) || !isRecord(v.away)) return false;
  const { plots } = v;
  return PLOT_IDS.every((id) => { const p = plots[id]; return isRecord(p) && (p.owner === 'wild' || ((p.owner === 'you' || isHouseId(p.owner)) && isCount(p.since) && typeof p.why === 'string')); })
    && Object.entries(v.away).every(([id, n]) => isHouseId(id) && isCount(n));
}
