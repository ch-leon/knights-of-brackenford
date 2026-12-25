// src/knights/siege/screen/scene.ts — puts a siege on one canvas: the field, a castle made of planks, ten
// knights, a log and a good deal of cabbage. All of it is always in shot, so nothing happens off screen.
import { ARCHER_SIZE, archerFrame, FALL_SIZE, fallFrame, figureFrame, livery, SIZES, type Figure, type HouseId, type State } from '../../../art/knights';
import { ARROW_RADIUS, arrowArt } from '../../../art/knights/archer';
import { CREAM, GOLD, WOOD } from '../../../art/knights/palette';
import { makeRng } from '../../../utils/rng';
import { Backdrop, css } from '../../joust/backdrop';
import { FrameCache } from '../../joust/canvas';
import { fieldOf } from '../../joust/fields';
import { Particles } from '../../joust/particles';
import type { Camp, Missile, Siege } from '..';
import { CASTLE as C, FIELD, filmFor, flagAt, flyingAt, gateAt, LADDER, ladderTilt, manAt, POLE, RAM, ramAt, rungAt, shoutoutsAt, spotFor, waitingAt, type Film, type Flying, type ManAt, type Work } from './film';
import { AIM, flight, kitchenHand, workArt } from './poses';

type Ctx = CanvasRenderingContext2D;
/** Room over whoever is up on the wall, with the caller's line above them. */
const ABOVE = 109, BELOW = 11, STANDS = FIELD.back + 10;
const MARK: Readonly<Record<Camp, string>> = { storm: '#fffaf0', hold: '#e8483a' };
const STONE = ['#8d93a3', '#a4aab8', '#767c8d'] as const, MORTAR = '#666b7b', PLANK = css(WOOD[2]), DARK = css(WOOD[0]);
const SPLAT: Readonly<Record<Missile, readonly string[]>> = { cabbage: ['#8fce5a', '#5c9c3a', '#c9eaa0'], porridge: ['#f2e6c8', '#d8c49a', '#fffaf0'], turnip: ['#b06ac0', '#f6eefa', '#6aa84a'], cushion: ['#ffffff', '#f3efe6', '#e58fb0'], boot: ['#6b4630', '#8a5f42', '#3a2219'] };

const sheet = (w: number, h: number, paint: (box: (color: string, x: number, y: number, w: number, h: number) => void, ctx: Ctx) => void): HTMLCanvasElement => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  paint((color, x, y, bw, bh) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(bw), Math.round(bh)); }, ctx);
  return c;
};
function turf(): HTMLCanvasElement {
  const w = 1300, h = 400, rng = makeRng(43);
  return sheet(w, h, (box) => {
    for (let x = 0; x < w; x += 50) box((x / 50) % 2 ? '#63b041' : '#6bbd45', x, 0, 50, h);
    // Worn bare up to the gate, and in the yard behind it.
    for (let i = 0; i < 900; i++) { const x = w / 2 - 200 + rng.next() * 460, y = 68 + (rng.next() - 0.5) * 46; box(rng.pick(['#c9a96c', '#b8975e', '#dcbf86']), x, y, rng.int(3, 12), rng.int(1, 3)); }
    for (let i = 0; i < 800; i++) box(rng.pick(['#57a038', '#7dcb55']), rng.int(0, w), rng.int(0, h), rng.int(1, 3), 1);
    // Shavings: they only finished it this morning.
    for (let i = 0; i < 90; i++) box(rng.pick([css(WOOD[4]), css(WOOD[3])]), w / 2 + 10 + rng.next() * 270, 20 + rng.next() * 100, 3, 1);
  });
}

/** Planks painted to look like stone, by somebody who had seen some once. `(0, 0)` is the top left. */
function masonry(box: (color: string, x: number, y: number, w: number, h: number) => void, x: number, y: number, w: number, h: number, seed: number): void {
  const rng = makeRng(seed);
  box(MORTAR, x, y, w, h);
  for (let row = 0; row * 9 < h; row++) for (let at = row % 2 ? -8 : 0; at < w; at += 17) {
    const left = Math.max(0, at), right = Math.min(w, at + 16), tall = Math.min(8, h - row * 9);
    if (right <= left) continue;
    // Here and there the paint has come off, or they ran out.
    const bare = rng.next() < 0.13;
    box(bare ? PLANK : rng.pick(STONE), x + left, y + row * 9, right - left, tall);
    if (bare) box(css(WOOD[3]), x + left, y + row * 9, right - left, 1);
  }
}

