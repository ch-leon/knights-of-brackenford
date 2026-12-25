// src/knights/melee/screen/scene.ts — puts a melee on one canvas: the field, two banners, eight knights
// and the words over their heads. The whole field is always in shot, so nothing happens off screen.
import { ARCHER_SIZE, archerFrame, FALL_SIZE, fallFrame, figureFrame, livery, SIZES, type Figure, type HouseId, type State } from '../../../art/knights';
import { ARROW_RADIUS, arrowArt, bowPose } from '../../../art/knights/archer';
import { CREAM, GOLD, WOOD } from '../../../art/knights/palette';
import { TEAM, type Melee, type Side } from '..';
import { makeRng } from '../../../utils/rng';
import { fieldOf } from '../../joust/fields';
import { Backdrop, css } from '../../joust/backdrop';
import { FrameCache } from '../../joust/canvas';
import { Particles } from '../../joust/particles';
import { arrowAt, facing, FIELD, FLIGHT, filmFor, manAt, POLE, pullAt, shoutoutsAt, spotFor, waitingAt, type Film, type Hit, type ManAt } from './film';

const SIDES: readonly Side[] = ['left', 'right'];
/** Room over the heads of whoever stands furthest back, and under the feet of the nearest. */
const ABOVE = 90, BELOW = 14;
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
      const on = manAt(f, f.mid.findIndex((k) => k.who.id === x.blow.on), x.at);
      this.bits.sparks(on.x + facing(on.man.side) * 10, on.y - 30, x.blow.floored ? 14 : 6);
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

  /** The portrait strip follows the same blows and recoveries as the field. */
  wind(i: number): number {
    if (this.film) return manAt(this.film, i, this.t).wind;
    const man = this.melee!.men[i]!;
    return man.wind / man.full;
  }

  private art(id: string, side: Side, state: State, frame: number, jolted = false): HTMLCanvasElement {
    return this.frames.get(`${id}-${state}-${frame}-${jolted}`, () => figureFrame(this.figures[id]!, { house: this.houses[side], state, frame, mode: 'foot', jolted }));
  }
  private archer(id: string, side: Side, bow: NonNullable<ManAt['bow']>): HTMLCanvasElement {
    const key = `${id}-bow-${bow.aim}-${bow.action}-${bow.draw}`;
    return this.frames.get(key, () => archerFrame(this.figures[id]!, { house: this.houses[side], ...bow }));
  }
  private fallen(id: string, side: Side, frame: number): HTMLCanvasElement {
    return this.frames.get(`${id}-fall-${frame}`, () => fallFrame(this.figures[id]!, this.houses[side], frame));
  }

  private people(): ManAt[] {
    const m = this.melee, f = this.film;
    if (!m) return [];
    const ms = this.still && !f ? 0 : this.t;
    return m.men.map((k, i) => {
      if (!f) return waitingAt(m, i, ms, this.hiding && k.side === 'right' ? { x: 98 + (i - TEAM) * 39, y: (i % 2 ? 38 : -14) + (i - TEAM) * 6 } : undefined);
      const fighter = manAt(f, i, this.t);
      if (!this.still) return fighter;
      // Calm mode cuts between still stances at the same hit and rise times.
      const resting = waitingAt(m, i, 0, spotFor(f.mid, f.mid[i]!));
      return { ...resting, frame: 0, wind: fighter.wind, down: fighter.down ? { height: 12, frame: 6 } : null };
    });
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

    const people = this.people();
    // Paint fallen figures first. Keep the fighters in contact above those waiting to swing.
    const depth = (k: ManAt): number => k.down ? -200 : k.y + (k.jolted || (k.state === 'slash' && k.frame === 4) ? 150 : 0);
    for (const side of SIDES) this.banner(ctx, side, ox, oy);
    for (const k of people.sort((a, b) => depth(a) - depth(b))) this.person(ctx, k, ox, oy);
    this.bits.draw(ctx, ox, oy, ['dust', 'spark', 'confetti']);
    if (f && !this.still) for (const hit of f.hits) {
      const since = this.t - hit.at;
      if (!hit.late && hit.blow.landed && since >= 0 && since < 100) {
        const target = people.find((k) => k.man.who.id === hit.blow.on)!;
        const x = Math.round(ox + target.x + facing(target.man.side) * 10), y = Math.round(oy + target.y - 30);
        const r = Math.ceil((hit.blow.floored ? 10 : 7) * (1 - since / 100));
        ctx.fillStyle = css(GOLD[3]);
        ctx.fillRect(x - r, y - 1, 2 * r + 1, 3); ctx.fillRect(x - 1, y - r, 3, 2 * r + 1);
        ctx.fillStyle = '#fffaf0'; ctx.fillRect(x - 2, y - 2, 5, 5);
      }
      if (hit.blow.kind === 'arrow' && this.t >= hit.at - FLIGHT && this.t < hit.at) this.arrow(ctx, f, hit, ox, oy);
    }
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
    if (f) for (const o of shoutoutsAt(f, this.t)) {
      const k = people.find((person) => person.man.who.id === o.id)!;
      const [x, y] = at(k.x, k.y - (k.down ? 52 : 70) - (this.still ? 0 : o.age * 10));
      out.globalAlpha = Math.min(1, (1 - o.age) * 3);
      word(o.text, x, Math.max(y, (this.top + 48) * s), o.loud ? 23 : 17, o.loud ? '#ffe28a' : '#e6ebf7');
    }
    out.globalAlpha = 1;
  }

  private person(ctx: CanvasRenderingContext2D, k: ManAt, ox: number, oy: number): void {
    const x = Math.round(ox + k.x), y = Math.round(oy + k.y), { id } = k.man.who, side = k.man.side, half = k.down ? 24 : 15;
    ctx.fillStyle = 'rgba(48, 34, 30, 0.32)'; ctx.fillRect(x - half, y - 1, half * 2, 4); ctx.fillRect(x - half + 3, y - 2, half * 2 - 6, 6);
    const art = k.down ? this.fallen(id, side, k.down.frame) : k.bow ? this.archer(id, side, k.bow) : this.art(id, side, k.state, k.frame, k.jolted);
    const at = k.down ? FALL_SIZE : k.bow ? ARCHER_SIZE : SIZES.foot, foot = k.down ? y - Math.round(k.down.height) : y;
    if (k.dir > 0) { ctx.drawImage(art, x - at.x, foot - at.y); return; }
    ctx.save(); ctx.translate(x, 0); ctx.scale(-1, 1); ctx.drawImage(art, -at.x, foot - at.y); ctx.restore();
  }

  /** How much fight is left, over their head. */
  private bar(ctx: CanvasRenderingContext2D, k: ManAt, ox: number, oy: number): void {
    const foot = Math.round(oy + k.y), x = Math.round(ox + k.x) - 13, y = foot - 67, full = 24, left = Math.max(1, Math.round(full * k.wind));
    // Draw markers last so even two green houses keep their cream and red.
    ctx.fillStyle = MARK[k.man.side]; ctx.fillRect(x + 1, foot + 4, 24, 2);
    ctx.fillRect(x - 2, foot + 1, 3, 3); ctx.fillRect(x + 25, foot + 1, 3, 3);
    ctx.fillStyle = '#141a2c'; ctx.fillRect(x, y, full + 2, 5);
    ctx.fillStyle = k.wind > 0.5 ? '#8fdc6a' : k.wind > 0.25 ? '#f4c653' : '#ff7d5c'; ctx.fillRect(x + 1, y + 1, left, 3);
  }

  private banner(ctx: CanvasRenderingContext2D, side: Side, ox: number, oy: number): void {
    const f = this.film, puller: Side = side === 'left' ? 'right' : 'left', pull = f ? pullAt(f, puller, this.still ? (this.t < f.swingFrom ? 0 : f.length) : this.t) : (this.melee?.pull[puller] ?? 0);
    const c = livery(this.houses[side]), dir = facing(side), taken = pull >= 0.999, tug = !this.still && f && pull > 0.02 && !taken && f.after.pull[puller] > f.before.pull[puller] ? Math.round(Math.sin(this.t / 55)) : 0;
    const x = Math.round(ox - dir * POLE.x) + tug, y = Math.round(oy + POLE.y - pull * 16 - (taken ? 26 : 0)), box = (color: number, bx: number, by: number, w: number, h: number): void => { ctx.fillStyle = css(color); ctx.fillRect(x + bx, y + by, w, h); };
    ctx.fillStyle = 'rgba(48, 34, 30, 0.35)'; ctx.fillRect(Math.round(ox - dir * POLE.x) - 9, Math.round(oy + POLE.y) - 1, 18, 4);
    box(WOOD[0], -2, -88, 5, 90); box(WOOD[3], -1, -88, 2, 90); box(GOLD[3], -3, -93, 7, 6); box(GOLD[4], -1, -92, 2, 2);
    const wave = this.still ? 0 : Math.floor(this.t / 260) % 2, from = dir > 0 ? 3 : -31;
    box(c.cloth[1], from, -84 + wave, 28, 34); box(c.cloth[2], from + 1, -83 + wave, 26, 31); box(c.trim[3], from + 12, -80 + wave, 4, 25); box(c.trim[3], from + 4, -72 + wave, 20, 4); box(c.trim[2], from, -50 + wave, 28, 2);
  }

  private arrow(ctx: CanvasRenderingContext2D, film: Film, hit: Hit, ox: number, oy: number): void {
    const id = hit.blow.by, shooter = manAt(film, film.mid.findIndex((k) => k.who.id === id), hit.at - FLIGHT);
    const { tip } = bowPose(this.figures[id]!, { house: this.houses[shooter.man.side], ...shooter.bow! });
    const arrow = arrowAt(film, hit, this.t, tip)!;
    const angle = Math.round(arrow.angle * 180 / Math.PI);
    ctx.save(); ctx.translate(Math.round(ox + arrow.x), Math.round(oy + arrow.y));
    ctx.scale(arrow.dir, 1);
    ctx.drawImage(this.frames.get(`arrow-${angle}`, () => arrowArt(angle)), -ARROW_RADIUS, -ARROW_RADIUS);
    ctx.restore();
  }
}
