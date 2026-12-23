// src/labs/knights/villageYear.ts — the time of year on the village map: what is falling through
// the air, the dark coming on, and the lab's own way of picking a week.
import { duskTint, haloArt, seasonOf, YEAR_WEEKS, type Season } from '../../art/knights';
import { noise2 } from '../../art/pixel';
import { toCanvas } from './canvas';

/** The hours the lab can hold the village at. `clock` follows the village's own day. */
export const HOURS = ['clock', 'day', 'dusk', 'night'] as const;
export type Hour = (typeof HOURS)[number];
export const HOUR_NAMES: Readonly<Record<Hour, string>> = { clock: 'By the clock', day: 'Midday', dusk: 'Sunset', night: 'Night' };

/** Read `#knightslab?view=village&week=11&hour=night`. Bad values are ignored. */
export function yearFromHash(hash: string): { week: number; hour: Hour } {
  const q = new URLSearchParams(hash.split('?')[1] ?? ''), week = Number(q.get('week'));
  return { week: Number.isInteger(week) && week >= 1 && week <= YEAR_WEEKS ? week : 5, hour: HOURS.find((x) => x === q.get('hour')) ?? 'clock' };
}

/** How many are in the air for each 100 × 100 of view, how fast they fall, and their colours. */
const FALLS: Readonly<Record<Season, { many: number; fall: number; drift: number; colours: readonly string[] } | null>> = {
  blossom: { many: 0.5, fall: 13, drift: 9, colours: ['#ffe6ee', '#f9c0d3', '#f3a5c0'] },
  summer: null,
  harvest: { many: 0.45, fall: 19, drift: 12, colours: ['#d9642b', '#e9a03a', '#b5402c'] },
  snow: { many: 1.8, fall: 24, drift: 5, colours: ['#ffffff', '#ffffff', '#dfeaf6'] },
};
const wrap = (v: number, n: number): number => ((v % n) + n) % n;

/** Petals, leaves or snowflakes. Wholly from the village's clock, so they hang still when it is paused. */
export function drawFalling(ctx: CanvasRenderingContext2D, week: number, ms: number, w: number, h: number, from: { x: number; y: number }): void {
  const f = FALLS[seasonOf(week)];
  if (!f) return;
  const n = Math.round((w * h * f.many) / 10000), t = ms / 1000, spanW = w + 20, spanH = h + 20;
  for (let i = 0; i < n; i++) {
    const quick = 0.7 + noise2(i, 1, 311) * 0.6, sway = Math.sin(t * quick * 1.6 + i) * f.drift;
    // They belong to the town, not the glass: drag the map and they go with it.
    const x = Math.round(wrap(noise2(i, 2, 311) * spanW + sway + t * 5 * quick - from.x, spanW) - 10), y = Math.round(wrap(noise2(i, 3, 311) * spanH + t * f.fall * quick - from.y, spanH) - 10);
    ctx.fillStyle = f.colours[i % f.colours.length];
    const flat = Math.sin(t * 3 * quick + i * 2) > 0;
    if (i % 3 === 0 || f.fall > 20) ctx.fillRect(x, y, i % 3 ? 1 : 2, i % 3 ? 1 : 2); else ctx.fillRect(x, y, flat ? 2 : 1, flat ? 1 : 2);
  }
}

/**
 * The dark. While the town is drawn, every picture is also laid here back to front: its solid pixels
 * wipe out any light behind them, then its own lit windows go on top. That way a window never shines
 * through the house in front of it.
 */
export class Dusk {
  private readonly lit = document.createElement('canvas');
  private readonly ctx = this.lit.getContext('2d')!;
  private readonly halo = (() => { const { buf, x, y } = haloArt(); return { image: toCanvas(buf), x, y }; })();
  private lamps: { x: number; y: number }[] = [];
  private dark = 0;

  /** Start a picture. Returns false in daylight, when there is nothing to do. */
  begin(dark: number, w: number, h: number): boolean {
    this.dark = dark; this.lamps = [];
    if (dark <= 0) return false;
    if (this.lit.width !== w || this.lit.height !== h) { this.lit.width = w; this.lit.height = h; } else this.ctx.clearRect(0, 0, w, h);
    return true;
  }
  /** Something solid, and whatever on it shines. */
  add(image: HTMLCanvasElement, glow: HTMLCanvasElement | null | undefined, x: number, y: number): void {
    this.hide((ctx) => ctx.drawImage(image, x, y));
    if (glow) this.ctx.drawImage(glow, x, y);
  }
  hide(draw: (ctx: CanvasRenderingContext2D) => void): void { this.ctx.globalCompositeOperation = 'destination-out'; draw(this.ctx); this.ctx.globalCompositeOperation = 'source-over'; }
  lamp(x: number, y: number): void { this.lamps.push({ x, y }); }

  /** Lay the dark over the finished town, then light it. */
  end(ctx: CanvasRenderingContext2D): void {
    if (this.dark <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `#${duskTint(this.dark).toString(16).padStart(6, '0')}`; ctx.fillRect(0, 0, this.lit.width, this.lit.height);
    ctx.globalCompositeOperation = 'source-over'; // Lamps are lit while there is still colour in the sky.
    ctx.globalAlpha = Math.min(1, this.dark * 1.8); ctx.drawImage(this.lit, 0, 0);
    ctx.globalCompositeOperation = 'screen';
    for (const l of this.lamps) ctx.drawImage(this.halo.image, l.x - this.halo.x, l.y - this.halo.y);
    ctx.restore();
  }
}
