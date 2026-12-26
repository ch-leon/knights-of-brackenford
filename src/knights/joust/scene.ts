// src/knights/joust/scene.ts — runs the film and puts it on one canvas, through whichever view
// is chosen: side-on (sideView.ts) or isometric (isoView.ts).
//
// The world is drawn at one pixel per art pixel, then enlarged in a single step, so the camera can
// push in and pull out without ever drawing an art pixel twice.
import { CLIPS, frameCount, livery, type State } from '../../art/knights';
import { JOUST_FALL_FRAMES } from '../../art/knights/fall';
import { HELMET_STEPS } from '../../art/knights/helmet';
import type { CompetitionId } from '../tourney/content';
import { SIDES, type JoustMatch, type Side } from '../../match/joust';
import { css } from './backdrop';
import { flashAt, pageGate } from '../ui/motion';
import { impact, type Contacts } from './impact';
import { IsoView } from './isoView';
import { Particles } from './particles';
import { cheerTime, landingTime, motionTime, riderAt, scriptFor, shakeAt, waiting, type Script } from './script';
import { SideView } from './sideView';
import type { Showing } from './tells';
import { castOf, DEFAULT_VIEW, type Cast, type JoustView, type ViewId, type Worn } from './view';

const WIPE = 230;
/** However tall the window, keep this much width in shot for each pixel of height asked for. */
const SHAPE = 3;
const MAKE: Readonly<Record<ViewId, () => JoustView>> = { side: () => new SideView(), iso: () => new IsoView() };

export class JoustScene {
  private readonly views: Partial<Record<ViewId, JoustView>> = {};
  private view: JoustView;
  private readonly bits = new Particles();
  private readonly world = document.createElement('canvas');
  private cast: Cast | null = null;
  private queue: (() => void)[] = [];
  private script: Script | null = null;
  private t = 0;
  private opening = true;
  private rival: Showing = {};
  private seed = 0;
  private hits: Contacts = {};
  private lit: boolean | null = null;
  private hooves = 0;
  private party = 0;
  private wipe: { at: number; then: (() => void) | null } | null = null;
  private w = 1; private h = 1; private foot = 1; private top = 0; private density = 1;

  constructor(readonly canvas: HTMLCanvasElement, private readonly still: boolean, view: ViewId = DEFAULT_VIEW, private readonly comparing = false) { this.view = this.viewOf(view); }

  /** Film time, and the film. */
  get time(): number { return this.t; }
  get film(): Script | null { return this.script; }
  get looking(): ViewId { return this.view.id; }

  private viewOf(id: ViewId): JoustView { return this.views[id] ??= MAKE[id](); }

  /** Change camera. The film and its clock carry straight on; only loose dust and splinters are dropped. */
  look(id: ViewId): void {
    if (id === this.view.id) return;
    this.view = this.viewOf(id); this.bits.clear(); this.costume();
  }

  /** The riders are framed between `top` and `foot`, so they are always clear of the caller and the buttons. */
  resize(w: number, h: number, top: number, foot: number, dpr: number): void {
    this.w = w; this.h = h; this.top = top; this.foot = foot; this.density = Math.min(dpr, 2);
    const width = Math.max(1, Math.round(w * this.density)), height = Math.max(1, Math.round(h * this.density));
    if (this.canvas.width !== width) this.canvas.width = width;
    if (this.canvas.height !== height) this.canvas.height = height;
  }

  /** Dress the yard and both riders for a match. */
  dress(m: JoustMatch, figures: Cast['figures'], field?: CompetitionId): void {
    const cast = castOf(m, figures, field), was = this.cast;
    // The same two again: keep their pictures.
    if (!was || was.field !== cast.field || SIDES.some((s) => was.figures[s] !== cast.figures[s] || was.houses[s] !== cast.houses[s])) this.cast = cast;
    this.costume();
  }

  private costume(): void {
    if (!this.cast) return;
    this.view.dress(this.cast);
    this.hits = this.script ? this.view.contacts(this.script) : {};
    this.queue = [];
    // A result needs only its final poses. Replay will dress the original pair again.
    if (this.cast.figures.left.look.reaction) return;
    // Paint the frames the match will need a few at a time while the player is choosing.
    const { view } = this;
    const ahead = (state: State, worn: Worn = {}, from = 0, to = frameCount(state)): void => {
      for (let frame = from; frame < to; frame++) for (const side of SIDES) this.queue.push(() => view.rider(side, state, frame, worn));
    };
    ahead('idle');
    // Cache the moving feet as well as the eight body drawings. The opening two
    // holds and the many possible ride-outs can fill in on demand.
    for (let step = 0; step < CLIPS.lanceCharge.travel.mounted; step++) ahead('lanceCharge', { step }, CLIPS.lanceCharge.loopFrom);
    ahead('cheer'); ahead('idle', { snapped: true });
    // The stands on their feet, for a fall on either side. The slowest pictures here, so not left until the horses have set off.
    for (const side of SIDES) this.queue.push(...(view.aftermath?.(side) ?? []));
    if (this.script) this.expectFall(this.script); else this.expectFidget();
  }

