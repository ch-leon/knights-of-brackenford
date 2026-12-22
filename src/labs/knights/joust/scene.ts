// src/labs/knights/joust/scene.ts — draws the film: riders, barrier, dust and all, to one canvas.
//
// The world is drawn at one pixel per art pixel, then enlarged in a single step, so the camera can
// push in and pull out without ever drawing an art pixel twice.
import { FALL_SIZE, fallFrame, frameCount, horseFrame, KNIGHTS, livery, SIZES, type HouseId, type KnightId, type State } from '../../../art/knights';
import { CREAM, GOLD, WOOD } from '../../../art/knights/palette';
import { other, SIDES, type JoustMatch, type Side } from '../../../match/joust';
import { FrameCache } from '../canvas';
import { Backdrop, css, LANE } from './backdrop';
import { Particles } from './particles';
import { cameraAt, facing, motionTime, riderAt, scriptFor, shakeAt, waiting, waitingCamera, type RiderAt, type Script } from './script';

const WIPE = 230;
/** However tall the window, keep this much width in shot for each pixel of height asked for. */
const SHAPE = 3;

export class JoustScene {
  private readonly frames = new FrameCache(360);
  private readonly yard = new Backdrop();
  private readonly bits = new Particles();
  private readonly world = document.createElement('canvas');
  private readonly houses: Record<Side, HouseId> = { left: 'lastlight-teal', right: 'dragon' };
  private readonly knights: Record<Side, KnightId> = { left: 'torra', right: 'bram' };
  private queue: (() => void)[] = [];
  private script: Script | null = null;
  private t = 0;
  private opening = true;
  private struck = false;
  private hooves = 0;
  private party = 0;
  private wipe: { at: number; then: (() => void) | null } | null = null;
  private w = 1; private h = 1; private foot = 1; private top = 0; private density = 1;

  constructor(readonly canvas: HTMLCanvasElement, private readonly still: boolean) {}

  /** Film time, and the film. */
  get time(): number { return this.t; }
  get film(): Script | null { return this.script; }

  /** The riders are framed between `top` and `foot`, so they are always clear of the caller and the buttons. */
  resize(w: number, h: number, top: number, foot: number, dpr: number): void {
    this.w = w; this.h = h; this.top = top; this.foot = foot; this.density = Math.min(dpr, 2);
    this.canvas.width = Math.max(1, Math.round(w * this.density)); this.canvas.height = Math.max(1, Math.round(h * this.density));
  }

  /** Dress the yard and both riders for a match. */
  dress(m: JoustMatch): void {
    for (const side of SIDES) { this.knights[side] = m.riders[side].id as KnightId; this.houses[side] = m.riders[side].house as HouseId; }
    this.yard.dress(this.houses.left, this.houses.right);
    this.queue = [];
    // Paint the frames the match will need a few at a time while the player is choosing.
    const ahead = (state: State, extra: { snapped?: boolean; jolted?: boolean } = {}, from = 0, to = frameCount(state)): void => {
      for (let frame = from; frame < to; frame++) for (const side of SIDES) this.queue.push(() => this.rider(side, state, frame, extra));
    };
    ahead('idle'); ahead('lanceCharge'); ahead('lanceCharge', { snapped: true }, 2); ahead('lanceCharge', { snapped: true, jolted: true }, 2); ahead('walk', { snapped: true }); ahead('walk'); ahead('cheer'); ahead('idle', { snapped: true });
  }

  /** Back to both riders waiting. */
  ready(m: JoustMatch, seedBits: number): void { this.script = null; this.t = 0; this.opening = m.passes.length === 0; this.begin(seedBits); }

  /** Film the last pass of `m`. */
  play(m: JoustMatch): void {
    this.script = scriptFor(m, this.still); this.t = 0; this.begin(m.seed + m.passes.length * 101);
    const { fallen } = this.script.pass;
    if (fallen) {
      for (let f = 2; f < frameCount('lanceCharge'); f++) this.queue.unshift(() => this.riderless(fallen, 'lanceCharge', f));
      for (let f = 0; f < 10; f++) this.queue.unshift(() => this.faller(fallen, f));
    }
  }
  private begin(seed: number): void { this.bits.reset(seed); this.struck = false; this.hooves = 0; this.party = 0; }

  /** Cut to `then` behind a sweep of cloth. A plain cut under reduced motion. */
  cut(then: () => void): void {
    if (this.still) { then(); return; }
    this.wipe?.then?.();
    this.wipe = { at: 0, then };
  }
  get cutting(): boolean { return this.wipe?.then != null; }

