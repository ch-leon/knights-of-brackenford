// src/knights/popinjay/scene.ts — the shooting field on one canvas: the pole, whoever is shooting, and
// everybody else watching. Drawn at one pixel per art pixel, then enlarged in a single step.
import { ARCHER_SIZE, archerFrame, assetUrl, CLIPS, DRAWN, featherColour, figureFrame, figureKey, livery, PARROT_SIZE, parrotArt, SIZES, type Figure, type HouseId, type State } from '../../art/knights';
import { CREAM, GOLD, WOOD } from '../../art/knights/palette';
import type { PixelBuffer } from '../../art/pixel';
import { makeRng } from '../../utils/rng';
import { ARCHERY_TUNING, feathersLeft, STANDS, type Popinjay, type Stand } from '../archery';
import { css } from '../joust/backdrop';
import { FrameCache, loadImage } from '../joust/canvas';
import { AIM, archerX, arrowAt, PARROT, pullAt, STAND_X, swingAt, THINK_X, type Film } from './film';

type Ctx = CanvasRenderingContext2D;
/** World pixels in shot: always this tall, and at least this wide either side of the pole. */
const TALL = 172, LEFT = 226, RIGHT = 192;
/** On a phone held upright there is no room for the audience. */
const RIGHT_NARROW = 46;
const PEG_Y = PARROT.y + 12;
/** The parrot turns loose at the very end and lands here, on its head. */
const FALLEN = { x: 24, y: -27 } as const;

interface Bit { x: number; y: number; vx: number; vy: number; age: number; color: number }
export interface View {
  game: Popinjay;
  /** Arrows already settled on screen. */
  settled: number;
  film: Film | null;
  /** Film time, or time spent waiting. */
  t: number;
  /** Who is at the front. Null once it is over. */
  shooter: string | null;
  wind: number;
  /** The player is choosing: the three stands are pointed out. */
  choosing: boolean;
}

export class PopinjayScene {
  private readonly world = document.createElement('canvas');
  private readonly frames = new FrameCache(160);
  private readonly far = new Map<string, HTMLImageElement>();
  private readonly field = this.paintField();
  private bits: Bit[] = [];
  private burst: Film | null = null;
  private clock = 0;
  private w = 1; private h = 1; private top = 0; private foot = 1; private density = 1;

  constructor(readonly canvas: HTMLCanvasElement, private readonly calm: boolean, private readonly me: string, private readonly figures: Readonly<Record<string, Figure>>, private readonly houses: Readonly<Record<string, HouseId>>) {
    for (const name of ['cloud', 'trees'] as const) void loadImage(assetUrl('scenery', name)).then((img) => { if (img) this.far.set(name, img); });
  }

  resize(w: number, h: number, top: number, foot: number, dpr: number): void {
    this.w = w; this.h = h; this.top = top; this.foot = foot; this.density = Math.min(dpr, 2);
    this.canvas.width = Math.max(1, Math.round(w * this.density)); this.canvas.height = Math.max(1, Math.round(h * this.density));
  }

  tick(ms: number, v: View): void {
    this.clock += ms;
    if (!v.film) this.burst = null;
    else if (!this.calm && v.film.shot.hit && v.t >= v.film.strike && this.burst !== v.film) {
      this.burst = v.film;
      const rng = makeRng(v.game.seed + v.film.at), left = this.feathers(v);
      for (let i = 0; i < v.film.shot.feathers * 5; i++) this.bits.push({ x: PARROT.x + rng.int(-8, 8), y: PARROT.y + rng.int(-10, 10), vx: rng.int(-50, 60), vy: rng.int(-70, 10), age: 0, color: featherColour(left + (i % v.film.shot.feathers)) });
    }
    const s = Math.min(ms, 60) / 1000;
    for (const b of this.bits) { b.age += ms; b.vy += (34 - b.vy) * s * 2.2; b.vx += (v.wind * 14 - b.vx) * s * 1.6; b.x += (b.vx + Math.sin((b.age + b.y * 9) / 160) * 16) * s; b.y += b.vy * s; }
    this.bits = this.bits.filter((b) => b.y < 0 && b.age < 6000);
  }
  clear(): void { this.bits = []; this.burst = null; }

