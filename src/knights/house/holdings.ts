// src/knights/house/holdings.ts — land coming to your house and leaving it. `movePlot` is the only thing that changes who owns a plot.
import { groundOf, LAND, LAND_WORDS, plotsOf, rentedPlots, transfer, type LandMove, type PlotId } from '../land';
import { change, note, turnOf } from './house';
import { SPOILS } from './tuning';
import type { HouseState } from './types';
import { WORDS } from './words';

export interface Moved { house: HouseState; /** False if it wasn't theirs to lose, and nothing has changed. */ ok: boolean; /** The plot by your village that changed hands, if it was one of those. */ plot: PlotId | null }

/** Move one plot to a new owner, and write it down. Land that comes to you when there is none left to have is paid in crowns. */
export function movePlot(h: HouseState, move: LandMove): Moved {
  const done = transfer(h.land, move, turnOf(h));
  if (!done.ok) return done.why === 'full' ? { house: change({ ...h, land: done.land }, { crowns: LAND.full }, LAND_WORDS.full), ok: true, plot: null } : { house: h, ok: false, plot: null };
  const house = { ...h, land: done.land }, { plot } = done;
  return { house: move.to === 'you' && plot ? note(house, { what: 'news', text: LAND_WORDS.won(plot, groundOf(plot), plotsOf(house.land, 'you').length) }) : house, ok: true, plot };
}

export function payRent(h: HouseState): HouseState {
  const n = rentedPlots(h.land);
  return n ? change(h, { crowns: n * SPOILS.rent }, WORDS.rent(n)) : h;
}
