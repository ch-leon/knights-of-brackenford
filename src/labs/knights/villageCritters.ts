// src/labs/knights/villageCritters.ts — hens, a dog and passing birds. Dressing only: the rules
// don't know they exist, and they say nothing about who else lives here.
import { horseFrame, keepsakeArt, TOWN, type Coat } from '../../art/knights';
import { fromGrid, noise2, type PixelBuffer } from '../../art/pixel';
import { toCanvas } from './canvas';
import { frameAt, standing } from './villageCast';
import type { Follower, Mark } from './villageHabits';

const HEN = { w: 0xffffff, s: 0xd9d2c4, r: 0xd8433f, y: 0xf0a92e, k: 0x2a1d2b, b: 0xc98a4b, B: 0x9a5f2e, c: 0xffe262 };
const hen = (rows: string[], brown: boolean): HTMLCanvasElement => toCanvas(fromGrid(rows.map((r) => (brown ? r.replace(/w/g, 'b').replace(/s/g, 'B') : r)), HEN));
const HEN_UP = ['.....kr..', '....kwwk.', 'kk..kwkyy', 'kwkkkwwk.', 'kwwwwwwk.', '.kswwwk..', '..kkkk...', '...y.y...'];
const HEN_DOWN = ['.........', 'kk.......', 'kwkkkk...', 'kwwwwwk..', '.kswwwwk.', '..kkkkwwr', '...y.ykyy', '...y.y...'];
const DOG = { b: 0xb5743a, d: 0x7d4a25, w: 0xf5e6cf, k: 0x2a1d2b };
const DOG_SIT = ['.......kkk..', '......kbbbk.', '......dbkbwk', '......dbbwwk', '..k...kbbk..', '..kk.kbbwk..', '...kkbbbwk..', '....kbbbwk..', '....kkkkkk..'];
const DOG_RUN = [
  ['k.......kkk.', 'kk.....kbbbk', '.kkkkkkdbkbw', '.kbbbbbdbbww', '.kbbbbbbbk..', '.kbwwwwbk...', '.kk....kk...', 'kk......kk..'],
  ['........kkk.', 'kk.....kbbbk', 'k.kkkkkdbkbw', '.kbbbbbdbbww', '.kbbbbbbbk..', '.kbwwwwbk...', '..kk..kk....', '...k..k.....'],
];
const BIRD = [['k...k', '.k.k.', '..k..'], ['.....', 'kk.kk', '..k..']];
const CHICK = [['..kkk.', '.kyyyk', 'kyykyo', 'kYyyyk', '.kkkk.', '..o.o.'], ['..kkk.', '.kyyyk', 'kyykyo', 'kYyyyk', '.kkkk.', '.o..o.']].map((f) => f.map((l) => l.replace(/y/g, 'c').replace(/Y/g, 'y').replace(/o/g, 'r')));
const MARKS: Readonly<Record<Mark['kind'], readonly string[]>> = {
  bang: ['.wwwwwww.', 'wwwwxwwww', 'wwwxxxwww', 'wwwxxxwww', 'wwwwxwwww', 'wwwwwwwww', 'wwwwxwwww', '.wwwwwww.', '...www...', '....w....'],
  query: ['.wwwwwww.', 'wwwxxxwww', 'wwxwwwxww', 'wwwwwxxww', 'wwwwxxwww', 'wwwwwwwww', 'wwwwxwwww', '.wwwwwww.', '...www...', '....w....'],
  note: ['..xxxxx', '..xxxxx', '..x...x', '..x...x', '..x...x', 'xxx.xxx', 'xxx.xxx'], z: ['xxxxxx', 'xxxxxx', '...xx.', '..xx..', '.xx...', 'xxxxxx', 'xxxxxx'],
};
const NOTE_INKS = [0xffe07a, 0x9df28a, 0xffb0c8] as const;

/** Bare patches they scratch about in, if nothing has been built there. */
const YARDS: readonly (readonly [number, number])[] = [[3.5, 6.4], [3.9, 6.8], [2.6, 10.6], [3.3, 10.8], [6.7, 10.6], [14.6, 10.5], [15.4, 10.3], [11.4, 6.9]].map(([x, y]) => [x! + TOWN.gx, y! + TOWN.gy] as const);

export interface Critter { gx: number; gy: number; right: boolean; image: HTMLCanvasElement; /** Half the width of its shadow, if not the picture's. */ shadow?: number; /** Some people mind. */ goose?: boolean }

/** Somewhere to be for a while, then a dash to somewhere else, all from the clock. */
export function roam(ms: number, seed: number, reach: number, beatMs: number): { dx: number; dy: number; right: boolean; dashing: boolean } {
  const beat = ms / beatMs, n = Math.floor(beat), part = Math.min(1, (beat - n) * 4), at = (k: number, axis: number): number => (noise2(k, seed + axis, 311) - 0.5) * 2 * reach;
  const [ax, ay, bx, by] = [at(n, 0), at(n, 1), at(n + 1, 0), at(n + 1, 1)];
  return { dx: ax + (bx - ax) * part, dy: ay + (by - ay) * part, right: bx - ax > by - ay, dashing: part < 1 };
}