  /** Feathers on the parrot at this moment. */
  private feathers({ game, settled, film, t }: View): number {
    const shown = settled + (film && t >= film.strike ? 1 : 0);
    return feathersLeft({ ...game, shots: game.shots.slice(0, shown) });
  }

  draw(v: View): void {
    const out = this.canvas.getContext('2d'), ctx = this.world.getContext('2d');
    if (!out || !ctx) return;
    const upright = this.h > this.w, right = upright ? RIGHT_NARROW : RIGHT, room = Math.max(80, this.foot - this.top);
    const zoom = Math.min(room / TALL, this.w / (LEFT + right)), w = Math.ceil(this.w / zoom) + 1, h = Math.ceil(this.h / zoom) + 1;
    if (this.world.width < w || this.world.height < h) { this.world.width = Math.max(w, this.world.width); this.world.height = Math.max(h, this.world.height); }
    ctx.imageSmoothingEnabled = false;
    const ox = Math.round((this.w / zoom - LEFT - right) / 2 + LEFT), oy = Math.round(this.foot / zoom) - 14;
    this.behind(ctx, w, h, ox, oy, v);
    ctx.save(); ctx.translate(ox, oy);
    this.stands(ctx, v); this.watchers(ctx, v, w - ox); this.pole(ctx, v); this.shooter(ctx, v);
    for (const b of this.bits) { ctx.fillStyle = css(b.color); ctx.fillRect(Math.round(b.x), Math.round(b.y), 4, 2); ctx.fillRect(Math.round(b.x) + 1, Math.round(b.y) - 1, 2, 1); }
    const arrow = v.film && arrowAt(v.film, v.t);
    if (arrow) this.arrow(ctx, arrow.x, arrow.y, arrow.angle);
    ctx.restore();
    // It gets late if nobody can hit the thing.
    const late = Math.max(0, v.game.shots.length / (ARCHERY_TUNING.archers * ARCHERY_TUNING.turns) - 0.5);
    if (late) { ctx.fillStyle = `rgba(32, 24, 78, ${(late * 0.9).toFixed(2)})`; ctx.fillRect(0, 0, w, h); }
    out.imageSmoothingEnabled = false;
    out.drawImage(this.world, 0, 0, w, h, 0, 0, w * zoom * this.density, h * zoom * this.density);
  }

  private stamp(key: string, paint: () => PixelBuffer): HTMLCanvasElement { return this.frames.get(key, paint); }
  private box(ctx: Ctx, color: number, x: number, y: number, w: number, h: number): void { ctx.fillStyle = css(color); ctx.fillRect(Math.round(x), Math.round(y), w, h); }

  private paintField(): HTMLCanvasElement {
    const c = document.createElement('canvas'), rng = makeRng(23); c.width = 1200; c.height = 200;
    const ctx = c.getContext('2d')!;
    for (let x = 0; x < c.width; x += 48) this.box(ctx, (x / 48) % 2 ? 0x63b041 : 0x6bbd45, x, 0, 48, c.height);
    for (let i = 0; i < 1100; i++) this.box(ctx, rng.pick([0x57a038, 0x7dcb55, 0x57a038]), rng.int(0, c.width), rng.int(0, c.height), rng.int(1, 3), 1);
    for (let i = 0; i < 120; i++) this.box(ctx, rng.pick([0xffffff, 0xf4c653, 0xe58fb0]), rng.int(0, c.width), rng.int(34, c.height), 2, 2);
    return c;
  }

