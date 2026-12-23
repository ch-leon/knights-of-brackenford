// src/knights/joust/isoView.ts — the joust in the village's projection. The lane falls from the
// top left to the bottom right: the player's rider comes toward us, the rival goes away.
import { bareheaded, HELMET_SIZE, helmetFrame, helmetTurn, livery, type State } from '../../art/knights';
import { GROUND, ISO_FALL_SIZE, ISO_SIZE, isoFallFrame, isoHorseFrame, isoKnightFrame, type Heading } from '../../art/knights/iso';
import { CREAM, GOLD, WOOD } from '../../art/knights/palette';
import { other, SIDES, type Side } from '../../match/joust';
import { FrameCache } from './canvas';
import { css } from './backdrop';
import { ISO_LANE, IsoYard } from './isoYard';
import type { Particles } from './particles';
import { cameraAt, START, waitingCamera, type Camera, type Framing, type RiderAt, type Script } from './script';
import { drawBurst, riderKey, wornBy, type Cast, type JoustView, type Moment, type Plate, type Shot, type Worn } from './view';

/**
 * The lane drops as it goes, so there is less to see ahead of a rider and more above them. With lances
 * down two riders stand only 80 or so tall, side by side, so the clash can come in closer than side-on.
 */
export const ISO_FRAMING: Framing = { lead: 44, close: 110, clash: 96, wide: 136 };
const HEADING: Readonly<Record<Side, Heading>> = { left: 'toward', right: 'away' };
/** Down the picture for each pixel across it. */
const SLOPE = GROUND.y / GROUND.x;

/** The film's place along the lane, on the ground in world pixels. `across` is toward the viewer. */
export const isoSpot = (along: number, across = 0): { x: number; y: number } => ({ x: (along - across) * GROUND.x, y: (along + across) * GROUND.y });

/** Where on the ground a fallen rider or their helmet is, on their own side of the barrier. */
export const restingSpot = (side: Side, along: number, across: number): { x: number; y: number } => isoSpot(along, ISO_LANE[side] * across);

/**
 * Look at a place along the lane. Toward the ends the picture leans in to the middle, so a raised
 * lance clears the caller; the top end sits lower in the picture and the bottom end higher.
 */
const shot = (c: Camera): Shot => {
  const at = isoSpot(c.x), end = Math.max(-1, Math.min(1, c.x / (START - ISO_FRAMING.lead)));
  return { x: at.x - 46 * end, y: at.y + 4 + 8 * end, tall: c.tall };
};

export class IsoView implements JoustView {
  readonly id = 'iso';
  private readonly frames = new FrameCache(360);
  private readonly yard = new IsoYard();
  private cast!: Cast;

  dress(cast: Cast): void { if (cast !== this.cast) this.frames.clear(); this.cast = cast; this.yard.dress(cast); }

  rider(side: Side, state: State, frame: number, worn: Worn): HTMLCanvasElement {
    return this.frames.get(riderKey(side, state, frame, worn), () => isoKnightFrame({ knight: this.cast.figures[side], house: this.cast.houses[side], heading: HEADING[side], state, frame, ...worn }));
  }
  riderless(side: Side, state: State, frame: number): HTMLCanvasElement {
    const { mount, look } = this.cast.figures[side], house = this.cast.houses[side];
    return this.frames.get(`horse-${side}-${state}-${frame}`, () => isoHorseFrame(mount.coat, HEADING[side], state, frame, house, look.emblem));
  }
  faller(side: Side, frame: number): HTMLCanvasElement {
    return this.frames.get(`fall-${side}-${frame}`, () => isoFallFrame(bareheaded(this.cast.figures[side]), this.cast.houses[side], HEADING[side], frame));
  }

  helmet(side: Side, turn: number): HTMLCanvasElement | null {
    const figure = this.cast.figures[side], step = helmetTurn(turn);
    return bareheaded(figure) === figure ? null : this.frames.get(`helmet-${side}-${step}`, () => helmetFrame(figure, this.cast.houses[side], step, side === 'right'));
  }

  shoot(s: Script, t: number): Shot { return shot(cameraAt(s, t, ISO_FRAMING)); }
  shootWaiting(t: number, opening: boolean, still: boolean): Shot { return shot(waitingCamera(t, opening, still, ISO_FRAMING)); }

  kickUp(bits: Particles, side: Side, r: RiderAt, landing: boolean): void {
    const force = Math.min(1.25, r.speed / 0.14), dir = side === 'left' ? 1 : -1;
    if (force > 0.18) { const at = isoSpot(r.x - 20 * dir, ISO_LANE[side]); bits.dust(at.x, at.y, dir, force); }
    if (r.fall && landing) { const at = restingSpot(side, r.fall.x, 1.5); bits.dust(at.x, at.y, dir, 1.3); }
  }