const YARD_WALL = { w: 178, h: 74 } as const;
/** The back of the yard: a painted fence with battlements, propped up. */
const backWall = (): HTMLCanvasElement => sheet(YARD_WALL.w, YARD_WALL.h, (box) => {
  for (let x = 0; x < YARD_WALL.w; x += 22) masonry(box, x, 0, 13, 14, x + 5);
  masonry(box, 0, 12, YARD_WALL.w, YARD_WALL.h - 12, 8);
  for (const x of [3, 86, YARD_WALL.w - 7]) { box(DARK, x, 14, 4, 60); box(css(WOOD[3]), x + 1, 14, 1, 60); }
  // An arrow slit. The one beside it is only painted on, and dripping.
  box('#1b1a28', 44, 28, 4, 18); box('#1b1a28', 40, 34, 12, 4); box('#3a3c50', 126, 28, 4, 18); box('#3a3c50', 122, 34, 12, 4); box('#3a3c50', 127, 46, 1, 9);
});
const DECK = { w: C.right - C.left + 14, h: C.front - C.back + 14 } as const;
/** Everything of the platform that is behind whoever stands on it: the back, the floor and the beam in front. */
const platform = (): HTMLCanvasElement => sheet(DECK.w, C.tall + DECK.h, (box, ctx) => {
  const w = C.right - C.left, deep = C.front - C.back;
  // Under the deck, where it is dark and full of carpentry.
  box('#33211c', 12, 20, w, C.tall + 6); for (let x = 16; x < w + 8; x += 9) box(x % 2 ? '#40291f' : '#3a251d', x, 20, 8, C.tall + 6);
  ctx.strokeStyle = css(WOOD[1]); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(16, C.tall + 24); ctx.lineTo(w + 8, 40); ctx.moveTo(16, 40); ctx.lineTo(w + 8, C.tall + 24); ctx.stroke();
  // The floor, seen from above and to one side.
  for (let y = 0; y < deep; y++) { const lean = Math.round(12 * (1 - y / deep)); box(y % 8 === 7 ? css(WOOD[1]) : y % 8 === 0 ? css(WOOD[4]) : css(WOOD[3]), lean > 12 ? 12 : 12 - lean, y, w + lean, 1); }
  for (let x = 0; x < w; x += 22) masonry(box, x + 2, -4, 13, 12, x);
  masonry(box, 12, deep, w, 12, 3); box(css(WOOD[4]), 12, deep - 1, w, 2); box(DARK, 12, deep + 12, w, 2);
});

export class SiegeScene {
  private readonly frames = new FrameCache(520);
  private readonly yard = new Backdrop();
  private readonly turf = turf();
  private readonly behind = backWall();
  private readonly deck = platform();
  private readonly bits = new Particles();
  private readonly world = document.createElement('canvas');
  private queue: (() => void)[] = [];
  private figures: Readonly<Record<string, Figure>> = {};
  private houses: Readonly<Record<Camp, HouseId>> = { storm: 'lastlight-teal', hold: 'dragon' };
  private siege: Siege | null = null;
  private film: Film | null = null;
  /** Rivals keep where they will be to themselves until the horn. */
  private hiding = true;
  private chosen: string | null = null;
  private t = 0; private struck = 0; private knocked = 0; private steps = 0; private party = 0;
  private w = 1; private h = 1; private top = 0; private foot = 1;

  constructor(readonly canvas: HTMLCanvasElement, private readonly still: boolean) {}

  dress(s: Siege, figures: Readonly<Record<string, Figure>>): void {
    const of = (camp: Camp): HouseId => s.men.find((k) => k.camp === camp)!.who.house as HouseId;
    this.figures = figures; this.houses = { storm: of('storm'), hold: of('hold') };
    this.frames.clear(); this.yard.dress(this.houses.storm, this.houses.hold, fieldOf('melee').side);
  }
  get waiting(): boolean { return this.film === null; }
  get done(): boolean { return this.film !== null && this.t >= this.film.length; }
  get told(): boolean { return this.film === null || this.t >= this.film.toldAt; }

