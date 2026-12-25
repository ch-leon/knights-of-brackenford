// src/knights/joust/isoView.ts — the joust in the village's projection. The lane falls from the
// top left to the bottom right: the player's rider comes toward us, the rival goes away.
import { bareheaded, HELMET_SIZE, helmetFrame, helmetTurn, livery, type State } from '../../art/knights';
import { GROUND, ISO_FALL_SIZE, ISO_SIZE, isoFallFrame, isoHorseFrame, type Heading } from '../../art/knights/iso';
import { fallIndex } from '../../art/knights/fall';
import type { Vec } from '../../art/knights/brush';
import { CREAM } from '../../art/knights/palette';
import { contacts, strikePose, type Contacts } from './impact';
import { measuredIso } from '../../art/knights/iso/sprite';
import { ISO_LANCE } from '../../art/knights/iso/rider';
import { SIDES, type Side } from '../../match/joust';
import { FrameCache, toCanvas } from './canvas';
import { trimFrame } from './trim';
import { PixelBuffer } from '../../art/pixel';
import { css } from './backdrop';
import { ISO_LANE, IsoYard } from './isoYard';
import type { Landing } from './fields';
import type { Particles } from './particles';
import { cameraAt, riderAt, START, waitingCamera, type Camera, type Framing, type RiderAt, type Script } from './script';
import { chargeShot, drawBurst, frameFall, helmetLift, plantedHind, riderKey, wornBy, type Cast, type JoustView, type Moment, type Plate, type Shot, type Worn } from './view';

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

/**
 * Where on the ground a fallen rider or their helmet is: out from their lane to wherever this field
 * catches them. `gone` is how far through the air they are, from 0 in the saddle to 1 on the ground.
 */
export function restingSpot(side: Side, along: number, { across, drop }: Landing, gone: number): { x: number; y: number } {
  const at = isoSpot(along, ISO_LANE[side] + (across[side] - ISO_LANE[side]) * gone);
  return { x: at.x, y: at.y + drop * gone ** 2 };
}

/**
 * Look at a place along the lane. Toward the ends the picture leans in to the middle, so a raised
 * lance clears the caller; the top end sits lower in the picture and the bottom end higher.
 */
const shot = (c: Camera): Shot => {
  const at = isoSpot(c.x), end = Math.max(-1, Math.min(1, c.x / (START - ISO_FRAMING.lead)));
  return { x: at.x - 46 * end, y: at.y + 4 + 8 * end, tall: c.tall };
};

/** Project each opaque pixel along the sun, relative to the slope under it.
 * Keep the shadow within this lane. A second stamp never darkens the first. */
export function sunShadow(body: PixelBuffer): PixelBuffer {
  const shade = new PixelBuffer(132, 100);
  for (let y = 0; y < body.h; y++) for (let x = 0; x < body.w; x++) {
    if (!body.data[4 * (y * body.w + x) + 3]) continue;
    const along = x - ISO_SIZE.x, height = Math.max(0, along * SLOPE + ISO_SIZE.y - y);
    const dx = Math.round(along - height * 0.26), dy = Math.round(dx * SLOPE + Math.min(17, height * 0.19));
    shade.set(66 + dx, 50 + dy, 0x272043, 0.23);
  }
  return shade;
}

export class IsoView implements JoustView {
  readonly id = 'iso';
  private readonly frames = new FrameCache(360);
  private readonly yard = new IsoYard();
  private cast!: Cast;
  private readonly shadows = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();

  private readonly origins = new WeakMap<HTMLCanvasElement, Vec>();

  /** Each trimmed picture keeps its original hoof position. Release both pictures on eviction. */
  private mounted(key: string, make: (cast?: (buf: PixelBuffer) => void) => PixelBuffer): HTMLCanvasElement {
    let origin: Vec | undefined, pending: HTMLCanvasElement | undefined;
    const art = this.frames.get(key, () => {
      const body = trimFrame(make(this.yard.daylight ? (buf) => {
        const shade = trimFrame(sunShadow(buf));
        const shadow = toCanvas(shade.pixels);
        this.origins.set(shadow, [66 - shade.x, 50 - shade.y]);
        pending = shadow;
      } : undefined));
      origin = [ISO_SIZE.x - body.x, ISO_SIZE.y - body.y];
      return body.pixels;
    });
    if (origin) this.origins.set(art, origin);
    if (pending) this.shadows.set(art, pending);
    return art;
  }

