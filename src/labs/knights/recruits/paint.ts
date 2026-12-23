// src/labs/knights/recruits/paint.ts — recruits to canvases, a few at a time so a full gallery
// never freezes the page.
import { figureFrame, portraitArt, type HouseId, type Mode, type State } from '../../../art/knights';
import type { Recruit } from '../../../knights/people';
import { FrameCache } from '../canvas';
import { h } from '../controls';

const who = (r: Recruit): string => `${r.id}-${r.tier}-${r.order}-${r.look.face.temper ?? 'usual'}`;
/** The part of a sprite's frame that a standing knight fills. */
const CROP: Readonly<Record<Mode, { x: number; y: number; w: number; h: number }>> = { foot: { x: 14, y: 21, w: 78, h: 80 }, mounted: { x: 26, y: 4, w: 112, h: 134 } };

export class Studio {
  private readonly frames = new FrameCache(260);
  private queue: { into: HTMLCanvasElement; paint: () => HTMLCanvasElement; crop?: { x: number; y: number } }[] = [];

  frame(r: Recruit, house: HouseId, mode: Mode, state: State, frame: number): HTMLCanvasElement {
    return this.frames.get(`${who(r)}-${house}-${mode}-${state}-${frame}`, () => figureFrame(r, { house, mode, state, frame }));
  }
  private face(r: Recruit, house: HouseId): HTMLCanvasElement { return this.frames.get(`${who(r)}-${house}-face`, () => portraitArt(r.look, house, r.traits)); }

  /** A canvas that fills in shortly. */
  portrait(r: Recruit, house: HouseId = r.house): HTMLCanvasElement {
    const into = h('canvas', { attrs: { width: '72', height: '72', role: 'img', 'aria-label': `Portrait of ${r.name}` } });
    this.queue.push({ into, paint: () => this.face(r, house) });
    return into;
  }
  standing(r: Recruit, house: HouseId, mode: Mode): HTMLCanvasElement {
    const crop = CROP[mode], into = h('canvas', { attrs: { width: String(crop.w), height: String(crop.h), role: 'img', 'aria-label': `${r.name}, ${mode === 'foot' ? 'on foot' : 'mounted'}` } });
    this.queue.push({ into, paint: () => this.frame(r, house, mode, 'idle', 0), crop });
    return into;
  }

  /** Forget anything still waiting: its place on screen is gone. */
  clear(): void { this.queue = []; }
  /** Paint what fits in this frame. Always at least one, so it finishes on any phone. */
  work(budget = 9): void {
    const until = performance.now() + budget;
    while (this.queue.length) {
      const { into, paint, crop } = this.queue.shift()!;
      into.getContext('2d')?.drawImage(paint(), -(crop?.x ?? 0), -(crop?.y ?? 0));
      if (performance.now() > until) return;
    }
  }
}
