// src/knights/joust/particles.ts — dust, splinters, sparks and confetti. Decoration only:
// nothing here is read by the sim. Seeded, so a replay throws the same splinters.
import { makeRng, type Rng } from '../../utils/rng';

export type Kind = 'dust' | 'splinter' | 'spark' | 'confetti';
interface Bit { stripe?: string; kind: Kind; x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; color: string; turn: number; spin: number; floor: number }

const DUST = ['#e9dabb', '#d3bd98', '#b89f7c'], SPARK = ['#ffffff', '#fff6c4', '#f9d765'];
const LIMIT = 220;

export class Particles {
  private bits: Bit[] = [];
  private rng: Rng = makeRng(1);

  reset(seed: number): void { this.bits = []; this.rng = makeRng(seed); }
  /** Drop what is in the air and carry on. */
  clear(): void { this.bits = []; }
  private span(lo: number, hi: number): number { return lo + (hi - lo) * this.rng.next(); }
  private add(b: Bit): void { if (this.bits.length < LIMIT) this.bits.push(b); }

  /** A puff behind a hoof. `floor` is the lane it was kicked from. */
  dust(x: number, floor: number, dir: number, force: number): void {
    this.add({
      kind: 'dust', x: x + this.span(-5, 5), y: floor - 1, vx: -dir * this.span(8, 26) * force, vy: -this.span(6, 24) * force, age: 0, life: this.span(420, 820),
      size: this.span(2, 4.4) * force, color: this.rng.pick(DUST), turn: 0, spin: 0, floor,
    });
  }

  /** A lance coming apart: `dir` is the way it was travelling. */
  splinters(x: number, y: number, dir: number, colors: readonly string[], n: number, floor: number, stripe?: string): void {
    for (let i = 0; i < n; i++) {
      // Leave two recognisable striped sections in a shattered shaft.
      const piece = stripe && i < 2;
      this.add({
        ...(piece ? { stripe } : {}),
        kind: 'splinter', x: x + this.span(-12, 6) * dir, y: y + this.span(-3, 3), vx: piece ? dir * (i ? -86 : 114) : dir * this.span(-50, 95), vy: piece ? (i ? -149 : -89) : -this.span(25, 150), age: 0, life: this.span(1100, 2300),
        size: piece ? (i ? 13 : 17) : this.span(2, i < 3 ? 13 : 7), color: this.rng.pick(colors), turn: this.span(0, Math.PI), spin: this.span(-14, 14), floor: floor + this.span(-3, 8),
      });
    }
  }

  sparks(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const a = this.span(0, Math.PI * 2), v = this.span(50, 190);
      this.add({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: this.span(140, 380), size: this.span(2, 6), color: this.rng.pick(SPARK), turn: a, spin: 0, floor: 999 });
    }
  }

  confetti(x: number, top: number, wide: number, colors: readonly string[], ground = 0): void {
    this.add({
      kind: 'confetti', x: x + this.span(-wide / 2, wide / 2), y: top, vx: this.span(-10, 10), vy: this.span(22, 42), age: 0, life: this.span(2400, 3800), size: this.span(1, 2.6),
      color: this.rng.pick(colors), turn: this.span(0, 6), spin: this.span(-6, 6), floor: ground + this.span(-2, 14),
    });
  }

  /** Sparks run in film time through hit-stop. Everything else follows the riders. */
  tick(ms: number, sparkMs = ms): void {
    for (const b of this.bits) {
      const elapsed = b.kind === 'spark' ? sparkMs : ms, s = elapsed / 1000;
      b.age += elapsed;
      const rest = b.y >= b.floor && b.kind !== 'spark' && b.kind !== 'dust';
      if (rest) { b.y = b.floor; b.vx = 0; b.vy = 0; b.spin = 0; continue; }
      if (b.kind === 'splinter') b.vy += 330 * s;
      if (b.kind === 'dust') { b.vx *= 1 - 1.6 * s; b.vy *= 1 - 2.4 * s; b.size += 3.2 * s; }
      if (b.kind === 'confetti') b.vx += Math.sin(b.age / 240 + b.turn) * 40 * s;
      b.x += b.vx * s; b.y += b.vy * s; b.turn += b.spin * s;
    }
    this.bits = this.bits.filter((b) => b.age < b.life);
  }

  /**
   * Draw some kinds with (ox, oy) as the world's (0, 0). With `lanes`, only bits kicked up between
   * those two depths. `slope` is how far the lanes drop down the picture for each pixel across.
   */
  draw(ctx: CanvasRenderingContext2D, ox: number, oy: number, kinds: readonly Kind[], lanes: readonly [number, number] = [-Infinity, Infinity], slope = 0): void {
    for (const b of this.bits) {
      const depth = b.floor - b.x * slope;
      if (!kinds.includes(b.kind) || depth < lanes[0] || depth >= lanes[1]) continue;
      const x = Math.round(ox + b.x), y = Math.round(oy + b.y), left = 1 - b.age / b.life;
      ctx.fillStyle = b.color;
      if (b.kind === 'dust') {
        const r = Math.max(1, Math.round(b.size)); ctx.globalAlpha = Math.min(0.85, left * 1.3);
        for (let row = -r; row < r; row++) { const half = Math.round(Math.sqrt(r * r - (row + 0.5) ** 2)); ctx.fillRect(x - half, y + row, half * 2, 1); }
      } else if (b.kind === 'confetti') {
        ctx.globalAlpha = Math.min(1, left * 3); ctx.fillRect(x, y, Math.max(1, Math.round(b.size * Math.abs(Math.cos(b.age / 160)))), Math.max(1, Math.round(b.size)));
      } else {
        ctx.globalAlpha = Math.min(1, left * 3);
        const n = Math.max(1, Math.round(b.size)), cx = Math.cos(b.turn), cy = Math.sin(b.turn);
        if (b.stripe) {
          for (const edge of [true, false]) for (let i = 0; i < n; i++) {
            const px = Math.round(x + cx * (i - n / 2)), py = Math.round(y + cy * (i - n / 2));
            ctx.fillStyle = edge ? '#382331' : i % 10 < 5 ? b.stripe : '#ffe5b5';
            if (edge) ctx.fillRect(px - 1, py - 1, 4, 4); else ctx.fillRect(px, py, 2, 2);
          }
          continue;
        }
        for (let i = 0; i < n; i++) ctx.fillRect(Math.round(x + cx * (i - n / 2)), Math.round(y + cy * (i - n / 2)), 1, b.kind === 'splinter' && n > 4 ? 2 : 1);
      }
    }
    ctx.globalAlpha = 1;
  }
}
