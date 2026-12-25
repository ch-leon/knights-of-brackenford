// src/labs/knights/villageHomes.ts — the cottages, yards and barn on the village map: which there are, and their pictures. The
// stage draws them among its buildings, but they stand on plots, not in the town, and can't be moved.
import {
  BARN, BARN_TILES, barnArt, cottageArt, cornerOf, frameArt, glowOf, HOME_TILES, HOMESTEADS, litColours, livery, YARD_LIT, YARD_TILES, yardArt, type Drawn, type HomeLook, type LotArt, type PlotId, type Season,
} from '../../art/knights';
import type { PixelBuffer } from '../../art/pixel';
import { toCanvas, trimmed } from './canvas';

/** Somebody's home. `building` is the week it goes up. */
export interface Home { plot: PlotId; family: string; look: HomeLook; building: boolean }
export interface HomeStill extends Drawn { image: HTMLCanvasElement; glow: HTMLCanvasElement | null; art: PixelBuffer; moving: LotArt['moving']; /** Whose it is. The barn is everybody's. */ family?: string }
interface Spot { at: string; gx: number; gy: number; size: number; key: string; family?: string; paint(): LotArt }

// Nothing on a cottage is in the house's colours, so any will do.
const PLAIN = livery('emerald'), LIT = new Set([...litColours('keep', PLAIN), ...YARD_LIT]);

export class Homes {
  private spots: Spot[] = [];
  private lived: ReadonlySet<PlotId> = new Set();
  private readonly shown = new Map<string, { key: string; still: HomeStill }>();
  private list: readonly Home[] | null = null;
  private season: Season = 'summer';

  /** Whether the barn is up, which is whether anybody has been told who lives here. */
  get any(): boolean { return this.list !== null; }
  isLived(plot: PlotId): boolean { return this.lived.has(plot); }

  /** Returns whether anything is different. */
  set(list: readonly Home[] | null, season: Season): boolean {
    const same = season === this.season && (list === null) === (this.list === null) && JSON.stringify(list) === JSON.stringify(this.list);
    if (same) return false;
    this.list = list; this.season = season; this.lived = new Set(list?.map((h) => h.plot));
    this.spots = !list ? [] : [
      { at: 'barn', gx: BARN.gx, gy: BARN.gy, size: BARN_TILES, key: `barn/${season}`, paint: () => barnArt(PLAIN, season) },
      ...list.flatMap(({ plot, family, look, building }): Spot[] => {
        const { cottage, yard } = HOMESTEADS[plot];
        return [
          { at: `${plot}/home`, ...cottage, size: HOME_TILES, family, key: building ? `frame/${season}` : `${look.shape}/${look.door}/${season}`, paint: () => (building ? frameArt(PLAIN, season) : cottageArt(look, PLAIN, season)) },
          ...(building ? [] : [{ at: `${plot}/yard`, ...yard, size: YARD_TILES, family, key: `${look.yard}/${season}`, paint: () => yardArt(look.yard, PLAIN, season) }]),
        ];
      }),
    ];
    for (const at of this.shown.keys()) if (!this.spots.some((s) => s.at === at)) this.shown.delete(at);
    return true;
  }

  /** Paint what is waiting until the clock says stop. Whatever stood there before stays up until its turn. Returns whether anything changed. */
  paint(until: number): boolean {
    let some = false;
    for (const s of this.spots) {
      const was = this.shown.get(s.at);
      if (was?.key === s.key && was.still.family === s.family) continue;
      if (some && performance.now() >= until) break;
      const whole = s.paint(), cut = trimmed(whole.buf), { buf } = cut, o = cornerOf(s), left = o.x - whole.x + cut.x, top = o.y - whole.y + cut.y, glow = glowOf(buf, LIT), moving = whole.moving.map((m) => ({ ...m, x: m.x - cut.x, y: m.y - cut.y }));
      this.shown.set(s.at, { key: s.key, still: { gx: s.gx, gy: s.gy, w: s.size, h: s.size, left, top, right: left + buf.w, bottom: top + buf.h, image: toCanvas(buf), glow: glow && toCanvas(glow), art: buf, moving, ...(s.family ? { family: s.family } : {}) } });
      some = true;
    }
    return some;
  }
  get stills(): HomeStill[] { return [...this.shown.values()].map((s) => s.still); }
}