export class Critters {
  readonly hens = [false, true].map((b) => ({ up: hen(HEN_UP, b), down: hen(HEN_DOWN, b) }));
  private readonly dog = { sit: toCanvas(fromGrid(DOG_SIT, DOG)), run: DOG_RUN.map((r) => toCanvas(fromGrid(r, DOG))) };
  private readonly bird = BIRD.map((r) => toCanvas(fromGrid(r, { k: 0x2a1d2b })));
  private at = { gx: NaN, gy: NaN, right: true };

  private readonly small = new Map<string, HTMLCanvasElement>();
  private once(key: string, paint: () => PixelBuffer): HTMLCanvasElement { let c = this.small.get(key); if (!c) this.small.set(key, c = toCanvas(paint())); return c; }

  /** Whoever is trailing after somebody. A loose horse wears nobody's colours. */
  follower(f: Follower, coat: Coat, ms: number): Critter {
    const { gx, gy, right, moving, n } = f, at = { gx, gy, right };
    if (f.kind === 'chick') return { ...at, image: this.once(`chick/${moving && Math.floor(ms / 90 + n) % 2}`, () => fromGrid(CHICK[moving && Math.floor(ms / 90 + n) % 2 ? 1 : 0]!, HEN)), shadow: 2 };
    const state = moving ? 'walk' : 'idle', frame = moving ? Math.floor(ms / 70) % 8 : frameAt('idle', ms);
    return { ...at, image: this.once(`${coat}/${state}/${frame}`, () => standing(horseFrame(coat, state, frame), 'mounted')), shadow: 16 };
  }

  /** The goose at the crossroads. It keeps to the road, and knows who is looking. */
  goose(at: { gx: number; gy: number }, ms: number, cross: boolean): Critter {
    const r = roam(ms, 7, 0.35, 3100), honk = r.dashing || (cross && Math.floor(ms / 240) % 3 !== 0);
    return { gx: at.gx + r.dx, gy: at.gy + r.dy, right: r.right, goose: true, image: this.once(`goose/${honk}`, () => keepsakeArt({ id: 'goose', honk })) };
  }

  mark(kind: Mark['kind'], n: number): HTMLCanvasElement {
    const ink = kind === 'note' ? NOTE_INKS[n % NOTE_INKS.length]! : kind === 'bang' ? 0xd8433f : kind === 'query' ? 0x2a1d2b : 0xffffff;
    return this.once(`${kind}/${ink}`, () => { const g = fromGrid(['', ...MARKS[kind], ''].map((l) => `.${l.padEnd(MARKS[kind][0]!.length, '.')}.`), { x: ink, w: 0xffffff }); g.outline(0x2a1d2b); return g; });
  }

  /** Hens: a dash to somewhere near home, then a good long peck. Wholly from the clock. */
  flock(ms: number, free: (x: number, y: number) => boolean): Critter[] {
    const out: Critter[] = [];
    YARDS.forEach(([hx, hy], i) => {
      const beat = ms / (1900 + i * 170) + i * 0.37, n = Math.floor(beat), part = Math.min(1, (beat - n) * 3.2);
      const spot = (k: number): [number, number] => [hx + (noise2(k, i, 301) - 0.5) * 1.1, hy + (noise2(k, i, 302) - 0.5) * 1.1];
      const [ax, ay] = spot(n), [bx, by] = spot(n + 1), gx = ax + (bx - ax) * part, gy = ay + (by - ay) * part;
      if (![[ax, ay], [bx, by]].every(([x, y]) => free(Math.floor(x), Math.floor(y)))) return;
      const pecking = part >= 1 && Math.floor(ms / 210 + i) % 3 !== 0, look = this.hens[i % 3 === 1 ? 1 : 0];
      out.push({ gx, gy, right: bx - ax - (by - ay) > 0, image: pecking ? look.down : look.up });
    });
    return out;
  }

  /** The dog keeps up with whoever it is given, and sits when they stop. */
  heel(who: { gx: number; gy: number; indoors: boolean }, ms: number, dt: number): Critter {
    const a = this.at;
    if (Number.isNaN(a.gx)) { a.gx = who.gx - 0.6; a.gy = who.gy; }
    const dx = who.gx - a.gx, dy = who.gy - a.gy, d = Math.hypot(dx, dy), running = d > 0.62;
    if (d > 5) { a.gx = who.gx; a.gy = who.gy; } else if (running) { const k = Math.min(1, (dt / 1000) * 2.4 * (d - 0.5) / d * 1.6); a.gx += dx * k; a.gy += dy * k; a.right = dx - dy > 0; }
    return { ...a, image: running ? this.dog.run[Math.floor(ms / 110) % 2] : this.dog.sit };
  }

  /** Three birds crossing now and then, in view pixels. */
  birds(ms: number, w: number, h: number): { x: number; y: number; image: HTMLCanvasElement }[] {
    const span = 17000, n = Math.floor(ms / span), t = (ms % span) / 9000;
    if (t > 1) return [];
    const y = h * (0.15 + noise2(n, 1, 303) * 0.5), left = n % 2 === 0;
    return [[0, 0], [-13, -7], [-15, 8]].map(([dx, dy], i) => ({ x: Math.round((left ? t : 1 - t) * (w + 80) - 40 + (left ? dx : -dx)), y: Math.round(y + dy - t * h * 0.15), image: this.bird[Math.floor(ms / 150 + i * 0.7) % 2] }));
  }
}