  private behind(ctx: Ctx, w: number, h: number, ox: number, oy: number, v: View): void {
    const horizon = oy - 20;
    ctx.fillStyle = '#7cc4ea'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#a3d8f0'; ctx.fillRect(0, horizon - 96, w, 96);
    ctx.fillStyle = '#c9eaf5'; ctx.fillRect(0, horizon - 52, w, 52);
    const row = (name: string, y: number, every: number, slid: number): void => {
      const img = this.far.get(name);
      if (img) for (let x = -(((Math.round(slid) % every) + every) % every); x < w; x += every) ctx.drawImage(img, x, y, img.width / 2, img.height / 2);
    };
    const drift = this.calm ? 0 : this.clock * 0.002 * (1 + v.wind);
    row('cloud', horizon - 142, 150, -drift); row('cloud', horizon - 104, 210, 80 - drift * 0.7);
    // Held upright there is a lot more sky.
    for (let y = horizon - 190, i = 0; y > 0; y -= 46, i++) row('cloud', y, 170 + i * 26, 60 + i * 70 - drift * (i % 2 ? 0.8 : 1.1));
    const trees = this.far.get('trees');
    if (trees) row('trees', horizon - trees.height / 2 + 4, trees.width / 2, 0);
    ctx.drawImage(this.field, ox - 600, horizon);
    this.box(ctx, 0x4f9434, 0, horizon, w, 2);
    this.bunting(ctx, ox, horizon, v.wind);
  }

  /** Flags between two posts. They hang when it is still and stand straight out when it isn't. */
  private bunting(ctx: Ctx, ox: number, horizon: number, wind: number): void {
    const from = ox - 224, to = ox - 30, y = horizon - 34;
    for (const x of [from, to]) { this.box(ctx, WOOD[1], x, y, 3, 38); this.box(ctx, WOOD[3], x, y, 1, 38); }
    for (let i = 1, x = from + 8; x < to - 4; x += 13, i++) {
      const sag = Math.round(9 * Math.sin((Math.PI * (x - from)) / (to - from))), flap = this.calm ? 0 : Math.sin(this.clock / (170 - wind * 34) + i) * wind;
      this.box(ctx, WOOD[4], x - 5, y + sag, 13, 1);
      const cloth = [GOLD[2], 0xd33c3c, CREAM[3], 0x3a86d8][i % 4]!, lean = wind * 2.6;
      for (let k = 0; k < 8; k++) this.box(ctx, cloth, x + (k / 8) * lean * 2 + (k > 3 ? flap * 0.6 : 0), y + sag + 1 + k * (1 - wind * 0.17), 7 - Math.floor(k * 0.8), 1);
    }
  }

  private stands(ctx: Ctx, v: View): void {
    STANDS.forEach((stand: Stand, i) => {
      const x = STAND_X[stand], lit = v.choosing;
      this.box(ctx, 0xdcbf86, x - 15, 0, 32, 5); this.box(ctx, 0xb8975e, x - 15, 4, 32, 1);
      // As many pegs as it takes feathers.
      for (let n = 0; n <= i; n++) { this.box(ctx, WOOD[0], x - 3 * i + n * 6 - 1, 5, 4, 7); this.box(ctx, lit ? GOLD[3] : CREAM[2], x - 3 * i + n * 6, 5, 2, 6); }
    });
  }

  private pole(ctx: Ctx, v: View): void {
    const { film, t } = v, left = this.feathers(v), size = PARROT_SIZE, art = this.stamp(`parrot-${left}`, () => parrotArt(left));
    ctx.fillStyle = 'rgba(40, 66, 34, 0.3)'; ctx.fillRect(-9, 0, 22, 3);
    this.box(ctx, WOOD[0], -3, PEG_Y, 7, -PEG_Y + 1); this.box(ctx, WOOD[2], -2, PEG_Y, 5, -PEG_Y); this.box(ctx, WOOD[4], -2, PEG_Y, 1, -PEG_Y);
    for (let y = PEG_Y + 14, i = 0; y < -8; y += 18, i++) this.box(ctx, i % 2 ? CREAM[3] : 0xd33c3c, -2, y, 5, 6);
    ctx.save();
    if (left > 0) { ctx.translate(0, PEG_Y); ctx.rotate(((film && !this.calm ? swingAt(film, t) : 0) * Math.PI) / 180); } else {
      const fall = film && !this.calm ? Math.min(1, Math.max(0, t - film.strike) / 620) : 1;
      ctx.translate(FALLEN.x * fall, PEG_Y + (FALLEN.y - PEG_Y) * fall * fall); ctx.rotate(Math.PI * 0.9 * fall);
    }
    ctx.drawImage(art, -size.x, -size.y); ctx.restore();
  }