  impact(bits: Particles, s: Script): void {
    const mid = isoSpot(s.meet);
    for (const side of SIDES) {
      const o = s.pass.strikes[side].outcome, dir = side === 'left' ? 1 : -1, x = mid.x + dir * 24, y = mid.y - 46, c = livery(this.cast.houses[side]);
      if (o === 'miss') continue;
      bits.sparks(x, y, o === 'glance' ? 7 : 16);
      if (o !== 'glance') bits.splinters(x, y, dir, [css(c.cloth[2]), css(CREAM[2]), css(CREAM[3]), css(WOOD[3]), css(WOOD[4])], o === 'shatter' ? 26 : 18, mid.y + 6);
      if (o === 'crack') { const r = livery(this.cast.houses[other(side)]); bits.splinters(x, y, -dir, [css(r.cloth[2]), css(r.trim[2]), css(GOLD[3])], 12, mid.y + 6); }
    }
  }

  party(bits: Particles, s: Script, t: number, winner: Side): void {
    const c = livery(this.cast.houses[winner]), at = this.shoot(s, t);
    bits.confetti(at.x, at.y - 160, 380, [css(c.cloth[2]), css(c.cloth[3]), css(c.trim[3]), css(CREAM[3])], at.y);
  }

  paint({ ctx, w, h, ox, oy }: Plate, { riders: { left, right }, beat, bits, burst }: Moment): void {
    this.yard.behind(ctx, w, h, ox, oy, beat);
    this.mount(ctx, 'right', right, ox, oy);
    if (right.fall) this.body(ctx, 'right', right.fall, ox, oy);
    bits.draw(ctx, ox, oy, ['dust'], [-Infinity, 0], SLOPE);
    this.yard.tilt(ctx, ox, oy);
    bits.draw(ctx, ox, oy, ['dust'], [0, Infinity], SLOPE);
    this.mount(ctx, 'left', left, ox, oy);
    if (left.fall) this.body(ctx, 'left', left.fall, ox, oy);
    this.yard.front(ctx, ox, oy, beat);
    bits.draw(ctx, ox, oy, ['splinter', 'spark', 'confetti']);
    if (burst) { const at = isoSpot(burst.at); drawBurst(ctx, ox + Math.round(at.x), oy + Math.round(at.y) - 46, burst.size); }
  }

  private mount(ctx: CanvasRenderingContext2D, side: Side, r: RiderAt, ox: number, oy: number): void {
    const at = isoSpot(r.x, ISO_LANE[side]), x = Math.round(ox + at.x), y = Math.round(oy + at.y);
    this.shadow(ctx, x, y, 27, 8);
    const art = r.fall ? this.riderless(side, r.state === 'cheer' ? 'idle' : r.state, r.frame) : this.rider(side, r.state, r.frame, wornBy(r));
    ctx.drawImage(art, x - ISO_SIZE.x, y - ISO_SIZE.y);
  }

  private body(ctx: CanvasRenderingContext2D, side: Side, f: NonNullable<RiderAt['fall']>, ox: number, oy: number): void {
    // Away from the barrier on either side, so nothing stands between them and us.
    const at = restingSpot(side, f.x, 1.6), x = Math.round(ox + at.x), y = Math.round(oy + at.y);
    this.shadow(ctx, x, y, f.landed ? 22 : 13, f.landed ? 8 : 5);
    ctx.drawImage(this.faller(side, f.frame), x - ISO_FALL_SIZE.x, y - Math.round(f.height) - ISO_FALL_SIZE.y + 4);
    const loose = this.helmet(side, f.helmet.turn);
    if (!loose) return;
    const to = restingSpot(side, f.helmet.x, 1.6), hx = Math.round(ox + to.x), hy = Math.round(oy + to.y);
    this.shadow(ctx, hx, hy, 9, 3);
    ctx.drawImage(loose, hx - HELMET_SIZE.x, hy - Math.round(f.helmet.height) - HELMET_SIZE.y);
  }

  /** A shadow lying along the lane. */
  private shadow(ctx: CanvasRenderingContext2D, x: number, y: number, half: number, thick: number): void {
    ctx.fillStyle = 'rgba(48, 34, 30, 0.32)';
    for (let dx = -half; dx < half; dx++) { const t = Math.round(thick * Math.sqrt(1 - ((dx + 0.5) / half) ** 2)); ctx.fillRect(x + dx, y + Math.round(dx * SLOPE) - t, 1, t * 2); }
  }
}