  private stamp(ctx: CanvasRenderingContext2D, art: HTMLCanvasElement, x: number, y: number): void {
    const origin = this.origins.get(art)!;
    ctx.drawImage(art, x - origin[0], y - origin[1]);
  }

  dress(cast: Cast): void { if (cast !== this.cast) this.frames.clear(); this.cast = cast; this.yard.dress(cast); }

  rider(side: Side, state: State, frame: number, worn: Worn): HTMLCanvasElement {
    return this.mounted(riderKey(side, state, frame, worn), (cast) => measuredIso({ knight: this.cast.figures[side], house: this.cast.houses[side], heading: HEADING[side], state, frame, ...worn }, cast).pixels);
  }
  riderless(side: Side, state: State, frame: number, step = 0): HTMLCanvasElement {
    const { mount, look } = this.cast.figures[side], house = this.cast.houses[side];
    return this.mounted(`horse-${side}-${state}-${frame}-${step}`, (cast) => {
      const art = isoHorseFrame(mount.coat, HEADING[side], state, frame, house, look.emblem, look.pattern, step);
      cast?.(art);
      return art;
    });
  }
  faller(side: Side, frame: number): HTMLCanvasElement {
    frame = fallIndex(frame);
    return this.frames.get(`fall-${side}-${frame}`, () => isoFallFrame(bareheaded(this.cast.figures[side]), this.cast.houses[side], HEADING[side], frame));
  }

  helmet(side: Side, turn: number): HTMLCanvasElement | null {
    const figure = this.cast.figures[side], step = helmetTurn(turn);
    return bareheaded(figure) === figure ? null : this.frames.get(`helmet-${side}-${step}`, () => helmetFrame(figure, this.cast.houses[side], step, side === 'right'));
  }

  aftermath(fallen: Side): (() => void)[] { return this.yard.ahead(fallen); }

  shoot(s: Script, t: number): Shot {
    const at = chargeShot(s, t, (side, x) => isoSpot(x, ISO_LANE[side]), shot(cameraAt(s, t, ISO_FRAMING))), { fallen } = s.pass, { drop, across } = this.yard.landing;
    if (s.still || !fallen) return at;
    const f = riderAt(s, fallen, t).fall;
    if (!f) return at;
    // Follow a fall off our side of the bridge down to the water.
    if (drop && fallen === 'left') at.y += (drop + (across.left - ISO_LANE.left) * GROUND.y) * f.gone ** 2;
    return frameFall(at, f, restingSpot(fallen, f.helmet.x, this.yard.landing, f.gone).y);
  }
  shootWaiting(t: number, opening: boolean, still: boolean): Shot { return shot(waitingCamera(t, opening, still, { ...ISO_FRAMING, close: 130 })); }

  kickUp(bits: Particles, side: Side, r: RiderAt, landing: boolean): void {
    const force = Math.min(1.25, r.speed / 0.14), dir = side === 'left' ? 1 : -1;
    const hoof = force > 0.18 && plantedHind(side, r);
    if (hoof) { const at = isoSpot(hoof.along, ISO_LANE[side] + hoof.across); bits.dust(at.x, at.y, dir, force); }
    if (r.fall && landing) {
      const at = restingSpot(side, r.fall.x, this.yard.landing, 1), { splash } = this.yard.landing;
      if (splash) bits.splinters(at.x, at.y - 4, dir, splash, 6, at.y + 4); else bits.dust(at.x, at.y, dir, 1.3);
    }
  }

  contacts(s: Script): Contacts {
    return contacts(s, this.cast, ISO_LANCE.lowered, (side, { state, frame, x }) => {
      const { anchors } = measuredIso({ knight: this.cast.figures[side], house: this.cast.houses[side], heading: HEADING[side], state, frame });
      const at = isoSpot(x, ISO_LANE[side]);
      return { x: Math.round(at.x), y: Math.round(at.y), mirror: 1, anchors };
    });
  }

  party(bits: Particles, s: Script, t: number, winner: Side): void {
    const c = livery(this.cast.houses[winner]), at = this.shoot(s, t);
    bits.confetti(at.x, at.y - 160, 380, [css(c.cloth[2]), css(c.cloth[3]), css(c.trim[3]), css(CREAM[3])], at.y);
  }

