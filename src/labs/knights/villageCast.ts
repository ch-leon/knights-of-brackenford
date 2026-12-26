// src/labs/knights/villageCast.ts — the knights on the village map: where each one is drawn, what
// they are doing there, and their half-size sprites.
import { building, CLIPS, figureKey, figureOf, frameCount, knightFrame, SIZES, type BuildingId, type HouseId, type Mode, type Someone, type State } from '../../art/knights';
import { workFrame, type Task } from '../../art/knights/village/work';
import { PixelBuffer } from '../../art/pixel';
import type { Village } from '../../knights/village';
import { reduce } from '../art/chibi/scale';
import { toCanvas } from './canvas';

/** A place to stand on a lot, in tiles from its top corner. */
export interface Spot { u: number; v: number; right: boolean }
/** Open-air buildings, where you can watch them at it. Everywhere else they go indoors. One spot more than the places, for a banner's extra. */
export const ACTS: Partial<Readonly<Record<BuildingId, { state: State; spots: readonly Spot[] }>>> = {
  pellYard: { state: 'slash', spots: [{ u: 0.98, v: 1.15, right: true }, { u: 0.4, v: 1.62, right: true }, { u: 0.8, v: 0.32, right: false }, { u: 1.72, v: 1.24, right: false }] },
  sparringRing: { state: 'idle', spots: [{ u: 23 / 32, v: 43 / 32, right: true }, { u: 43 / 32, v: 23 / 32, right: false }, { u: 1.8, v: 1.74, right: false }] },
  archeryButts: { state: 'idle', spots: [{ u: 2.45, v: 0.42, right: false }, { u: 2.45, v: 1.02, right: false }, { u: 2.45, v: 1.62, right: false }, { u: 2.72, v: 1.3, right: false }] },
  field: { state: 'slash', spots: [{ u: 0.55, v: 1.5, right: true }, { u: 1.5, v: 0.8, right: false }, { u: 1.4, v: 1.6, right: false }] },
  market: { state: 'idle', spots: [{ u: 0.95, v: 1.05, right: true }, { u: 1.25, v: 1.62, right: false }, { u: 1.72, v: 1.2, right: false }, { u: 0.5, v: 1.85, right: true }] },
  smithy: { state: 'idle', spots: [{ u: 42 / 32, v: 62 / 32, right: true }, { u: 60 / 32, v: 44 / 32, right: false }] },
  stables: { state: 'idle', spots: [17, 43, 69].map((u) => ({ u: u / 32, v: 50 / 32, right: true })) },
  garden: { state: 'idle', spots: [{ u: 1.0, v: 1.6, right: true }, { u: 1.6, v: 1.0, right: false }] },
  tiltyard: { state: 'lanceCharge', spots: [{ u: 1.1, v: 2.0, right: true }, { u: 1.1, v: 2.5, right: true }, { u: 1.1, v: 2.25, right: true }] },
};
export const outdoors = (id: BuildingId): boolean => ACTS[id] !== undefined;

export interface Actor {
  id: string;
  /** Where they are drawn, in tile corners. */
  gx: number; gy: number; right: boolean;
  /** The building they are using, and which of its spots. */
  at: number | null; spot: number;
  indoors: boolean;
  state: State; mode: Mode; frame: number;
  /** Village time they last left somewhere pleased with themselves. */
  cheered: number;
  /** Nodded off, on their feet or in the saddle. */
  asleep?: boolean;
}

/** How somebody goes about things, if it isn't how the rules have it. See villageHabits.ts. */
export interface Manner {
  asleep(r: Village['residents'][number]): boolean;
  walk(r: Village['residents'][number], to: { gx: number; gy: number }): { gx: number; gy: number; halt: boolean };
}

