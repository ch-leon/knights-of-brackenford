// src/knights/melee/screen/scene.ts — puts a melee on one canvas: the field, two banners, eight knights
// and the words over their heads. The whole field is always in shot, so nothing happens off screen.
import { FALL_SIZE, fallFrame, figureFrame, livery, SIZES, type Figure, type HouseId, type State } from '../../../art/knights';
import { CREAM, GOLD, WOOD } from '../../../art/knights/palette';
import { TEAM, type Melee, type Side } from '..';
import { makeRng } from '../../../utils/rng';
import { fieldOf } from '../../joust/fields';
import { Backdrop, css } from '../../joust/backdrop';
import { FrameCache } from '../../joust/canvas';
import { Particles } from '../../joust/particles';
import { arrowsAt, facing, FIELD, filmFor, manAt, POLE, pullAt, shoutoutsAt, waitingAt, type Film, type ManAt } from './film';

const SIDES: readonly Side[] = ['left', 'right'];
/** Room over the heads of whoever stands furthest back, and under the feet of the nearest. */
const ABOVE = 71, BELOW = 11;
const MARK: Readonly<Record<Side, string>> = { left: '#fffaf0', right: '#e8483a' };
/** The stands sit behind the furthest knight. */
const STANDS = FIELD.back + 22;

function turf(): HTMLCanvasElement {
  const w = 1300, h = 400, c = document.createElement('canvas'), rng = makeRng(41);
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!, box = (color: string, x: number, y: number, bw: number, bh: number): void => { ctx.fillStyle = color; ctx.fillRect(x, y, bw, bh); };
  for (let x = 0; x < w; x += 50) box((x / 50) % 2 ? '#63b041' : '#6bbd45', x, 0, 50, h);
  // Trodden to mud where it is usually fought.
  for (let i = 0; i < 900; i++) {
    const a = rng.next() * Math.PI * 2, r = Math.sqrt(rng.next()), x = w / 2 + Math.cos(a) * r * 120, y = 74 + Math.sin(a) * r * 44;
    box(rng.pick(['#c9a96c', '#b8975e', '#dcbf86']), Math.round(x), Math.round(y), rng.int(3, 12), rng.int(1, 3));
  }
  for (let i = 0; i < 800; i++) box(rng.pick(['#57a038', '#7dcb55']), rng.int(0, w), rng.int(0, h), rng.int(1, 3), 1);
  for (let i = 0; i < 60; i++) box(rng.pick(['#ffffff', '#f4c653', '#e58fb0']), rng.int(0, w), rng.int(120, h), 2, 2);
  return c;
}

export class MeleeScene {
  private readonly frames = new FrameCache(420);
  private readonly yard = new Backdrop();
  private readonly turf = turf();
  private readonly bits = new Particles();
  private readonly world = document.createElement('canvas');
  private queue: (() => void)[] = [];
  private figures: Readonly<Record<string, Figure>> = {};
  private houses: Readonly<Record<Side, HouseId>> = { left: 'lastlight-teal', right: 'dragon' };
  private melee: Melee | null = null;
  private film: Film | null = null;
  /** Rivals keep where they will stand to themselves until the horn. */
  private hiding = true;
  private t = 0;
  private struck = 0;
  private steps = 0;
  private party = 0;
  private w = 1; private h = 1; private top = 0; private foot = 1;

  constructor(readonly canvas: HTMLCanvasElement, private readonly still: boolean) {}

  /** Who is fighting: a look for everybody by id, and both houses' colours. */
  dress(m: Melee, figures: Readonly<Record<string, Figure>>): void {
    const of = (side: Side): HouseId => m.men.find((k) => k.side === side)!.who.house as HouseId;
    this.figures = figures; this.houses = { left: of('left'), right: of('right') };
    this.frames.clear(); this.yard.dress(this.houses.left, this.houses.right, fieldOf('melee').side);
  }

  /** Nothing has played since everybody was last put in their places. */
  get waiting(): boolean { return this.film === null; }
  get done(): boolean { return this.film !== null && this.t >= this.film.length; }

