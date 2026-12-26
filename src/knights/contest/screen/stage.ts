// src/knights/contest/screen/stage.ts — all five riders on one canvas, having a go.
//
// Drawn at one pixel per art pixel and enlarged once. It is told how each rider stands and how far
// through their turn they are, and draws that: the same moment always gives the same picture.
import { CLIPS, figureFrame, figureKey, frameCount, livery, SIZES, type Figure, type HouseId, type State } from '../../../art/knights';
import { FrameCache } from '../../../labs/knights/canvas';
import type { ContestId } from '../content';
import type { Move } from '../types';
import { arrow, bow, CROWN, diner, dragon, hat, HATS, HIDES, lectern, scarecrow, sign, turnip, type Prop, type Sign } from './props';
import { Scenery } from './scenery';
import { flight, meal } from './acting';
import { FILM, type Cue } from './film';

export interface Costume extends Figure { house: HouseId }
/** One rider, as they are at this moment. */
export interface Pose {
  strain: number;
  cue: Cue;
  out: boolean;
  /** Their latest turn went wrong, and we have seen it. */
  fell: boolean;
  /** Their latest turn went right, and we have seen it. */
  scored: boolean;
  /** Points as a share of the leader's, 0 to 1. */
  lead: number;
  won: boolean;
  /** The turn they are taking now, and how far through it they are, 0 to 1. */
  act: { move: Move; mishap: boolean; at: number } | null;
}
/** The ground under a rider, in screen px, and how much room they have. */
export interface Spot { x: number; y: number; w: number }

/** The least a rider needs, in art pixels. Dragons need headroom. */
const NEEDS: Readonly<Record<ContestId, { w: number; h: number }>> = { pies: { w: 58, h: 70 }, dragons: { w: 98, h: 96 }, poetry: { w: 52, h: 70 }, hats: { w: 74, h: 70 } };
const REACTION: Readonly<Record<Move, Sign>> = { safe: 'heart', solid: 'laugh', bold: 'shock' };
const ease = (v: number): number => 1 - (1 - v) ** 2;
const part = (v: number, from: number, to: number): number => Math.max(0, Math.min(1, (v - from) / (to - from)));
const { lands: L } = FILM;

/** Which frame of a clip shows at `ms`, going round. */
function frameAt(state: State, ms: number): number {
  const { hold } = CLIPS[state];
  let at = ms % hold.reduce((n, v) => n + v, 0);
  return Math.max(0, hold.findIndex((v) => (at -= v) < 0));
}

export class ContestStage {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly frames = new FrameCache(400);
  private readonly back = document.createElement('canvas');
  private readonly scenery: Scenery;
  private stale = true;
  private spots: Spot[] = [];
  private scale = 1; private w = 1; private h = 1; private horizon = 0;

  constructor(readonly canvas: HTMLCanvasElement, private readonly id: ContestId, private readonly cast: readonly Costume[], private readonly still: boolean) {
    this.ctx = canvas.getContext('2d')!;
    this.scenery = new Scenery(id, () => { this.stale = true; });
  }

  /** Stand everybody between `top` and `foot`, and between `left` and `right`, leaving `plate` px under each for their name. One row if they fit, two if not. */
  resize(w: number, h: number, top: number, foot: number, plate: number, left = 0, right = w): readonly Spot[] {
    const need = NEEDS[this.id], n = this.cast.length, room = Math.max(1, foot - top), wide = Math.max(1, right - left);
    const fit = (across: number, rows: number): number => Math.min(wide / across / need.w, (room / rows - plate) / need.h);
    const half = Math.ceil(n / 2), two = fit(half, 2) > fit(n, 1), rows = two ? [n - half, half] : [n];
    // Half steps stay sharp on a phone, which has two or three real pixels to each one here.
    this.scale = Math.max(1, Math.min(4, Math.floor(fit(two ? half : n, rows.length) * 2) / 2));
    // You stand in front, where there are two rows, and on the left where there is one.
    const at: Spot[] = [], deep = room / rows.length;
    rows.forEach((count, row) => { for (let i = 0; i < count; i++) at.push({ x: left + (wide * (i + 0.5)) / count, y: top + deep * (row + 1) - plate, w: wide / count }); });
    this.spots = two ? [...at.slice(rows[0]), ...at.slice(0, rows[0])] : at;
    this.w = Math.ceil(w / this.scale); this.h = Math.ceil(h / this.scale);
    this.canvas.width = this.back.width = this.w; this.canvas.height = this.back.height = this.h;
    this.canvas.style.width = `${this.w * this.scale}px`; this.canvas.style.height = `${this.h * this.scale}px`;
    this.horizon = Math.round(Math.min(...this.spots.map((s) => s.y)) / this.scale) - 26;
    this.stale = true;
    return this.spots;
  }