  /** Back to both riders waiting, the rival giving away whatever they are giving away. */
  ready(m: JoustMatch, seedBits: number, rival: Showing = {}): void {
    this.script = null; this.hits = {}; this.t = 0; this.opening = m.passes.length === 0; this.rival = rival; this.begin(seedBits);
    this.expectFidget();
  }
  private expectFidget(): void {
    const { view, rival } = this;
    if (rival.fidget || rival.nerves) for (let f = 0; f < frameCount('idle'); f++) this.queue.unshift(() => view.rider('right', 'idle', f, rival));
  }

  /** Film the last pass of `m`. */
  play(m: JoustMatch): void {
    this.script = scriptFor(m, this.still); this.t = 0; this.begin(m.seed + m.passes.length * 101);
    this.hits = this.view.contacts(this.script);
    this.lit = null;
    this.expectFall(this.script);
  }
  private expectFall(s: Script): void {
    const { fallen } = s.pass, { view } = this;
    if (!fallen) return;
    for (let f = 2; f < frameCount('lanceCharge'); f++) this.queue.unshift(() => view.riderless(fallen, 'lanceCharge', f));
    // The first drawings needed come first. Never warm a second figure for a standing rider.
    for (let step = HELMET_STEPS - 1; step >= 0; step--) this.queue.unshift(() => view.helmet(fallen, step * 360 / HELMET_STEPS));
    for (let f = JOUST_FALL_FRAMES - 1; f >= 0; f--) this.queue.unshift(() => view.faller(fallen, f));
    this.queue.unshift(...(view.aftermath?.(fallen) ?? []));
  }
  private begin(seed: number): void { this.seed = seed; this.bits.reset(seed); this.hooves = 0; this.party = 0; }

  /** Cut to `then` behind a sweep of cloth. A plain cut under reduced motion. */
  cut(then: () => void): void {
    if (this.still) { then(); return; }
    this.wipe?.then?.();
    this.wipe = { at: 0, then };
  }
  get cutting(): boolean { return this.wipe?.then != null; }

  /** `ms` is film time (already sped up); `real` is the clock on the wall, for the sweep between passes. */
  tick(ms: number, real: number): void {
    const until = performance.now() + 5;
    while (this.queue.length && performance.now() < until) this.queue.shift()!();
    if (this.wipe) {
      this.wipe.at += real;
      if (this.wipe.then && this.wipe.at >= WIPE) { const { then } = this.wipe; this.wipe.then = null; then(); }
      else if (this.wipe.at >= WIPE * 2) this.wipe = null;
    }
    if (this.comparing && this.script) this.compareAt(this.t + ms);
    else this.advance(ms);
  }

  /** The lab runs loose effects on the same 10 ms boundaries on a slow phone, on replay
   * and when seeking. Riders and camera still follow the exact film clock. */
  private compareAt(to: number): void {
    const step = 10;
    this.t -= this.t % step;
    while (this.t + step <= to) this.advance(step);
    this.t = to;
  }

  /** Rebuild only the picture. No new pass, curtain, sound or sprite warm-up. */
  seek(ms: number): void {
    if (!this.script || this.cutting || !Number.isFinite(ms)) return;
    // Scrubbing backwards could relight a fading flash. Ask the shared wall-clock
    // gate again, even inside the fade. Pausing or switching views at the same
    // time keeps the decision for the current frame.
    if (ms < this.t) this.lit = null;
    this.wipe = null;
    this.begin(this.seed);
    this.t = 0;
    this.compareAt(Math.max(0, Math.min(ms, this.script.length)));
  }

  private advance(ms: number): void {
    const s = this.script, previous = this.t, before = s ? motionTime(s, this.t) : this.t;
    this.t += ms;
    const moved = (s ? motionTime(s, this.t) : this.t) - before;
    if (this.still) return;
    if (s) {
      if (this.cast && previous < s.contact && this.t >= s.contact) impact(this.bits, this.hits, this.cast, 'contact');
      const release = s.contact + s.stop;
      if (this.cast && previous <= release && this.t > release) impact(this.bits, this.hits, this.cast, 'release');
      this.hooves += moved;
      while (this.hooves >= 34) { this.hooves -= 34; for (const side of SIDES) this.kickUp(s, side); }
      if (s.winner && motionTime(s, this.t) > s.contact + 1300) {
        this.party += moved;
        while (this.party >= 45) { this.party -= 45; this.view.party(this.bits, s, this.t, s.winner); }
      }
    }
    this.bits.tick(moved, s ? Math.max(0, this.t - Math.max(previous, s.contact)) : moved);
  }