  /** Whether the beat on screen has got as far as its headline. */
  get told(): boolean { return this.film === null || this.t >= this.film.toldAt; }

  resize(w: number, h: number, top: number, foot: number, dpr: number): void {
    const density = Math.min(dpr, 2);
    this.w = w; this.h = h; this.top = top; this.foot = foot;
    this.canvas.width = Math.max(1, Math.round(w * density)); this.canvas.height = Math.max(1, Math.round(h * density));
  }

  /** Everyone waiting. While `hiding`, the rivals stand about by their own banner. */
  ready(m: Melee, hiding: boolean): void {
    this.melee = m; this.film = null; this.hiding = hiding; this.t = 0; this.bits.reset(m.seed);
    this.queue = [];
    // Paint what the fight will need a few frames at a time while the player is choosing.
    for (const state of ['idle', 'walk', 'slash', 'cheer'] as const) for (let f = 0; f < 8; f++) for (const k of m.men) this.queue.push(() => this.art(k.who.id, k.side, state, f));
    for (let f = 1; f < 10; f++) for (const k of m.men) this.queue.push(() => this.fallen(k.who.id, k.side, f));
  }
  play(before: Melee, after: Melee): void { this.melee = after; this.film = filmFor(before, after); this.hiding = false; this.t = 0; this.struck = 0; }

  tick(ms: number): void {
    const until = performance.now() + 5;
    while (this.queue.length && performance.now() < until) this.queue.shift()!();
    this.t += ms;
    const f = this.film;
    if (this.still || !f) { this.bits.tick(ms); return; }
    for (; this.struck < f.hits.length && this.t >= f.hits[this.struck]!.at; this.struck++) {
      const x = f.hits[this.struck]!;
      if (!x.blow.landed || x.late) continue;
      const on = this.who(x.blow.on);
      this.bits.sparks(on.x, on.y - 34, x.blow.floored ? 14 : 6);
      if (x.blow.floored) for (let i = 0; i < 7; i++) this.bits.dust(on.x - facing(on.man.side) * 14, on.y + 3, i % 2 ? 1 : -1, 1.1);
    }
    this.steps += ms;
    if (this.steps > 70) {
      this.steps = 0;
      f.after.men.forEach((_, i) => { const k = manAt(f, i, this.t); if (k.running) this.bits.dust(k.x - k.dir * 8, k.y + 1, k.dir, 0.6); });
    }
    if (f.after.verdict && this.t > f.length - 900 && this.t < f.length + 6000) {
      this.party += ms;
      const c = livery(this.houses[f.after.verdict.winner]);
      while (this.party > 40) { this.party -= 40; this.bits.confetti(0, -120, FIELD.half * 2, [css(c.cloth[2]), css(c.cloth[3]), css(c.trim[3]), css(CREAM[3])], 40); }
    }
    this.bits.tick(ms);
  }

  private who(id: string): ManAt { const f = this.film!; return manAt(f, f.after.men.findIndex((k) => k.who.id === id), this.t); }
  private art(id: string, side: Side, state: State, frame: number): HTMLCanvasElement {
    return this.frames.get(`${id}-${state}-${frame}`, () => figureFrame(this.figures[id]!, { house: this.houses[side], state, frame, mode: 'foot' }));
  }
  private fallen(id: string, side: Side, frame: number): HTMLCanvasElement {
    return this.frames.get(`${id}-fall-${frame}`, () => fallFrame(this.figures[id]!, this.houses[side], frame));
  }

  private people(): ManAt[] {
    const m = this.melee, f = this.film;
    if (!m) return [];
    const ms = this.still && !f ? 0 : this.t;
    return m.men.map((k, i) => (f ? manAt(f, i, this.t) : waitingAt(m, i, ms, this.hiding && k.side === 'right' ? { x: 118 + (i - TEAM) * 34, y: (i % 2 ? 40 : -8) + (i - TEAM) * 6 } : undefined)));
  }