  paint({ ctx, w, h, ox, oy, hits, alpha }: Plate, { riders: { left, right }, beat, cheer, bits, burst }: Moment): void {
    const mood = { beat, fell: SIDES.find((s) => (s === 'left' ? left : right).fall?.landed) ?? null };
    this.yard.behind(ctx, w, h, ox, oy, mood, cheer);
    this.mount(ctx, 'right', right, ox, oy, burst ? strikePose(hits, 'right', burst.sinceRelease) : {});
    if (right.fall) this.body(ctx, 'right', right.fall, ox, oy, hits.left!.head);
    bits.draw(ctx, ox, oy, ['dust'], [-Infinity, 0], SLOPE);
    this.yard.tilt(ctx, ox, oy);
    bits.draw(ctx, ox, oy, ['dust'], [0, Infinity], SLOPE);
    this.mount(ctx, 'left', left, ox, oy, burst ? strikePose(hits, 'left', burst.sinceRelease) : {});
    if (left.fall) this.body(ctx, 'left', left.fall, ox, oy, hits.right!.head);
    this.yard.front(ctx, ox, oy, mood);
    bits.draw(ctx, ox, oy, ['splinter', 'spark', 'confetti']);
    drawBurst(ctx, ox, oy, hits, alpha);
  }

  private mount(ctx: CanvasRenderingContext2D, side: Side, r: RiderAt, ox: number, oy: number, strike: Worn): void {
    const at = isoSpot(r.x, ISO_LANE[side]), x = Math.round(ox + at.x), y = Math.round(oy + at.y);
    const art = r.fall ? this.riderless(side, r.state === 'cheer' ? 'idle' : r.state, r.frame, r.step) : this.rider(side, r.state, r.frame, { ...wornBy(r), ...strike });
    const shade = this.shadows.get(art);
    if (shade) this.stamp(ctx, shade, x, y);
    this.shadow(ctx, x, y, 27, 8);
    this.stamp(ctx, art, x, y);
  }

  private body(ctx: CanvasRenderingContext2D, side: Side, f: NonNullable<RiderAt['fall']>, ox: number, oy: number, head: Vec): void {
    // Away from the barrier on either side, so nothing stands between them and us.
    const { landing } = this.yard, at = restingSpot(side, f.x, landing, f.gone), x = Math.round(ox + at.x), y = Math.round(oy + at.y), afloat = landing.wet && f.landed;
    if (afloat) this.float(ctx, this.faller(side, f.frame), x, y, f.frame);
    else {
      this.shadow(ctx, x, y, f.landed ? 22 : 13, f.landed ? 8 : 5);
      ctx.drawImage(this.faller(side, f.frame), x - ISO_FALL_SIZE.x, y - Math.round(f.height) - ISO_FALL_SIZE.y + 4);
    }
    const loose = this.helmet(side, f.helmet.turn);
    if (!loose) return;
    const [dx, dy] = helmetLift(f.gone, head);
    const to = restingSpot(side, f.helmet.x, landing, f.gone), hx = Math.round(ox + to.x), hy = Math.round(oy + to.y);
    if (afloat) this.ripple(ctx, hx, hy, 11 + (f.frame % 2) * 2); else this.shadow(ctx, hx, hy, 9, 3);
    ctx.drawImage(loose, hx + dx - HELMET_SIZE.x, dy + hy - Math.round(f.helmet.height) - HELMET_SIZE.y + (afloat ? 4 + (f.frame % 2) : 0));
  }

  /** Up to the middle in water, with the ripples still going out. */
  private float(ctx: CanvasRenderingContext2D, art: HTMLCanvasElement, x: number, y: number, frame: number): void {
    const bob = frame % 2, line = ISO_FALL_SIZE.y - 1;
    this.ripple(ctx, x, y, 24 + bob * 3); this.ripple(ctx, x, y, 34 - bob * 2);
    ctx.drawImage(art, 0, 0, art.width, line, x - ISO_FALL_SIZE.x, y - line + bob, art.width, line);
  }
  private ripple(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    ctx.fillStyle = 'rgba(232, 248, 252, 0.75)';
    for (let dx = -r; dx < r; dx++) { const dy = Math.round((r / 2.4) * Math.sqrt(1 - ((dx + 0.5) / r) ** 2)); ctx.fillRect(x + dx, y - dy, 1, 1); ctx.fillRect(x + dx, y + dy, 1, 1); }
  }

  /** A shadow lying along the lane. */
  private shadow(ctx: CanvasRenderingContext2D, x: number, y: number, half: number, thick: number): void {
    ctx.fillStyle = 'rgba(48, 34, 30, 0.32)';
    for (let dx = -half; dx < half; dx++) { const t = Math.round(thick * Math.sqrt(1 - ((dx + 0.5) / half) ** 2)); ctx.fillRect(x + dx, y + Math.round(dx * SLOPE) - t, 1, t * 2); }
  }
}