  private kickUp(s: Script, side: Side): void {
    const r = riderAt(s, side, this.t);
    this.view.kickUp(this.bits, side, r, r.fall?.landed === true && motionTime(s, this.t) - s.contact < 900);
  }

  draw(): void {
    const out = this.canvas.getContext('2d'), ctx = this.world.getContext('2d');
    if (!out || !ctx || !this.cast) return;
    const s = this.script, cam = s ? this.view.shoot(s, this.t) : this.view.shootWaiting(this.t, this.opening, this.still), shake = s ? shakeAt(s, this.t) : { x: 0, y: 0 };
    const zoom = Math.min(Math.max(80, this.foot - this.top) / cam.tall, this.w / (cam.tall * SHAPE));
    // Two spare pixels, so the part-pixel left over from the camera can slide at full resolution.
    const w = Math.ceil(this.w / zoom) + 2, h = Math.ceil(this.h / zoom) + 2;
    // WebKit rounds sampled pixels differently depending on the backing size. In the lab,
    // size from this shot alone in chunks to avoid reallocating each frame of a zoom.
    const width = this.comparing ? Math.ceil(w / 128) * 128 : Math.max(w, this.world.width);
    const height = this.comparing ? Math.ceil(h / 64) * 64 : Math.max(h, this.world.height);
    if (this.world.width !== width) this.world.width = width;
    if (this.world.height !== height) this.world.height = height;
    ctx.imageSmoothingEnabled = false;
    const wantX = this.w / zoom / 2 - cam.x + shake.x, wantY = this.foot / zoom - cam.y + shake.y, ox = Math.ceil(wantX), oy = Math.ceil(wantY);

    const since = s ? this.t - s.contact : -1;
    const lands = s && landingTime(s), waitingForFall = lands !== null && since >= 0 && this.t < lands;
    const roused = s !== null && since > 0 && s.pass.outcome !== 'miss' && (since < 2200 || s.winner !== null);
    const cheer = s ? cheerTime(s, this.t) : -1;
    const beat = waitingForFall || this.still ? 0 : Math.floor(this.t / (roused ? 360 : 620)) % 2;
    const at = (side: Side) => {
      if (!s) return waiting(side, this.still ? 0 : this.t, side === 'right' ? this.rival : {});
      const r = riderAt(s, side, this.t);
      // The script already knows who falls. Keep the impact drawing seated until the hold ends.
      return since >= 0 && since <= s.stop ? { ...r, snapped: false, jolted: false, fall: null } : r;
    };
    const hit = s && s.pass.outcome !== 'miss', glow = hit ? flashAt(since, this.still) : 0;
    if (glow && this.lit === null) this.lit = pageGate(performance.now());
    this.view.paint({ ctx, w, h, ox, oy, shot: cam, hits: this.hits, alpha: this.lit ? glow : 0 }, {
      riders: { left: at('left'), right: at('right') }, cheer, beat: beat ? 1 : 0, bits: this.bits,
      burst: hit && since >= -120 ? { sinceRelease: since - s.stop } : null,
    });
    out.imageSmoothingEnabled = false;
    out.drawImage(this.world, ox - wantX, oy - wantY, this.w / zoom, this.h / zoom, 0, 0, this.canvas.width, this.canvas.height);
    this.sweep(out);
  }

  private sweep(out: CanvasRenderingContext2D): void {
    if (!this.wipe || !this.cast) return;
    const { width: w, height: h } = this.canvas, p = Math.min(2, this.wipe.at / WIPE), ease = (v: number): number => 1 - (1 - v) ** 3;
    const lead = p <= 1 ? ease(p) : 1, tail = p <= 1 ? 0 : 1 - ease(2 - p), slant = h * 0.35, reach = w + slant * 2 + 40;
    const c = livery(this.cast.houses.left), edge = (v: number): number => v * reach - slant;
    const band = (from: number, to: number, color: string): void => {
      out.fillStyle = color; out.beginPath(); out.moveTo(from + slant, 0); out.lineTo(to + slant, 0); out.lineTo(to, h); out.lineTo(from, h); out.fill();
    };
    const a = edge(tail) - slant, b = edge(lead) + 20;
    band(a - 14, b + 14, css(c.trim[2])); band(a, b, css(c.cloth[1]));
  }
}