  draw(): void {
    const out = this.canvas.getContext('2d'), ctx = this.world.getContext('2d'), m = this.melee, f = this.film;
    if (!out || !ctx || !m) return;
    const tall = ABOVE + FIELD.front - FIELD.back + BELOW, zoom = Math.min(this.w / (FIELD.half * 2), Math.max(60, this.foot - this.top) / tall);
    const w = Math.ceil(this.w / zoom) + 2, h = Math.ceil(this.h / zoom) + 2;
    if (this.world.width < w || this.world.height < h) { this.world.width = Math.max(w, this.world.width); this.world.height = Math.max(h, this.world.height); }
    ctx.imageSmoothingEnabled = false;
    const wantX = this.w / zoom / 2, wantY = this.foot / zoom - FIELD.front - BELOW, ox = Math.ceil(wantX), oy = Math.ceil(wantY);
    const busy = f !== null && !this.still && this.t > f.swingFrom;
    this.yard.behind(ctx, w, h, ox, oy + STANDS, 0, !this.still && Math.floor(this.t / (busy ? 190 : 620)) % 2 ? 1 : 0);
    ctx.drawImage(this.turf, ox - this.turf.width / 2, oy + FIELD.back - 12);

    const people = this.people(), draws: { y: number; draw: () => void }[] = people.map((k) => ({ y: k.y - (k.down ? 6 : 0), draw: () => this.person(ctx, k, ox, oy) }));
    for (const side of SIDES) draws.push({ y: POLE.y, draw: () => this.banner(ctx, side, ox, oy) });
    for (const d of draws.sort((a, b) => a.y - b.y)) d.draw();
    this.bits.draw(ctx, ox, oy, ['dust', 'spark', 'confetti']);
    if (f) for (const { blow, p } of arrowsAt(f, this.t)) this.arrow(ctx, blow.by, blow.on, blow.landed, p, ox, oy);
    for (const k of people) if (!k.down) this.bar(ctx, k, ox, oy);

    out.imageSmoothingEnabled = false;
    out.drawImage(this.world, ox - wantX, oy - wantY, this.w / zoom, this.h / zoom, 0, 0, this.canvas.width, this.canvas.height);
    // Words go on at full resolution, so they stay sharp.
    const s = this.canvas.width / this.w, at = (x: number, y: number): [number, number] => [(x + wantX) * zoom * s, (y + wantY) * zoom * s];
    const word = (text: string, x: number, y: number, size: number, color: string): void => {
      out.font = `400 ${Math.round(size * s)}px "Jersey 10", "Inter", sans-serif`; out.textAlign = 'center'; out.lineJoin = 'round';
      out.lineWidth = 4 * s; out.strokeStyle = '#141a2c'; out.strokeText(text, x, y); out.fillStyle = color; out.fillText(text, x, y);
    };
    if (!f) for (const k of people) { const [x, y] = at(k.x, k.y + 11); word(k.man.who.name, x, y, 16, '#fffaf0'); }
    if (f) for (const o of shoutoutsAt(f, this.t)) { const [x, y] = at(o.x, o.y - 66 - (this.still ? 0 : o.age * 14)); out.globalAlpha = Math.min(1, (1 - o.age) * 3); word(o.text, x, y, o.loud ? 23 : 17, o.loud ? '#ffe28a' : '#e6ebf7'); }
    out.globalAlpha = 1;
  }

  private person(ctx: CanvasRenderingContext2D, k: ManAt, ox: number, oy: number): void {
    const x = Math.round(ox + k.x), y = Math.round(oy + k.y), { id } = k.man.who, side = k.man.side, half = k.down ? 24 : 15;
    // Cream underfoot for yours and red for theirs: two houses can both be green.
    ctx.fillStyle = 'rgba(48, 34, 30, 0.32)'; ctx.fillRect(x - half, y - 1, half * 2, 4); ctx.fillRect(x - half + 3, y - 2, half * 2 - 6, 6);
    if (!k.down) { ctx.fillStyle = MARK[side]; ctx.fillRect(x - half + 3, y + 4, half * 2 - 6, 2); ctx.fillRect(x - half, y + 1, 3, 3); ctx.fillRect(x + half - 3, y + 1, 3, 3); }
    const art = k.down ? this.fallen(id, side, k.down.frame) : this.art(id, side, k.state, k.frame), at = k.down ? FALL_SIZE : SIZES.foot, foot = k.down ? y - Math.round(k.down.height) : y;
    if (k.dir > 0) { ctx.drawImage(art, x - at.x, foot - at.y); return; }
    ctx.save(); ctx.translate(x, 0); ctx.scale(-1, 1); ctx.drawImage(art, -at.x, foot - at.y); ctx.restore();
  }

