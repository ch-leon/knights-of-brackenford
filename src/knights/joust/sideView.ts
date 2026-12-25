// src/knights/joust/sideView.ts — the joust side-on, from the stands across the lists.
import { bareheaded, FALL_SIZE, fallFrame, figureFrame, HELMET_SIZE, helmetFrame, helmetTurn, horseFrame, livery, SIZES, type State } from '../../art/knights';
import { CREAM, GOLD, WOOD } from '../../art/knights/palette';
import { other, SIDES, type Side } from '../../match/joust';
import { FrameCache } from './canvas';
import { Backdrop, css, LANE } from './backdrop';
import { fieldOf } from './fields';
import type { Particles } from './particles';
import { cameraAt, facing, waitingCamera, type RiderAt, type Script } from './script';
import { chargeShot, drawBurst, plantedHind, riderKey, wornBy, type Cast, type JoustView, type Moment, type Plate, type Shot, type Worn } from './view';

export class SideView implements JoustView {
  readonly id = 'side';
  private readonly frames = new FrameCache(360);
  private readonly yard = new Backdrop();
  private cast!: Cast;

  dress(cast: Cast): void { if (cast !== this.cast) this.frames.clear(); this.cast = cast; this.yard.dress(cast.houses.left, cast.houses.right, fieldOf(cast.field).side); }

  rider(side: Side, state: State, frame: number, worn: Worn): HTMLCanvasElement {
    return this.frames.get(riderKey(side, state, frame, worn), () => figureFrame(this.cast.figures[side], { house: this.cast.houses[side], state, frame, mode: 'mounted', ...worn }));
  }
  riderless(side: Side, state: State, frame: number, step = 0): HTMLCanvasElement {
    const { mount, look } = this.cast.figures[side], house = this.cast.houses[side];
    return this.frames.get(`horse-${side}-${state}-${frame}-${step}`, () => horseFrame(mount.coat, state, frame, house, look.emblem, look.pattern, step));
  }
  faller(side: Side, frame: number): HTMLCanvasElement {
    return this.frames.get(`fall-${side}-${frame}`, () => fallFrame(bareheaded(this.cast.figures[side]), this.cast.houses[side], frame));
  }

  helmet(side: Side, turn: number): HTMLCanvasElement | null {
    const figure = this.cast.figures[side], step = helmetTurn(turn);
    return bareheaded(figure) === figure ? null : this.frames.get(`helmet-${side}-${step}`, () => helmetFrame(figure, this.cast.houses[side], step, side === 'right'));
  }

  shoot(s: Script, t: number): Shot { return chargeShot(s, t, (side, x) => ({ x, y: LANE[side] }), { ...cameraAt(s, t), y: 0 }); }
  shootWaiting(t: number, opening: boolean, still: boolean): Shot { return { ...waitingCamera(t, opening, still), y: 0 }; }

  kickUp(bits: Particles, side: Side, r: RiderAt, landing: boolean): void {
    const force = Math.min(1.25, r.speed / 0.14);
    const hoof = force > 0.18 && plantedHind(side, r);
    if (hoof) bits.dust(hoof.along, LANE[side], facing(side), force);
    if (r.fall && landing) {
      const { splash } = fieldOf(this.cast.field).landing, y = LANE[side] + (side === 'left' ? 6 : -6);
      if (splash) bits.splinters(r.fall.x, y - 4, facing(side), splash, 6, y + 4); else bits.dust(r.fall.x, y, facing(side), 1.3);
    }
  }