  private rider(side: Side, state: State, frame: number, extra: { snapped?: boolean; jolted?: boolean }): HTMLCanvasElement {
    return this.frames.knight({ knight: this.knights[side], house: this.houses[side], state, frame, mode: 'mounted', ...extra });
  }
  private riderless(side: Side, state: State, frame: number): HTMLCanvasElement {
    const { mount, look } = KNIGHTS[this.knights[side]], house = this.houses[side];
    return this.frames.get(`horse-${this.knights[side]}-${house}-${state}-${frame}`, () => horseFrame(mount.coat, state, frame, house, look.emblem));
  }
  private faller(side: Side, frame: number): HTMLCanvasElement {
    return this.frames.get(`fall-${this.knights[side]}-${this.houses[side]}-${frame}`, () => fallFrame(this.knights[side], this.houses[side], frame));
  }

  /** `ms` is film time (already sped up); `real` is the clock on the wall, for the sweep between passes. */
  tick(ms: number, real: number): void {
    const until = performance.now() + 5;
    while (this.queue.length && performance.now() < until) this.queue.shift()!();
    if (this.wipe) {
      this.wipe.at += real;
      if (this.wipe.then && this.wipe.at >= WIPE) { const { then } = this.wipe; this.wipe.then = null; then(); }
      else if (this.wipe.at >= WIPE * 2) this.wipe = null;
    }
    const s = this.script, before = s ? motionTime(s, this.t) : this.t;
    this.t += ms;
    const moved = (s ? motionTime(s, this.t) : this.t) - before;
    if (this.still) return;
    if (s) {
      if (!this.struck && this.t >= s.contact) { this.struck = true; this.impact(s); }
      this.hooves += moved;
      while (this.hooves >= 34) { this.hooves -= 34; for (const side of SIDES) this.kickUp(s, side); }
      if (s.winner && this.t > s.contact + 1500) {
        this.party += moved;
        while (this.party >= 45) {
          this.party -= 45;
          const c = livery(this.houses[s.winner]);
          this.bits.confetti(cameraAt(s, this.t).x, -150, 380, [css(c.cloth[2]), css(c.cloth[3]), css(c.trim[3]), css(CREAM[3])]);
        }
      }
    }
    this.bits.tick(moved);
  }

  private kickUp(s: Script, side: Side): void {
    const r = riderAt(s, side, this.t), force = Math.min(1.25, r.speed / 0.14);
    if (force > 0.18) this.bits.dust(r.x - 20 * facing(side), LANE[side], facing(side), force);
    if (r.fall?.landed && motionTime(s, this.t) - s.contact < 900) this.bits.dust(r.fall.x, LANE[side] + (side === 'left' ? 6 : -6), facing(side), 1.3);
  }

  private impact(s: Script): void {
    const { strikes } = s.pass;
    for (const side of SIDES) {
      const o = strikes[side].outcome, dir = facing(side), x = s.meet + dir * 22, y = LANE[side] - 48, c = livery(this.houses[side]);
      if (o === 'miss') continue;
      this.bits.sparks(x, y, o === 'glance' ? 7 : 16);
      if (o !== 'glance') this.bits.splinters(x, y, dir, [css(c.cloth[2]), css(CREAM[2]), css(CREAM[3]), css(WOOD[3]), css(WOOD[4])], o === 'shatter' ? 26 : 18, LANE.left);
      if (o === 'crack') { const r = livery(this.houses[other(side)]); this.bits.splinters(x, y, -dir, [css(r.cloth[2]), css(r.trim[2]), css(GOLD[3])], 12, LANE.left); }
    }
  }

  draw(): void {
    const out = this.canvas.getContext('2d'), ctx = this.world.getContext('2d');
    if (!out || !ctx) return;
    const s = this.script, cam = s ? cameraAt(s, this.t) : waitingCamera(this.t, this.opening, this.still), shake = s ? shakeAt(s, this.t) : { x: 0, y: 0 };
    const zoom = Math.min(Math.max(80, this.foot - this.top) / cam.tall, this.w / (cam.tall * SHAPE));
    // Two spare pixels, so the part-pixel left over from the camera can slide at full resolution.
    const w = Math.ceil(this.w / zoom) + 2, h = Math.ceil(this.h / zoom) + 2;
    if (this.world.width < w || this.world.height < h) { this.world.width = Math.max(w, this.world.width); this.world.height = Math.max(h, this.world.height); }
    ctx.imageSmoothingEnabled = false;
    const wantX = this.w / zoom / 2 - cam.x + shake.x, wantY = this.foot / zoom + shake.y, ox = Math.ceil(wantX), foot = Math.ceil(wantY);
    this.paint(ctx, w, h, ox, foot, cam.x);
    out.imageSmoothingEnabled = false;
    out.drawImage(this.world, ox - wantX, foot - wantY, this.w / zoom, this.h / zoom, 0, 0, this.canvas.width, this.canvas.height);
    this.sweep(out);
  }