  resize(w: number, h: number, top: number, foot: number, dpr: number): void {
    const density = Math.min(dpr, 2);
    this.w = w; this.h = h; this.top = top; this.foot = foot;
    this.canvas.width = Math.max(1, Math.round(w * density)); this.canvas.height = Math.max(1, Math.round(h * density));
  }
  /** Everyone waiting. While `hiding`, the rivals are nowhere to be seen, and `chosen` is whose job is being picked. */
  ready(s: Siege, hiding: boolean, chosen: string | null = null): void {
    const fresh = this.siege?.seed !== s.seed || this.film !== null || this.queue.length === 0;
    this.siege = s; this.film = null; this.hiding = hiding; this.chosen = chosen; this.t = fresh ? 0 : this.t; this.bits.reset(s.seed);
    // Paint what the fight will need a few frames at a time while the player is choosing.
    this.queue = [];
    for (const state of ['idle', 'walk', 'slash', 'cheer'] as const) for (let f = 0; f < 8; f++) for (const k of s.men) this.queue.push(() => this.art(k.who.id, k.camp, state, f));
    for (let f = 1; f < 10; f++) for (const k of s.men) this.queue.push(() => this.fallen(k.who.id, k.camp, f));
  }
  play(before: Siege, after: Siege): void { this.siege = after; this.film = filmFor(before, after); this.hiding = false; this.chosen = null; this.t = 0; this.struck = 0; this.knocked = 0; }

  tick(ms: number): void {
    const until = performance.now() + 5;
    while (this.queue.length && performance.now() < until) this.queue.shift()!();
    this.t += ms;
    const f = this.film;
    if (this.still || !f) { this.bits.tick(ms); return; }
    const hits = [...f.hits].sort((a, b) => a.at - b.at);
    for (; this.struck < hits.length && this.t >= hits[this.struck]!.at; this.struck++) {
      const x = hits[this.struck]!;
      if (!x.blow.landed || x.late) continue;
      const on = manAt(f, f.mid.findIndex((k) => k.who.id === x.blow.on), x.at), y = on.y - on.h;
      if (x.missile) this.bits.splinters(on.x, y - 34, -1, SPLAT[x.missile], 9, y); else this.bits.sparks(on.x, y - 34, x.blow.floored ? 14 : 6);
      if (x.blow.floored && !on.h) for (let i = 0; i < 7; i++) this.bits.dust(on.x, y + 3, i % 2 ? 1 : -1, 1.1);
    }
    for (; this.knocked < f.knocks.length && this.t >= f.knocks[this.knocked]!; this.knocked++) {
      const end = f.beat.broke && this.knocked === f.knocks.length - 1;
      this.bits.splinters(C.left - 4, RAM.y - RAM.height, end ? 1 : -1, [css(WOOD[2]), css(WOOD[3]), css(WOOD[4])], end ? 34 : 8, RAM.y + 4);
      if (end) for (let i = 0; i < 12; i++) this.bits.dust(C.left + 14, RAM.y + 6, i % 2 ? 1 : -1, 1.6);
    }
    this.steps += ms;
    if (this.steps > 70) {
      this.steps = 0;
      f.after.men.forEach((_, i) => { const k = manAt(f, i, this.t); if (k.running && !k.h) this.bits.dust(k.x - k.dir * 8, k.y + 1, k.dir, 0.6); });
    }
    if (f.after.verdict && this.t > f.length - 900 && this.t < f.length + 6000) {
      this.party += ms;
      const c = livery(this.houses[f.after.verdict.winner]);
      while (this.party > 40) { this.party -= 40; this.bits.confetti(0, -140, FIELD.half * 2, [css(c.cloth[2]), css(c.cloth[3]), css(c.trim[3]), css(CREAM[3])], 40); }
    }
    this.bits.tick(ms);
  }

  private art(id: string, camp: Camp, state: State, frame: number): HTMLCanvasElement {
    return this.frames.get(`${id}-${state}-${frame}`, () => figureFrame(this.figures[id]!, { house: this.houses[camp], state, frame, mode: 'foot' }));
  }
  private fallen(id: string, camp: Camp, frame: number): HTMLCanvasElement {
    return this.frames.get(`${id}-fall-${frame}`, () => fallFrame(this.figures[id]!, this.houses[camp], frame));
  }
  private archer(id: string, camp: Camp, { draw, nocked }: NonNullable<ManAt['bow']>): HTMLCanvasElement {
    return this.frames.get(`${id}-bow-${draw}-${nocked}`, () => archerFrame(this.figures[id]!, { house: this.houses[camp], draw, nocked, aim: AIM, action: nocked ? 'draw' : 'loose' }));
  }