/** Which frame a clip shows after so many milliseconds. */
export function frameAt(state: State, ms: number): number {
  const { hold, loopFrom } = CLIPS[state], whole = hold.reduce((a, b) => a + b, 0), once = hold.slice(0, loopFrom).reduce((a, b) => a + b, 0);
  let t = ms < whole ? Math.max(0, ms) : once + ((ms - once) % (whole - once)), f = 0;
  while (f < hold.length - 1 && t >= hold[f]) t -= hold[f++];
  return f;
}

const CHEER_MS = 860;
/** Village milliseconds a rider takes down the tilt; the ride back takes as long again. */
const LAP_MS = 2600;

export class Cast {
  readonly actors: Actor[] = [];

  /** Someone has just left with something. */
  cheer(id: string, ms: number): void { const a = this.actors.find((k) => k.id === id); if (a) a.cheered = ms; }

  /** Catch up with the village. `ms` is village time, `dt` how much of it has passed since the last picture. */
  follow(v: Village, ms: number, dt: number, manner?: Manner): void {
    if (this.actors.length !== v.residents.length || v.residents.some((r, i) => r.id !== this.actors[i].id)) {
      this.actors.length = 0;
      for (const r of v.residents) this.actors.push({ id: r.id, gx: r.x + 0.5, gy: r.y + 0.5, right: true, at: null, spot: 0, indoors: false, state: 'idle', mode: 'foot', frame: 0, cheered: -Infinity });
    }
    // Free vacated spots before assigning arrivals, even when the departing
    // visitor comes later in roster order on the same tick.
    v.residents.forEach(({ doing }, i) => {
      if (doing.kind !== 'use' || doing.at !== this.actors[i].at) this.actors[i].at = null;
    });
    v.residents.forEach((r, i) => {
      const a = this.actors[i], using = r.doing.kind === 'use' ? r.doing.at : null, place = using === null ? undefined : v.buildings.find((p) => p.uid === using);
      // The spare fighter steps into an empty corner before anyone swings.
      if (using !== a.at || (place?.id === 'sparringRing' && a.spot === 2)) {
        a.at = using;
        const taken = new Set(this.actors.filter((o) => o !== a && o.at === using).map((o) => o.spot));
        for (a.spot = 0; taken.has(a.spot); a.spot++);
      }
      // Each keeps to their own side of the road, so a crowd doesn't stack up into one knight.
      let gx = r.x + 0.5 + ((i % 3) - 1) * 0.17, gy = r.y + 0.5 + ((i % 4) - 1.5) * 0.13;
      const act = place && ACTS[place.id], was = a.indoors;
      a.indoors = !!place && !act; a.mode = 'foot'; a.asleep = !!act && !!manner?.asleep(r);
      let halt = false;
      const beat = ms + i * 137;
      if (place && act) {
        const s = act.spots[a.spot % act.spots.length];
        gx = place.gx + s.u; gy = place.gy + s.v; a.state = act.state;
        if (act.state === 'lanceCharge') {
          if (a.asleep) { a.gx = gx; a.gy = gy; a.mode = 'mounted'; a.right = true; a.state = 'idle'; a.frame = frameAt('idle', beat / 2); return; }
          const lap = (ms / LAP_MS + a.spot * 0.7) % 2, home = lap > 1, w = building(place.id).w - 2.6;
          gx += (home ? 2 - lap : lap) * w; a.mode = 'mounted'; a.right = !home; a.state = home ? 'walk' : 'lanceCharge';
          a.frame = home ? Math.floor(beat / 70) % 8 : 2 + (Math.floor(beat / 65) % 8);
          a.gx = gx; a.gy = gy; return;
        }
      }
      if (!place && manner) ({ gx, gy, halt } = manner.walk(r, { gx, gy }));
      const dx = gx - a.gx, dy = gy - a.gy, near = Math.hypot(dx, dy);
      if (was || near > 3.5) { a.gx = gx; a.gy = gy; } else {
        // The rules move in tenths of a second; ease between them.
        const k = 1 - Math.exp(-dt / 90); a.gx += dx * k; a.gy += dy * k;
      }
      const moving = (r.doing.kind === 'walk' && !halt) || near > 0.12;
      if (moving && Math.abs(dx - dy) > 0.02) a.right = dx - dy > 0;
      if (moving) { a.asleep = false; a.state = 'walk'; a.frame = Math.floor(beat / 62) % frameCount('walk'); return; }
      if (act) a.right = act.spots[a.spot % act.spots.length].right;
      else a.state = ms - a.cheered < CHEER_MS ? 'cheer' : 'idle';
      if (a.asleep) a.state = 'idle';
      a.frame = frameAt(a.state, a.state === 'cheer' ? ms - a.cheered : a.asleep ? beat / 2 : beat);
    });
  }
}