  private paint(ctx: CanvasRenderingContext2D, w: number, h: number, ox: number, foot: number, camera: number): void {
    const s = this.script, since = s ? this.t - s.contact : -1, roused = s !== null && since > 0 && s.pass.outcome !== 'miss' && (since < 2200 || s.winner !== null);
    const beat = this.still ? (roused ? 1 : 0) : Math.floor(this.t / (roused ? 170 : 620)) % 2;
    this.yard.behind(ctx, w, h, ox, foot, camera, beat ? 1 : 0);
    const left = s ? riderAt(s, 'left', this.t) : waiting('left', this.still ? 0 : this.t), right = s ? riderAt(s, 'right', this.t) : waiting('right', this.still ? 0 : this.t);
    this.mount(ctx, 'right', right, ox, foot);
    if (right.fall) this.body(ctx, 'right', right.fall, ox, foot);
    this.bits.draw(ctx, ox, foot, ['dust'], [-Infinity, LANE.barrier]);
    this.yard.tilt(ctx, ox, foot);
    this.bits.draw(ctx, ox, foot, ['dust'], [LANE.barrier, Infinity]);
    this.mount(ctx, 'left', left, ox, foot);
    if (left.fall) this.body(ctx, 'left', left.fall, ox, foot);
    this.bits.draw(ctx, ox, foot, ['splinter', 'spark', 'confetti']);
    if (s && since >= 0 && since < Math.max(170, s.stop + 60) && s.pass.outcome !== 'miss') this.burst(ctx, ox + s.meet, foot - 56, s.pass.outcome === 'glance' ? 9 : s.pass.outcome === 'unhorse' ? 24 : 17);
  }

  private mount(ctx: CanvasRenderingContext2D, side: Side, r: RiderAt, ox: number, foot: number): void {
    const x = Math.round(ox + r.x), y = foot + LANE[side], size = SIZES.mounted;
    this.shadow(ctx, x, y, 33);
    const art = r.fall ? this.riderless(side, r.state === 'cheer' ? 'idle' : r.state, r.frame) : this.rider(side, r.state, r.frame, { ...(r.snapped && r.state !== 'cheer' ? { snapped: true } : {}), ...(r.jolted ? { jolted: true } : {}) });
    this.stamp(ctx, art, x, y, size.x, size.y, facing(side));
  }

  private body(ctx: CanvasRenderingContext2D, side: Side, f: NonNullable<RiderAt['fall']>, ox: number, foot: number): void {
    // Fall away from the barrier, so the near rider lands in front of it and the far one behind but in view.
    const x = Math.round(ox + f.x), y = foot + LANE[side] + (side === 'left' ? 6 : -9);
    this.shadow(ctx, x, y, f.landed ? 26 : 15);
    this.stamp(ctx, this.faller(side, f.frame), x, y - Math.round(f.height), FALL_SIZE.x, FALL_SIZE.y, facing(side));
  }

  private shadow(ctx: CanvasRenderingContext2D, x: number, y: number, half: number): void {
    ctx.fillStyle = 'rgba(48, 34, 30, 0.32)';
    ctx.fillRect(x - half, y - 1, half * 2, 3); ctx.fillRect(x - half + 3, y - 2, half * 2 - 6, 5);
  }

  private stamp(ctx: CanvasRenderingContext2D, art: HTMLCanvasElement, x: number, y: number, ax: number, ay: number, dir: 1 | -1): void {
    if (dir > 0) { ctx.drawImage(art, x - ax, y - ay); return; }
    ctx.save(); ctx.translate(x, 0); ctx.scale(-1, 1); ctx.drawImage(art, -ax, y - ay); ctx.restore();
  }

  /** The white star where the lances meet. */
  private burst(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
    for (const [r, color] of [[size, css(GOLD[3])], [size * 0.62, '#ffffff']] as const) {
      ctx.fillStyle = color;
      for (let row = -Math.floor(r); row <= r; row++) {
        const k = Math.abs(row) / r, half = Math.max(r * (1 - k) ** 2.6, k < 0.5 ? r * 0.36 * (1 - k * 2) + r * 0.2 : 0);
        if (half >= 0.5) ctx.fillRect(Math.round(x - half), Math.round(y + row), Math.max(1, Math.round(half * 2)), 1);
      }
    }
  }

  private sweep(out: CanvasRenderingContext2D): void {
    if (!this.wipe) return;
    const { width: w, height: h } = this.canvas, p = Math.min(2, this.wipe.at / WIPE), ease = (v: number): number => 1 - (1 - v) ** 3;
    const lead = p <= 1 ? ease(p) : 1, tail = p <= 1 ? 0 : 1 - ease(2 - p), slant = h * 0.35, reach = w + slant * 2 + 40;
    const c = livery(this.houses.left), edge = (v: number): number => v * reach - slant;
    const band = (from: number, to: number, color: string): void => {
      out.fillStyle = color; out.beginPath(); out.moveTo(from + slant, 0); out.lineTo(to + slant, 0); out.lineTo(to, h); out.lineTo(from, h); out.fill();
    };
    const a = edge(tail) - slant, b = edge(lead) + 20;
    band(a - 14, b + 14, css(c.trim[2])); band(a, b, css(c.cloth[1]));
  }
}