  /** How much fight is left, over their head. */
  private bar(ctx: CanvasRenderingContext2D, k: ManAt, ox: number, oy: number): void {
    const x = Math.round(ox + k.x) - 13, y = Math.round(oy + k.y) - 67, full = 24, left = Math.max(1, Math.round(full * k.wind));
    ctx.fillStyle = '#141a2c'; ctx.fillRect(x, y, full + 2, 5);
    ctx.fillStyle = k.wind > 0.5 ? '#8fdc6a' : k.wind > 0.25 ? '#f4c653' : '#ff7d5c'; ctx.fillRect(x + 1, y + 1, left, 3);
  }

  private banner(ctx: CanvasRenderingContext2D, side: Side, ox: number, oy: number): void {
    const f = this.film, puller: Side = side === 'left' ? 'right' : 'left', pull = f ? pullAt(f, puller, this.t) : (this.melee?.pull[puller] ?? 0);
    const c = livery(this.houses[side]), dir = facing(side), taken = pull >= 0.999, tug = !this.still && f && pull > 0.02 && !taken && f.after.pull[puller] > f.before.pull[puller] ? Math.round(Math.sin(this.t / 55)) : 0;
    const x = Math.round(ox - dir * POLE.x) + tug, y = Math.round(oy + POLE.y - pull * 16 - (taken ? 26 : 0)), box = (color: number, bx: number, by: number, w: number, h: number): void => { ctx.fillStyle = css(color); ctx.fillRect(x + bx, y + by, w, h); };
    ctx.fillStyle = 'rgba(48, 34, 30, 0.35)'; ctx.fillRect(Math.round(ox - dir * POLE.x) - 9, Math.round(oy + POLE.y) - 1, 18, 4);
    box(WOOD[0], -2, -88, 5, 90); box(WOOD[3], -1, -88, 2, 90); box(GOLD[3], -3, -93, 7, 6); box(GOLD[4], -1, -92, 2, 2);
    const wave = this.still ? 0 : Math.floor(this.t / 260) % 2, from = dir > 0 ? 3 : -31;
    box(c.cloth[1], from, -84 + wave, 28, 34); box(c.cloth[2], from + 1, -83 + wave, 26, 31); box(c.trim[3], from + 12, -80 + wave, 4, 25); box(c.trim[3], from + 4, -72 + wave, 20, 4); box(c.trim[2], from, -50 + wave, 28, 2);
  }

  private arrow(ctx: CanvasRenderingContext2D, by: string, on: string, landed: boolean, p: number, ox: number, oy: number): void {
    const a = this.who(by), b = this.who(on), miss = landed ? 0 : 22 * a.dir, at = (q: number): [number, number] => [a.x + (b.x + miss - a.x) * q, a.y + (b.y - a.y) * q - 34 - 90 * q * (1 - q)];
    const [x, y] = at(p), [px, py] = at(p - 0.03), n = 9, len = Math.hypot(x - px, y - py) || 1;
    ctx.fillStyle = css(WOOD[1]);
    for (let i = 0; i < n; i++) { if (i === 0) ctx.fillStyle = '#fffaf0'; else if (i === 2) ctx.fillStyle = css(WOOD[1]); ctx.fillRect(Math.round(ox + x - ((x - px) / len) * i), Math.round(oy + y - ((y - py) / len) * i), 2, 2); }
  }
}
