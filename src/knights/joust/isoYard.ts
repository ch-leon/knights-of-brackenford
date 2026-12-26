// src/knights/joust/isoYard.ts — whichever field the competition is ridden on, dressed for two
// houses and drawn round the riders. The fields themselves are in fields/.
import { dressed } from '../../art/knights';
import { pmod } from '../../art/grounds/iso3d';
import type { Side } from '../../match/joust';
import { fieldOf, type Dressing, type Field, type Landing, type Mood } from './fields';
import { LAWN, put, TILT, type Ctx, type Piece } from './fields/kit';
import type { Cast } from './view';

/** How far each lane sits from the barrier, toward the viewer. In the film's units, like everything along the lane. */
export const ISO_LANE = { left: 24, right: -24 } as const;

/** A short ripple across neighbouring benches. Time starts at landing on a fall. */
export function response(seed: number, elapsed: number): 0 | 1 | 2 {
  const local = elapsed - (Math.abs(seed * 73) % 241);
  if (local < 0 || local >= 1400) return 0;
  return local < 125 || local >= 1040 ? 1 : 2;
}

interface Scenery { floor: Piece[]; far: Piece[]; near: Piece[] }

export class IsoYard {
  private field: Field = fieldOf('quarterday');
  private laid: Field | null = null;
  private dressing!: Dressing;
  private surround!: HTMLCanvasElement;
  private ground!: HTMLCanvasElement;
  private tilting!: Piece;
  private readonly kept = new Map<string, Scenery>();
  private worn = '';
  private readonly sections = new Map<number, readonly HTMLCanvasElement[]>();
  get daylight(): boolean { return !this.field.side.night; }

  get landing(): Landing { return this.field.landing; }

  dress({ houses, figures, field }: Cast): void {
    const key = `${field}/${houses.left}/${houses.right}/${figures.left.look.emblem}/${figures.right.look.emblem}/${figures.left.look.pattern}/${figures.right.look.pattern}`;
    if (key === this.worn) return;
    this.worn = key; this.field = fieldOf(field); this.kept.clear();
    if (this.laid !== this.field) { this.surround = this.field.surround(); this.ground = this.field.ground(); this.laid = this.field; }
    this.dressing = { houses: { left: dressed(houses.left, figures.left.look.pattern), right: dressed(houses.right, figures.right.look.pattern) }, emblems: { left: figures.left.look.emblem, right: figures.right.look.emblem } };
    const { art, v } = this.field.tilt(this.dressing);
    this.tilting = put(art, -TILT, v);
    const quiet = this.scenery({ beat: 0, fell: null }), roar = this.scenery({ beat: 1, fell: null });
    this.sections.clear();
    const upRows = [...roar.floor, ...roar.far];
    for (const row of [...quiet.floor, ...quiet.far]) {
      if (!row.section?.early) continue;
      const { seed, early } = row.section;
      const up = upRows.find((p) => p.section?.seed === seed);
      if (up) this.sections.set(seed, [row.image, early, up.image]);
    }
  }

  /** Paint how the field takes a fall before it is needed, one beat at a time. */
  ahead(fell: Side): (() => void)[] { return ([0, 1] as const).map((beat) => () => { this.scenery({ beat, fell }); }); }

  private scenery(m: Mood): Scenery {
    const key = `${m.beat}${m.fell ?? ''}`;
    let s = this.kept.get(key);
    if (!s) { const { field: f, dressing: d } = this; this.kept.set(key, s = { floor: f.floor(d, m), far: f.far(d, m), near: f.near(d, m) }); }
    return s;
  }

  behind(ctx: Ctx, w: number, h: number, ox: number, oy: number, m: Mood, cheer = -1): void {
    const s = this.surround, { floor, far } = this.scenery(m);
    for (let y = pmod(oy, s.height) - s.height; y < h; y += s.height) for (let x = pmod(ox, s.width) - s.width; x < w; x += s.width) ctx.drawImage(s, x, y);
    ctx.drawImage(this.ground, ox - LAWN.x, oy - LAWN.y);
    this.show(ctx, floor, ox, oy, cheer);
    this.show(ctx, far, ox, oy, cheer);
  }
  tilt(ctx: Ctx, ox: number, oy: number): void { this.show(ctx, [this.tilting], ox, oy); }
  /** What stands between us and the near lane. Kept low, or well off to the side. */
  front(ctx: Ctx, ox: number, oy: number, m: Mood): void { this.show(ctx, this.scenery(m).near, ox, oy); }

  private show(ctx: Ctx, pieces: readonly Piece[], ox: number, oy: number, cheer = -1): void {
    for (const p of pieces) {
      const section = p.section?.seed;
      const image = section === undefined ? p.image : this.sections.get(section)?.[response(section, cheer)] ?? p.image;
      ctx.drawImage(image, ox + p.x, oy + p.y);
    }
  }
}