  impact(bits: Particles, s: Script): void {
    const { strikes } = s.pass;
    for (const side of SIDES) {
      const o = strikes[side].outcome, dir = facing(side), x = s.meet + dir * 22, y = LANE[side] - 48, c = livery(this.cast.houses[side]);
      if (o === 'miss') continue;
      bits.sparks(x, y, o === 'glance' ? 7 : 16);
      if (o !== 'glance') bits.splinters(x, y, dir, [css(c.cloth[2]), css(CREAM[2]), css(CREAM[3]), css(WOOD[3]), css(WOOD[4])], o === 'shatter' ? 26 : 18, LANE.left);
      if (o === 'crack') { const r = livery(this.cast.houses[other(side)]); bits.splinters(x, y, -dir, [css(r.cloth[2]), css(r.trim[2]), css(GOLD[3])], 12, LANE.left); }
    }
  }

  party(bits: Particles, s: Script, t: number, winner: Side): void {
    const c = livery(this.cast.houses[winner]);
    bits.confetti(cameraAt(s, t).x, -150, 380, [css(c.cloth[2]), css(c.cloth[3]), css(c.trim[3]), css(CREAM[3])]);
  }

  paint({ ctx, w, h, ox, oy, shot }: Plate, { riders: { left, right }, beat, bits, burst }: Moment): void {
    this.yard.behind(ctx, w, h, ox, oy, shot.x, beat);
    this.mount(ctx, 'right', right, ox, oy);
    if (right.fall) this.body(ctx, 'right', right.fall, ox, oy);
    bits.draw(ctx, ox, oy, ['dust'], [-Infinity, LANE.barrier]);
    this.yard.tilt(ctx, ox, oy);
    bits.draw(ctx, ox, oy, ['dust'], [LANE.barrier, Infinity]);
    this.mount(ctx, 'left', left, ox, oy);
    if (left.fall) this.body(ctx, 'left', left.fall, ox, oy);
    bits.draw(ctx, ox, oy, ['splinter', 'spark', 'confetti']);
    if (burst) drawBurst(ctx, ox + burst.at, oy - 56, burst.size);
  }

  private mount(ctx: CanvasRenderingContext2D, side: Side, r: RiderAt, ox: number, foot: number): void {
    const x = Math.round(ox + r.x), y = foot + LANE[side], size = SIZES.mounted;
    this.shadow(ctx, x, y, 33);
    const art = r.fall ? this.riderless(side, r.state === 'cheer' ? 'idle' : r.state, r.frame, r.step) : this.rider(side, r.state, r.frame, wornBy(r));
    this.stamp(ctx, art, x, y, size.x, size.y, facing(side));
  }

  private body(ctx: CanvasRenderingContext2D, side: Side, f: NonNullable<RiderAt['fall']>, ox: number, foot: number): void {
    // Fall away from the barrier, so the near rider lands in front of it and the far one behind but in view.
    const x = Math.round(ox + f.x), y = foot + LANE[side] + (side === 'left' ? 6 : -9);
    this.shadow(ctx, x, y, f.landed ? 26 : 15);
    this.stamp(ctx, this.faller(side, f.frame), x, y - Math.round(f.height), FALL_SIZE.x, FALL_SIZE.y, facing(side));
    const loose = this.helmet(side, f.helmet.turn);
    if (!loose) return;
    const hx = Math.round(ox + f.helmet.x);
    this.shadow(ctx, hx, y, 9);
    ctx.drawImage(loose, hx - HELMET_SIZE.x, y - Math.round(f.helmet.height) - HELMET_SIZE.y);
  }

  private shadow(ctx: CanvasRenderingContext2D, x: number, y: number, half: number): void {
    ctx.fillStyle = 'rgba(48, 34, 30, 0.32)';
    ctx.fillRect(x - half, y - 1, half * 2, 3); ctx.fillRect(x - half + 3, y - 2, half * 2 - 6, 5);
  }

  private stamp(ctx: CanvasRenderingContext2D, art: HTMLCanvasElement, x: number, y: number, ax: number, ay: number, dir: 1 | -1): void {
    if (dir > 0) { ctx.drawImage(art, x - ax, y - ay); return; }
    ctx.save(); ctx.translate(x, 0); ctx.scale(-1, 1); ctx.drawImage(art, -ax, y - ay); ctx.restore();
  }
}