  private person(ctx: Ctx, id: string, state: State, x: number, flip: boolean, shift = 0): void {
    const figure = this.figures[id]!, house = this.houses[id]!, { hold } = CLIPS[state], round = hold.reduce((a, b) => a + b, 0);
    let at = this.calm ? 0 : (this.clock + shift) % round, frame = this.calm ? (state === 'cheer' ? 3 : 0) : 0;
    while (!this.calm && at >= hold[frame]!) at -= hold[frame++]!;
    const { x: ax, y: ay } = SIZES.foot, art = this.stamp(`${figureKey(figure)}-${house}-${state}-${frame}`, () => figureFrame(figure, { house, state, frame, mode: 'foot' }));
    this.shadow(ctx, x);
    ctx.save(); ctx.translate(Math.round(x), 0); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(art, -ax, -ay); ctx.restore();
  }
  private shadow(ctx: Ctx, x: number): void { ctx.fillStyle = 'rgba(40, 66, 34, 0.3)'; ctx.fillRect(Math.round(x) - 13, -1, 27, 4); ctx.fillRect(Math.round(x) - 10, 3, 21, 1); }

  private watchers(ctx: Ctx, v: View, edge: number): void {
    const over = !v.film && v.game.verdict, ids = v.game.archers.map((a) => a.id).filter((id) => id !== v.shooter && id !== (over ? over.winner : null));
    ids.forEach((id, i) => {
      const x = 50 + i * 29;
      if (x - 20 > edge) return;
      this.person(ctx, id, 'idle', x, true, i * 310);
      if (id === this.me) this.marker(ctx, x);
    });
  }

  private shooter(ctx: Ctx, v: View): void {
    const { film, t, shooter, game } = v;
    if (!film && game.verdict) { const { winner } = game.verdict; this.person(ctx, winner, 'cheer', -44, false); if (winner === this.me) this.marker(ctx, -44, 22); return; }
    if (!shooter) return;
    const x = film ? archerX(film, t) : THINK_X, figure = this.figures[shooter]!, house = this.houses[shooter]!;
    if (film && t < film.arrive) this.person(ctx, shooter, 'walk', x, film.shot.stand === 'far');
    else {
      const stand = film?.shot.stand ?? 'middle', draw = film ? Math.round(pullAt(film, t) * DRAWN) : 0, nocked = !film || t < film.loose, aim = film ? AIM[stand] : 12;
      this.shadow(ctx, x);
      ctx.drawImage(this.stamp(`bow-${figureKey(figure)}-${house}-${draw}-${aim}-${nocked}`, () => archerFrame(figure, { house, draw, aim, nocked })), Math.round(x) - ARCHER_SIZE.x, -ARCHER_SIZE.y);
    }
    if (shooter === this.me) this.marker(ctx, x);
  }

  /** A gold arrowhead over your knight. */
  private marker(ctx: Ctx, x: number, lift = 0): void {
    const y = -78 - lift + (this.calm ? 0 : Math.round(Math.sin(this.clock / 260) * 1.5));
    for (let k = 0; k < 5; k++) { this.box(ctx, 0x2a1c10, x - 6 + k, y + k - 1, 13 - k * 2, 3); }
    for (let k = 0; k < 4; k++) this.box(ctx, livery('lastlight-teal').trim[3], x - 4 + k, y + k, 9 - k * 2, 1);
  }

  private arrow(ctx: Ctx, x: number, y: number, angle: number): void {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillStyle = css(WOOD[0]); ctx.fillRect(-17, -1.5, 18, 3); ctx.fillStyle = css(CREAM[4]); ctx.fillRect(-16, -0.5, 16, 1);
    ctx.fillStyle = '#d33c3c'; ctx.fillRect(-18, -2, 4, 4); ctx.fillStyle = '#e8eef6'; ctx.fillRect(0, -1.5, 3, 3);
    ctx.restore();
  }
}