  private working(id: string, camp: Camp, work: Work): HTMLCanvasElement {
    const pose = work.kind === 'climb' ? { ...work, rung: Math.round(work.rung * 4) / 4 } : work;
    return this.frames.get(`${id}-work-${JSON.stringify(pose)}`, () => workArt(this.figures[id]!, this.houses[camp], pose));
  }

  private people(): ManAt[] {
    const s = this.siege, f = this.film, ms = this.still && !f ? 0 : this.t;
    if (!s) return [];
    return s.men.map((_, i) => (f ? manAt(f, i, this.t) : waitingAt(s, i, ms))).filter((k) => !this.hiding || k.man.camp === 'storm');
  }

  draw(): void {
    const out = this.canvas.getContext('2d'), ctx = this.world.getContext('2d'), s = this.siege, f = this.film;
    if (!out || !ctx || !s) return;
    const tall = ABOVE + FIELD.front - FIELD.back + BELOW, zoom = Math.min(this.w / (FIELD.half * 2), Math.max(60, this.foot - this.top) / tall);
    const w = Math.ceil(this.w / zoom) + 2, h = Math.ceil(this.h / zoom) + 2;
    if (this.world.width < w || this.world.height < h) { this.world.width = Math.max(w, this.world.width); this.world.height = Math.max(h, this.world.height); }
    ctx.imageSmoothingEnabled = false;
    const wantX = this.w / zoom / 2, wantY = this.foot / zoom - FIELD.front - BELOW, ox = Math.ceil(wantX), oy = Math.ceil(wantY), busy = f !== null && !this.still && this.t > f.swingFrom;
    this.yard.behind(ctx, w, h, ox, oy + STANDS, 0, !this.still && Math.floor(this.t / (busy ? 190 : 620)) % 2 ? 1 : 0);
    ctx.drawImage(this.turf, ox - this.turf.width / 2, oy + FIELD.back - 12);
    const gate = f ? gateAt(f, this.t) : s.gate, flag = f ? flagAt(f, this.t) : s.flag, slid = f ? ramAt(f, this.t) : 0;

    const knock = f?.knocks.filter((k) => k <= this.t).pop();
    const age = knock === undefined ? Infinity : this.t - knock;
    const recoil = !this.still && age < 160 ? Math.sin(age * Math.PI / 160) * 3 : 0;
    const people = this.people();
    const depth = (k: ManAt): number => {
      if (k.work?.kind === 'climb' || (k.h > 0 && k.down && k.x <= C.left)) return LADDER.y + 1;
      if (k.h > 0 && k.x > C.left) return C.back + 1 + (k.y - C.back) / 100;
      return k.y - (k.down ? 6 : 0);
    };
    const draws = people.map((k) => ({ y: depth(k), draw: () => this.person(ctx, k, ox, oy) }));
    draws.push(
      { y: FIELD.back - 1, draw: () => { ctx.fillStyle = 'rgba(48, 34, 30, 0.3)'; ctx.fillRect(ox + C.right - 6, oy + FIELD.back + 4, YARD_WALL.w, 5); ctx.drawImage(this.behind, ox + C.right - 6, oy + FIELD.back + 6 - YARD_WALL.h); } },
      { y: C.back, draw: () => ctx.drawImage(this.deck, ox + C.left - 12, oy + C.back - C.tall) },
      { y: RAM.y - 2, draw: () => this.gate(ctx, ox + recoil, oy, gate) },
      { y: RAM.y, draw: () => { if (s.men.some((k) => k.camp === 'storm' && k.job === 'ram')) this.ram(ctx, ox + slid, oy); } },
      { y: C.front + 1, draw: () => this.legs(ctx, ox, oy) },
      { y: RAM.y - 1, draw: () => this.ladder(ctx, ox, oy, f && !this.still ? ladderTilt(f, this.t) : 0) },
      { y: POLE.y, draw: () => this.pole(ctx, ox, oy, flag) },
      { y: -48, draw: () => this.hurdle(ctx, ox, oy) },
      { y: 30, draw: () => this.bucket(ctx, ox, oy) },
    );
    for (const d of draws.sort((a, b) => a.y - b.y)) d.draw();
    this.bits.draw(ctx, ox, oy, ['dust', 'splinter', 'spark', 'confetti']);
    // Whoever got it down waves it about.
    const thief = flag >= 0.999 && people.find((k) => k.man.at === 'pole' && !k.down);
    if (thief) this.prize(ctx, Math.round(ox + thief.x) + 10, Math.round(oy + thief.y) - 40);
    for (const k of people) if (!k.down) this.bar(ctx, k, ox, oy);
    if (!this.hiding && gate < 1) this.meter(ctx, ox + C.left - 79, oy - 97, 34, 1 - gate, '#e0b67a');

    // A passing missile stays readable against the gate, the climbers and the wind bars.
    if (f) for (const x of flyingAt(f, this.t)) this.flying(ctx, x, ox, oy);

    out.imageSmoothingEnabled = false;
    out.drawImage(this.world, ox - wantX, oy - wantY, this.w / zoom, this.h / zoom, 0, 0, this.canvas.width, this.canvas.height);
    // Words go on at full resolution, so they stay sharp.
    const d = this.canvas.width / this.w, at = (x: number, y: number): [number, number] => [(x + wantX) * zoom * d, (y + wantY) * zoom * d];
    const word = (text: string, x: number, y: number, size: number, color: string): void => {
      out.font = `400 ${Math.round(size * d)}px "Jersey 10", "Inter", sans-serif`; out.textAlign = 'center'; out.lineJoin = 'round';
      out.lineWidth = 4 * d; out.strokeStyle = '#141a2c'; out.strokeText(text, x, y); out.fillStyle = color; out.fillText(text, x, y);
    };
    if (!f) for (const k of people) if (k.man.camp === 'storm') { const mine = k.man.who.id === this.chosen, [x, y] = at(k.x, k.y - 68); word(k.man.who.name, x, y, mine ? 20 : 15, mine ? '#ffe28a' : '#fffaf0'); }
    if (!this.hiding && gate < 1) { const [x, y] = at(C.left - 62, -100); word('Gate', x, y, 15, '#fffaf0'); }
    if (f) for (const o of shoutoutsAt(f, this.t)) { const [x, y] = at(o.x, o.y - o.h - 66 - (this.still ? 0 : o.age * 14)); out.globalAlpha = Math.min(1, (1 - o.age) * 3); word(o.text, x, y, o.loud ? 23 : 17, o.loud ? '#ffe28a' : '#e6ebf7'); }
    out.globalAlpha = 1;
  }