/** Half-size knights, painted when first wanted and a few at a time. Until one is ready its nearest look stands in. */
export class Sprites {
  private readonly working = new Map<string, HTMLCanvasElement>();
  private readonly ready = new Map<string, HTMLCanvasElement>();
  private readonly jobs = new Map<string, Pick<Actor, 'id' | 'mode' | 'state' | 'frame'>>();
  private readonly waiting = new Map<string, Pick<Actor, 'id' | 'mode' | 'state' | 'frame'>>();
  /** `who` says what each resident looks like: any knight at all, named, hired or passing through. */
  constructor(private house: HouseId, private readonly who: (id: string) => Someone | undefined) {}

  /** New colours: everyone keeps the old ones until each frame is repainted. */
  setHouse(house: HouseId): void { this.house = house; this.working.clear(); for (const k of this.ready.keys()) this.waiting.set(k, this.jobs.get(k)!); }

  /** The tool and contact must agree on the frame. Cache the seven exact
   * poses on demand, only for visitors visible in the current view. */
  work(id: string, task: Task, frame: number): HTMLCanvasElement | undefined {
    const who = this.who(id);
    if (!who) return;
    const key = `${figureKey(who)}/${task}/${frame}`;
    let image = this.working.get(key);
    if (image) return image;
    image = toCanvas(reduce(workFrame(figureOf(who), this.house, task, frame), 2));
    this.working.set(key, image);
    return image;
  }

  get(a: Pick<Actor, 'id' | 'mode' | 'state' | 'frame'>): HTMLCanvasElement | undefined {
    const stem = `${a.id}/${a.mode}/${a.state}/`, key = stem + a.frame, c = this.ready.get(key);
    if (c) return c;
    const { id, mode, state, frame } = a;
    this.waiting.set(key, { id, mode, state, frame });
    for (let f = frameCount(a.state) - 1; f >= 0; f--) { const near = this.ready.get(stem + f); if (near) return near; }
    return this.ready.get(`${a.id}/${a.mode}/walk/0`);
  }

  /** Paint what is waiting until the clock says stop. Returns whether anything was. */
  paint(until: number): boolean {
    const some = this.waiting.size > 0;
    for (const [key, job] of this.waiting) {
      if (performance.now() >= until) break;
      this.waiting.delete(key);
      const { id, mode, state, frame } = job, knight = this.who(id);
      if (!knight) continue;
      // The chibi study's own reducer: half size, one original colour per pixel, edges kept dark.
      this.ready.set(key, toCanvas(reduce(knightFrame({ knight, house: this.house, state, frame, mode }), 2)));
      this.jobs.set(key, job);
    }
    return some;
  }
}

/** Where the ground under a half-size sprite is. */
export const feet = (mode: Mode): { x: number; y: number } => ({ x: Math.floor(SIZES[mode].x / 2), y: Math.floor(SIZES[mode].y / 2) });

/** Cut a half-size sprite off at the ground and centre it on the feet, which is how the village stands small things. */
export function standing(full: PixelBuffer, mode: Mode): PixelBuffer {
  const { x, y } = SIZES[mode], out = new PixelBuffer(x, y / 2 + 1);
  out.blit(reduce(full, 2));
  return out;
}