  draw(now: number, poses: readonly Pose[]): void {
    const { ctx } = this;
    if (this.stale) { this.stale = false; this.scenery.paint(this.back.getContext('2d')!, this.w, this.h, this.horizon, this.cast.map((c) => c.house)); }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.back, 0, 0);
    if (this.id === 'dragons') this.clouds(now);
    // Back row first, so nobody in front is drawn over.
    const order = this.spots.map((_, i) => i).sort((a, b) => this.spots[a]!.y - this.spots[b]!.y);
    for (const i of order) this[this.id](i, Math.round(this.spots[i]!.x / this.scale), Math.round(this.spots[i]!.y / this.scale), poses[i]!, this.still ? 0 : now + i * 410);
  }

  // ── Pieces ───────────────────────────────────────────────────────────────
  private put(key: string, make: () => Prop, x: number, y: number): void {
    let p = this.props.get(key);
    if (!p) this.props.set(key, p = make());
    this.ctx.drawImage(this.frames.get(key, () => p.art), Math.round(x) - p.x, Math.round(y) - p.y);
  }
  private readonly props = new Map<string, Prop>();

  /** A rider on foot at the lectern or the archery line. */
  private rider(i: number, x: number, y: number, pose: Pose, now: number): void {
    const who = this.cast[i]!, jolted = pose.act ? pose.act.mishap && pose.act.at > L : pose.fell && !pose.out;
    const happy = pose.won || (pose.act !== null && !pose.act.mishap && pose.act.at > L), state: State = happy && !jolted ? 'cheer' : 'idle';
    const frame = jolted ? 0 : this.still && happy ? 3 : frameAt(state, now) % frameCount(state), at = SIZES.foot;
    const art = this.frames.get(`${figureKey(who)}/${who.house}/${state}${frame}${jolted ? '!' : ''}`, () => figureFrame(who, { house: who.house, state, frame, mode: 'foot', jolted }));
    this.ctx.drawImage(art, Math.round(x) - at.x, Math.round(y) - at.y);
  }
  private shadow(x: number, y: number, wide: number): void { this.ctx.fillStyle = 'rgba(30, 40, 30, .28)'; this.ctx.fillRect(Math.round(x - wide), y - 1, wide * 2, 3); this.ctx.fillRect(Math.round(x - wide + 3), y - 2, wide * 2 - 6, 5); }
  /** A sign that rises over somebody's head as their turn lands. */
  private pop(id: Sign, x: number, y: number, act: Pose['act']): void {
    if (!act || act.at < L) return;
    this.put(`sign ${id}`, () => sign(id), x, y - (this.still ? 6 : ease(part(act.at, L, 0.8)) * 10));
  }
  private clouds(now: number): void {
    const { w } = this, drift = this.still ? 0 : now / 26;
    this.ctx.fillStyle = 'rgba(255, 255, 255, .55)';
    for (let i = 0; i < 9; i++) {
      const wide = 24 + (i % 3) * 12, x = Math.round(((((i * 71 - drift * (0.6 + (i % 3) * 0.35)) % (w + 60)) + w + 60) % (w + 60)) - 50), y = Math.round(this.h * 0.18 + ((i * 37) % 100) / 100 * this.h * 0.55);
      this.ctx.fillRect(x, y, wide, 5); this.ctx.fillRect(x + 6, y - 4, wide - 14, 4); this.ctx.fillRect(x + 4, y + 5, wide - 12, 2);
    }
  }

  // ── The four contests ────────────────────────────────────────────────────
  private pies(i: number, x: number, y: number, pose: Pose, now: number): void {
    const { bite, lift, drop, eaten, crumbs } = meal(pose, this.still);
    const step = Math.round(lift * 6), sink = Math.round(drop * 9), idle = bite === 'wait' && !sink ? frameAt('idle', now) : 0;
    this.shadow(x, y - 3, 22);
    this.put(`diner ${i} ${bite} ${step} ${eaten} ${sink} ${idle}`, () => diner(this.cast[i]!, bite, step / 6, eaten, sink * 6, idle), x, y);
    if (crumbs > 0 && crumbs < 1) for (let k = 0; k < 6; k++) {
      this.ctx.fillStyle = k % 2 ? '#eebb6e' : '#a7642c';
      this.ctx.fillRect(Math.round(x + 6 + (k - 2.5) * 7 * crumbs), Math.round(y - 40 - Math.sin(crumbs * Math.PI) * (7 + k) + crumbs * 14), 2, 2);
    }
    if (bite === 'full') {
      const bob = this.still ? 0 : Math.round(Math.sin(now / 80) * 2);
      this.ctx.fillStyle = '#86e4ff'; this.ctx.fillRect(x - 19, y - 43 + bob, 3, 4);
    }
    this.pop(pose.act?.mishap ? 'shock' : 'star', x + 22, y - 54, pose.act);
  }

  private dragons(i: number, x: number, y: number, pose: Pose, now: number): void {
    const f = flight(pose, now, this.still), { ride, wing, grounded, napping, cross, snack, kick, dx, up } = f;
    const room = Math.max(0, this.spots[i]!.w / this.scale / 2 - 46);
    const bx = Math.round(x + Math.min(room, Math.max(-room, dx))), by = Math.round(y - 23 - up);
    this.shadow(x, y - 2, Math.round(26 - up / 3));
    const key = `dragon ${i} ${ride} ${wing} ${cross} ${napping} ${snack} ${kick} ${f.reach}`;
    this.put(key, () => dragon(this.cast[i]!, HIDES[i % HIDES.length]!, f), bx, by);
    if (grounded && pose.cue === 'pond') {
      this.ctx.fillStyle = '#46a1de'; this.ctx.fillRect(bx - 25, by + 19, 49, 4);
      this.ctx.fillStyle = '#c2f5ff'; this.ctx.fillRect(bx - 22, by + 18, 10, 2); this.ctx.fillRect(bx + 14, by + 20, 7, 1);
    }
    if (ride === 'race' && !this.still && dx > 2) {
      for (let k = 0; k < 3; k++) {
        this.ctx.fillStyle = k === 1 ? '#fff6c4' : '#f9d765';
        this.ctx.fillRect(bx - 46 - k, by - 7 + k * 5, 10 + k * 2, 2);
      }
    }
    if (napping) this.put('sign sleep', () => sign('sleep'), bx + 30, by - 4 - (this.still ? 4 : (now / 90) % 12));
    else this.pop(pose.act?.mishap ? 'shock' : pose.act?.move === 'safe' ? 'heart' : 'star', bx + 29, by - 28, pose.act);
  }

  private poetry(i: number, x: number, y: number, pose: Pose, now: number): void {
    const { act } = pose, { ctx } = this;
    if (act) {
      ctx.fillStyle = 'rgba(255, 238, 180, .2)';
      ctx.beginPath(); ctx.moveTo(x - 9, 0); ctx.lineTo(x + 9, 0); ctx.lineTo(x + 32, y + 2); ctx.lineTo(x - 32, y + 2); ctx.fill();
      ctx.fillStyle = 'rgba(255, 238, 180, .3)'; ctx.fillRect(x - 32, y - 2, 64, 5);
    }
    this.shadow(x - 4, y - 1, 16);
    this.rider(i, x - 6, y, pose, now);
    this.put('lectern', lectern, x + 17, y + 2);
    if (act && act.at < L && !this.still) for (let k = 0; k < 3; k++) { ctx.fillStyle = '#fff6df'; const t = (act.at * 5 + k / 3) % 1; ctx.fillRect(Math.round(x + 12 + t * 14), Math.round(y - 42 - t * 16 + k * 3), 5 - Math.round(t * 3), 2); }
    if (act?.mishap) {
      const t = part(act.at, L - 0.16, L), after = part(act.at, L, 0.8);
      if (t > 0 && after < 1) this.put('turnip', turnip, x + 46 - t * 46 - after * 14, y - 30 - Math.sin(t * Math.PI) * 14 + after * after * 30);
    } else if (act) this.pop(REACTION[act.move], x + 16, y - 58, act);
  }

  private hats(i: number, x: number, y: number, pose: Pose, now: number): void {
    const { act } = pose, tx = x + 27, ty = y - 12, crown = ty - CROWN + 2, gone = act ? !act.mishap && act.at >= L : pose.scored;
    this.shadow(tx, ty, 9);
    this.put(`scarecrow ${this.cast[i]!.house}`, () => scarecrow(livery(this.cast[(i + 2) % this.cast.length]!.house).cloth), tx, ty);
    const many = act?.move === 'bold' ? 3 : 1, fly = act && gone ? part(act.at, L, 0.92) : 0;
    for (let k = 0; k < many; k++) {
      const kind = HATS[(i + k) % HATS.length]!;
      if (!gone) { if (k === 0) this.put(`hat ${kind}`, () => hat(kind), tx, crown); } else if (fly > 0 && fly < 1) this.put(`hat ${kind}`, () => hat(kind), tx + fly * (10 + k * 7), crown - k * 6 - Math.sin(fly * Math.PI) * (16 + k * 6) + fly * fly * 34);
    }
    this.shadow(x - 14, y - 1, 15);
    this.rider(i, x - 14, y, pose, now);
    const flight = act ? part(act.at, L - 0.16, L + (act.mishap ? 0.2 : 0)) : 0;
    this.put('bow', bow, x + 2, y - 26);
    if (act && flight < 1) this.put('arrow', arrow, x + 2 + flight * (act.mishap ? 78 : 22), y - 27 - flight * (act.mishap ? 44 : 20));
    this.pop(act?.mishap ? 'shock' : 'star', x - 4, y - 62, act);
  }
}