  private person(ctx: Ctx, k: ManAt, ox: number, oy: number): void {
    const x = Math.round(ox + k.x), y = Math.round(oy + k.y - k.h), { id } = k.man.who, { camp } = k.man, half = k.down ? 24 : 15, climbing = k.h > 0 && k.h < C.tall;
    if (!climbing) {
      ctx.fillStyle = 'rgba(48, 34, 30, 0.32)'; ctx.fillRect(x - half, y - 1, half * 2, 4); ctx.fillRect(x - half + 3, y - 2, half * 2 - 6, 6);
      if (!k.down) { ctx.fillStyle = id === this.chosen ? '#ffe28a' : MARK[camp]; ctx.fillRect(x - half + 3, y + 4, half * 2 - 6, 2); ctx.fillRect(x - half, y + 1, 3, 3); ctx.fillRect(x + half - 3, y + 1, 3, 3); }
    }
    const art = k.down ? this.fallen(id, camp, k.down.frame) : k.bow ? this.archer(id, camp, k.bow) : k.work ? this.working(id, camp, k.work) : this.art(id, camp, k.state, k.frame), at = k.down ? FALL_SIZE : k.bow ? ARCHER_SIZE : SIZES.foot, foot = k.down ? y - Math.round(k.down.height) : y;
    if (k.dir > 0) { ctx.drawImage(art, x - at.x, foot - at.y); return; }
    ctx.save(); ctx.translate(x, 0); ctx.scale(-1, 1); ctx.drawImage(art, -at.x, foot - at.y); ctx.restore();
    if (k.work?.kind === 'throw' && k.work.held) {
      const [dx, dy] = kitchenHand(k.work.frame);
      this.vegetable(ctx, k.work.held, x - dx, y + dy, 0);
    }
  }
  private meter(ctx: Ctx, x: number, y: number, full: number, share: number, color: string): void {
    ctx.fillStyle = '#141a2c'; ctx.fillRect(Math.round(x), Math.round(y), full + 2, 5);
    ctx.fillStyle = color; ctx.fillRect(Math.round(x) + 1, Math.round(y) + 1, Math.max(1, Math.round(full * share)), 3);
  }
  private bar(ctx: Ctx, k: ManAt, ox: number, oy: number): void {
    this.meter(ctx, ox + k.x - 13, oy + k.y - k.h - 67, 24, k.wind, k.wind > 0.5 ? '#8fdc6a' : k.wind > 0.25 ? '#f4c653' : '#ff7d5c');
  }

