// src/knights/joust/sideView.ts — the joust side-on, from the stands across the lists.
import { bareheaded, FALL_SIZE, figureFrame, HELMET_SIZE, helmetFrame, helmetTurn, horseFrame, livery, SIZES, type State } from '../../art/knights';
import { fallIndex, joustFallFrame } from '../../art/knights/fall';
import type { Vec } from '../../art/knights/brush';
import { CREAM } from '../../art/knights/palette';
import { contacts, strikePose, type Contacts } from './impact';
import { measuredFigure } from '../../art/knights/sprite';
import { LANCE } from '../../art/knights/gear';
import type { Side } from '../../match/joust';
import { FrameCache } from './canvas';
import { Backdrop, css, LANE } from './backdrop';
import { fieldOf } from './fields';
import type { Particles } from './particles';
import { cameraAt, facing, riderAt, waitingCamera, type RiderAt, type Script } from './script';
import { chargeShot, drawBurst, frameFall, helmetLift, plantedHind, riderKey, wornBy, type Cast, type JoustView, type Moment, type Plate, type Shot, type Worn } from './view';

const groundAt = (side: Side, gone: number): number => LANE[side] + Math.round((side === 'left' ? 6 : -9) * gone);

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
    frame = fallIndex(frame);
    return this.frames.get(`fall-${side}-${frame}`, () => joustFallFrame(bareheaded(this.cast.figures[side]), this.cast.houses[side], frame));
  }

  helmet(side: Side, turn: number): HTMLCanvasElement | null {
    const figure = this.cast.figures[side], step = helmetTurn(turn);
    return bareheaded(figure) === figure ? null : this.frames.get(`helmet-${side}-${step}`, () => helmetFrame(figure, this.cast.houses[side], step, side === 'right'));
  }

  shoot(s: Script, t: number): Shot {
    const shot = chargeShot(s, t, (side, x) => ({ x, y: LANE[side] }), { ...cameraAt(s, t), y: 0 });
    const { fallen } = s.pass, f = fallen && !s.still && riderAt(s, fallen, t).fall;
    return fallen && f ? frameFall(shot, f, groundAt(fallen, f.gone)) : shot;
  }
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

  contacts(s: Script): Contacts {
    return contacts(s, this.cast, LANCE.mounted, (side, { state, frame, x }) => {
      const { anchors } = measuredFigure(this.cast.figures[side], { house: this.cast.houses[side], state, frame, mode: 'mounted' });
      return { x: Math.round(x), y: LANE[side], mirror: facing(side), anchors };
    });
  }

  party(bits: Particles, s: Script, t: number, winner: Side): void {
    const c = livery(this.cast.houses[winner]);
    bits.confetti(cameraAt(s, t).x, -150, 380, [css(c.cloth[2]), css(c.cloth[3]), css(c.trim[3]), css(CREAM[3])]);
  }

  paint({ ctx, w, h, ox, oy, hits, alpha, shot }: Plate, { riders: { left, right }, cheer = -1, bits, burst }: Moment): void {
    this.yard.behind(ctx, w, h, ox, oy, shot.x, cheer >= 100 && cheer < 1350 ? 1 : 0);
    this.mount(ctx, 'right', right, ox, oy, burst ? strikePose(hits, 'right', burst.sinceRelease) : {});
    if (right.fall) this.body(ctx, 'right', right.fall, ox, oy, hits.left!.head);
    bits.draw(ctx, ox, oy, ['dust'], [-Infinity, LANE.barrier]);
    this.yard.tilt(ctx, ox, oy);
    bits.draw(ctx, ox, oy, ['dust'], [LANE.barrier, Infinity]);
    this.mount(ctx, 'left', left, ox, oy, burst ? strikePose(hits, 'left', burst.sinceRelease) : {});
    if (left.fall) this.body(ctx, 'left', left.fall, ox, oy, hits.right!.head);
    bits.draw(ctx, ox, oy, ['splinter', 'spark', 'confetti']);
    drawBurst(ctx, ox, oy, hits, alpha);
  }

  private mount(ctx: CanvasRenderingContext2D, side: Side, r: RiderAt, ox: number, foot: number, strike: Worn): void {
    const x = Math.round(ox + r.x), y = foot + LANE[side], size = SIZES.mounted;
    this.shadow(ctx, x, y, 33);
    const art = r.fall ? this.riderless(side, r.state === 'cheer' ? 'idle' : r.state, r.frame, r.step) : this.rider(side, r.state, r.frame, { ...wornBy(r), ...strike });
    this.stamp(ctx, art, x, y, size.x, size.y, facing(side));
  }

  private body(ctx: CanvasRenderingContext2D, side: Side, f: NonNullable<RiderAt['fall']>, ox: number, foot: number, head: Vec): void {
    // Fall away from the barrier, so the near rider lands in front of it and the far one behind but in view.
    const x = Math.round(ox + f.x), y = foot + groundAt(side, f.gone);
    this.shadow(ctx, x, y, f.landed ? 26 : 15);
    this.stamp(ctx, this.faller(side, f.frame), x, y - Math.round(f.height), FALL_SIZE.x, FALL_SIZE.y, facing(side));
    const loose = this.helmet(side, f.helmet.turn);
    if (!loose) return;
    const [dx, dy] = helmetLift(f.gone, head);
    const hx = Math.round(ox + f.helmet.x);
    this.shadow(ctx, hx, y, 9);
    ctx.drawImage(loose, hx + dx - HELMET_SIZE.x, dy + y - Math.round(f.helmet.height) - HELMET_SIZE.y);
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