  /** The gate slants back under the deck. Once it is in, it is a pile. */
  private gate(ctx: Ctx, ox: number, oy: number, gone: number): void {
    const box = (color: string, x: number, y: number, w: number, h: number): void => { ctx.fillStyle = color; ctx.fillRect(Math.round(ox + x), Math.round(oy + y), w, h); };
    if (gone >= 1) { for (const [x, y, w] of [[30, 12, 46], [36, 17, 52], [28, 21, 40]] as const) { box(css(WOOD[1]), x, y, w, 5); box(css(WOOD[3]), x, y, w, 2); } return; }
    // Leave enough of the front planks exposed beside the ladder to read
    // the buckling iron bands and the splits on a phone.
    const deep = C.front - C.back, lean = 34, high = 53, bulge = Math.round(gone * 7);
    for (let i = 0; i < lean; i++) {
      const y = C.back + (i / lean) * deep, x = C.left - 12 + i;
      const bow = Math.round(bulge * Math.sin(i * Math.PI / lean));
      box(i % 6 === 5 ? DARK : css(WOOD[i % 6 === 0 ? 4 : 3]), x + bow, y - high, 1, high + 4);
      for (const band of [14, 42]) {
        box('#272736', x + bow, y - band, 1, 6);
        box('#687081', x + bow, y - band + 1, 1, 3);
        if (i % 6 === 2) box('#fff1bf', x + bow, y - band + 2, 1, 1);
      }
    }
    for (let n = 0; n < Math.floor(gone * 6); n++) {
      const x = C.left + bulge + 5 + n * 2, y = -32 + n * 6;
      box('#1b1a28', x, y, 3, 7); box(css(WOOD[4]), x + 3, y, 1, 6);
    }
  }
  private legs(ctx: Ctx, ox: number, oy: number): void {
    for (const x of [C.left - 1, C.right - 5]) { ctx.fillStyle = css(WOOD[1]); ctx.fillRect(ox + x, oy + C.front - C.tall + 12, 6, C.tall - 11); ctx.fillStyle = css(WOOD[3]); ctx.fillRect(ox + x + 1, oy + C.front - C.tall + 12, 2, C.tall - 11); }
    // Left on the edge by whoever was painting it.
    const x = ox + C.left + 62, y = oy + C.front - C.tall - 1; ctx.fillStyle = '#5b6072'; ctx.fillRect(x, y - 8, 9, 8); ctx.fillStyle = STONE[1]; ctx.fillRect(x, y - 8, 9, 2); ctx.fillRect(x + 2, y - 2, 2, 9); ctx.fillStyle = css(WOOD[3]); ctx.fillRect(x + 6, y - 14, 2, 7);
  }
  private ram(ctx: Ctx, ox: number, oy: number): void {
    const x = Math.round(ox + RAM.x), y = Math.round(oy + RAM.y - RAM.height), box = (color: string, bx: number, by: number, w: number, h: number): void => { ctx.fillStyle = color; ctx.fillRect(x + bx, y + by, w, h); };
    ctx.fillStyle = 'rgba(48, 34, 30, 0.3)'; ctx.fillRect(x - RAM.long, Math.round(oy + RAM.y) + 1, RAM.long, 4);
    box(css(WOOD[0]), -RAM.long, 0, RAM.long - 8, 12); box(css(WOOD[2]), -RAM.long, 1, RAM.long - 8, 9); box(css(WOOD[3]), -RAM.long, 2, RAM.long - 8, 3);
    box(css(WOOD[4]), -RAM.long, 1, 4, 9); for (const at of [-70, -44, -22]) { box(css(CREAM[1]), at, -1, 4, 14); box(css(CREAM[2]), at, -1, 2, 14); }
    // Short carrying loops on the far side reach up to the crew's hands.
    for (const k of this.siege!.men) {
      if (k.camp !== 'storm' || k.job !== 'ram') continue;
      const at = spotFor(this.siege!.men, { ...k, at: 'door' });
      if (at.y >= RAM.y) continue;
      const grip = at.x - RAM.x - 4;
      box(DARK, grip - 1, -5, 15, 2); box(css(WOOD[4]), grip, -5, 13, 1);
      for (const bx of [grip - 1, grip + 12]) box(css(WOOD[1]), bx, -4, 2, 8);
    }
    // It is a ram, so it has a ram on it.
    box('#d9cdb4', -14, -3, 14, 17); box('#f3ead6', -13, -4, 11, 15); box('#c9b795', -4, 3, 7, 9); box('#1b1a28', -5, 2, 2, 3); box('#1b1a28', 1, 8, 1, 2);
    box(css(GOLD[1]), -14, -5, 9, 9); box(css(GOLD[2]), -13, -4, 7, 7); box(css(GOLD[0]), -11, -2, 3, 3); box(css(GOLD[2]), -7, 2, 4, 4);
  }
  private ladder(ctx: Ctx, ox: number, oy: number, tilt: number): void {
    ctx.save();
    ctx.translate(ox + LADDER.x, oy + LADDER.y);
    ctx.rotate(tilt);
    ctx.translate(-ox - LADDER.x, -oy - LADDER.y);
    const foot: [number, number] = [LADDER.x, LADDER.y], top: [number, number] = [LADDER.top + 2, C.front - C.tall - 12], n = LADDER.rungs;
    for (let i = 0; i <= n * 6; i++) {
      const p = i / (n * 6), x = Math.round(ox + foot[0] + (top[0] - foot[0]) * p), y = Math.round(oy + foot[1] + (top[1] - foot[1]) * p);
      ctx.fillStyle = css(WOOD[1]); ctx.fillRect(x - 7, y, 3, 3); ctx.fillRect(x + 6, y + 2, 3, 3);
      if (i % 6 === 3) {
        const rung = rungAt(Math.floor(i / 6)), rx = Math.round(ox + rung.x), ry = Math.round(oy + rung.y);
        ctx.fillStyle = DARK; ctx.fillRect(rx - 6, ry, 13, 2);
        ctx.fillStyle = css(WOOD[4]); ctx.fillRect(rx - 6, ry - 1, 13, 2);
      }
    }
    ctx.restore();
  }
  private pole(ctx: Ctx, ox: number, oy: number, gone: number): void {
    const x = Math.round(ox + POLE.x), y = Math.round(oy + POLE.y), box = (color: string, bx: number, by: number, w: number, h: number): void => { ctx.fillStyle = color; ctx.fillRect(x + bx, y + by, w, h); };
    const c = livery(this.houses.hold), down = Math.round(gone * (POLE.tall - 40)), wave = this.still ? 0 : Math.floor(this.t / 260) % 2;
    ctx.fillStyle = 'rgba(48, 34, 30, 0.35)'; ctx.fillRect(x - 10, y - 1, 20, 5);
    box(css(WOOD[0]), -2, -POLE.tall, 5, POLE.tall + 2); box(css(WOOD[3]), -1, -POLE.tall, 2, POLE.tall + 2); box(css(GOLD[3]), -3, -POLE.tall - 5, 7, 6);
    if (gone >= 0.999) return;
    box(css(c.cloth[1]), 3, -POLE.tall + 4 + down + wave, 34, 28); box(css(c.cloth[2]), 3, -POLE.tall + 4 + down + wave, 32, 25); box(css(c.trim[3]), 16, -POLE.tall + 6 + down + wave, 4, 22); box(css(c.trim[3]), 7, -POLE.tall + 14 + down + wave, 24, 4);
  }
  private prize(ctx: Ctx, x: number, y: number): void {
    const c = livery(this.houses.hold), wave = this.still ? 0 : Math.round(Math.sin(this.t / 110) * 2), box = (color: string, bx: number, by: number, w: number, h: number): void => { ctx.fillStyle = color; ctx.fillRect(x + bx, y + by, w, h); };
    box(css(WOOD[3]), 0, -42, 2, 44); box(css(c.cloth[1]), 2, -42 + wave, 34, 24); box(css(c.cloth[2]), 2, -42 + wave, 32, 21); box(css(c.trim[3]), 15, -40 + wave, 4, 18); box(css(c.trim[3]), 6, -33 + wave, 24, 4);
  }
  /** Something for the archers to stand behind. */
  private hurdle(ctx: Ctx, ox: number, oy: number): void {
    const x = Math.round(ox - 190), y = Math.round(oy - 26);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = css(WOOD[i % 2 ? 2 : 3]); ctx.fillRect(x + i, y - 24 + i * 4, 5, 24); }
    ctx.fillStyle = css(WOOD[1]); ctx.fillRect(x + 1, y - 26, 3, 30); ctx.fillRect(x + 6, y - 4, 3, 28);
  }
  private bucket(ctx: Ctx, ox: number, oy: number): void {
    const x = Math.round(ox - 184), y = Math.round(oy + 34), box = (color: string, bx: number, by: number, w: number, h: number): void => { ctx.fillStyle = color; ctx.fillRect(x + bx, y + by, w, h); };
    box(css(WOOD[1]), 0, -13, 16, 14); box(css(WOOD[3]), 1, -13, 13, 13); box('#7cc4ea', 1, -14, 14, 4); box('#c9eaf5', 3, -14, 5, 2); box('#6b626e', 0, -7, 16, 2); box('#f4c653', 9, -18, 7, 5); box('#d79f2c', 9, -14, 7, 1);
  }

  private flying(ctx: Ctx, { hit, p }: Flying, ox: number, oy: number): void {
    const { blow, missile } = hit, camp = missile ? 'hold' : 'storm';
    const at = flight(this.film!, hit, this.figures[blow.by]!, this.houses[camp]);
    const [x, y] = at(p), X = Math.round(ox + x), Y = Math.round(oy + y);
    if (!missile) {
      const [px, py] = at(p - 0.01), angle = Math.round(Math.atan2(y - py, x - px) * 180 / Math.PI);
      const arrow = this.frames.get(`arrow-${angle}`, () => arrowArt(angle));
      ctx.drawImage(arrow, X - ARROW_RADIUS, Y - ARROW_RADIUS);
      return;
    }
    if (!this.still) {
      for (const back of [0.06, 0.12]) if (p > back) {
        const [a, b] = at(p - back);
        ctx.fillStyle = SPLAT[missile][2]!; ctx.fillRect(Math.round(ox + a), Math.round(oy + b), 3, 2);
      }
    }
    this.vegetable(ctx, missile, X, Y, Math.floor(p * 8) % 2);
  }

  private vegetable(ctx: Ctx, missile: Missile, X: number, Y: number, over: number): void {
    const box = (color: string, bx: number, by: number, w: number, h: number): void => { ctx.fillStyle = color; ctx.fillRect(X + bx, Y + by, w, h); };
    const [dark, mid, light] = [SPLAT[missile][1]!, SPLAT[missile][0]!, SPLAT[missile][2]!];
    switch (missile) {
      case 'cabbage': box(dark, -5, -4, 11, 9); box(mid, -4, -5, 9, 9); box(light, -2 + over, -3, 3, 5); break;
      case 'turnip': box('#ffffff', -4, -1, 8, 6); box(SPLAT.turnip[0]!, -4, -4, 8, 4); box('#6aa84a', over ? -2 : 0, -8, 3, 4); break;
      case 'porridge': box(css(WOOD[1]), -5, -5, 10, 11); box(css(WOOD[3]), -4, -5, 7, 10); box(mid, -5, over ? -7 : 5, 10, 3); break;
      case 'cushion': box('#8d2438', -6, -4, 13, 9); box('#c42a5c', -5, -4, 11, 7); box('#f4c653', over ? -7 : 6, -5, 2, 2); break;
      case 'boot': box('#3a2219', -3, -6, 6, 11); box('#6b4630', -2, -6, 4, 9); box('#3a2219', over ? -7 : -3, 2, 10, 4); break;
    }
  }
}
