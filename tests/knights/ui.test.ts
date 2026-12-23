// The phone comfort rules (docs/knights/phone-comfort.md), held to by the shared parts.
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../../src/ui/contrast';
import { MARKS, signed, toneOf } from '../../src/knights/ui/marks';
import { CALM_EDGE_MS, FLASH, FLASH_GAP_MS, flashAt, flashGate, SHAKE_MS, shakeAt, SHAKES, type Shake } from '../../src/knights/ui/motion';
import { comfortProblems } from '../../src/knights/ui/rules';
import { HOUSE_CSS } from '../../src/knights/ui/style';
import { MIN_PIXEL_FACE_PX, MIN_TEXT_PX, SIZE, SURFACES, TEXT, type Colour } from '../../src/knights/ui/tokens';

describe('text', () => {
  it('is never under 12px, and the pixel face never under 20px', () => {
    for (const rem of Object.values(TEXT)) expect(rem * 16).toBeGreaterThanOrEqual(MIN_TEXT_PX);
    for (const step of ['name', 'title', 'big'] as const) expect(TEXT[step] * 16).toBeGreaterThanOrEqual(MIN_PIXEL_FACE_PX);
  });
  it('is 16px or more where you type, so iPhones do not zoom in', () => {
    expect(TEXT.button * 16).toBeGreaterThanOrEqual(16);
  });
});

describe('colours', () => {
  const words: readonly Colour[] = ['text', 'soft', 'good', 'bad', 'mixed'], behind: readonly Colour[] = ['ink', 'panel', 'raised'];
  for (const [name, c] of Object.entries(SURFACES)) {
    it(`every word on ${name} reads at 4.5:1 or better`, () => {
      const failing = words.flatMap((w) => behind.map((b) => ({ pair: `${w} on ${b}`, ratio: contrastRatio(c[w], c[b]) }))).filter((p) => p.ratio < 4.5);
      expect(failing).toEqual([]);
      expect(contrastRatio(c.onGold, c.gold)).toBeGreaterThanOrEqual(4.5);
    });
    it(`the edge of a button on ${name} shows at 3:1 or better`, () => {
      for (const b of behind) expect(contrastRatio(c.edge, c[b]), b).toBeGreaterThanOrEqual(3);
    });
  }
});

describe('good and bad', () => {
  it('each have their own symbol and their own word', () => {
    const all = Object.values(MARKS);
    expect(new Set(all.map((m) => m.path)).size).toBe(all.length);
    expect(new Set(all.map((m) => m.word)).size).toBe(all.length);
  });
  it('a change says which way it went without its colour', () => {
    expect([signed(3), signed(-2), signed(0)]).toEqual(['+3', '−2', '0']);
    expect([toneOf(3), toneOf(-2), toneOf(0)]).toEqual(['good', 'bad', null]);
  });
});

describe('shakes and flashes', () => {
  const sizes = Object.keys(SHAKES) as Shake[], times = Array.from({ length: 200 }, (_, i) => i * 5);
  it('nothing moves when calm, but every shake still shows', () => {
    for (const size of sizes) {
      const jolts = times.map((t) => shakeAt(size, t, true));
      expect(jolts.every((j) => j.x === 0 && j.y === 0)).toBe(true);
      expect(Math.max(...jolts.map((j) => j.edge))).toBeGreaterThan(0.2);
    }
  });
  it('a bigger hit shows more, calm or not', () => {
    const most = (size: Shake, calm: boolean): number => Math.max(...times.map((t) => { const j = shakeAt(size, t, calm); return calm ? j.edge : Math.abs(j.x); }));
    for (const calm of [true, false]) {
      expect(most('nudge', calm)).toBeLessThan(most('knock', calm));
      expect(most('knock', calm)).toBeLessThan(most('crash', calm));
    }
  });
  it('they stay inside their size and end where they began', () => {
    for (const size of sizes) {
      for (const t of times) expect(Math.abs(shakeAt(size, t, false).x)).toBeLessThanOrEqual(SHAKES[size]);
      for (const t of [-1, SHAKE_MS]) expect(shakeAt(size, t, false)).toEqual({ x: 0, y: 0, edge: 0 });
      for (const t of [-1, CALM_EDGE_MS]) expect(shakeAt(size, t, true)).toEqual({ x: 0, y: 0, edge: 0 });
    }
  });
  it('a calm flash is a slow, faint tint', () => {
    const most = (calm: boolean): number => Math.max(...times.map((t) => flashAt(t, calm)));
    expect(most(true)).toBeGreaterThan(0);
    expect(most(true)).toBeLessThan(0.2);
    expect(most(false)).toBeGreaterThan(0.5);
    expect(FLASH.calm.ms).toBeGreaterThan(FLASH.full.ms);
    // It starts from nothing rather than snapping on.
    expect(flashAt(0, true)).toBe(0);
  });
  it('no second ever holds more than three flashes', () => {
    const gate = flashGate(), shown: number[] = [];
    for (let t = 0; t < 5000; t += 10) if (gate(t)) shown.push(t);
    for (const t of shown) expect(shown.filter((s) => s >= t && s < t + 1000).length).toBeLessThanOrEqual(3);
    expect(FLASH_GAP_MS).toBeGreaterThan(FLASH.full.ms);
  });
});

describe('the stylesheet', () => {
  it('keeps its own rules', () => {
    expect(comfortProblems(HOUSE_CSS)).toEqual([]);
  });
  it('gives every button a thumb-sized box', () => {
    expect(SIZE.tap).toBeGreaterThanOrEqual(48);
    expect(SIZE.thumb).toBeGreaterThan(SIZE.tap);
    expect(HOUSE_CSS).toMatch(/\.kn \.kn-btn \{[^}]*min-width: var\(--kn-size-tap\); min-height: var\(--kn-size-tap\)/);
  });
  it('the checker finds small text, fixed sizes and motion with no calm version', () => {
    const count = (css: string): number => comfortProblems(css).length;
    expect(count('a { font-size: 10px; }')).toBe(1);
    expect(count('a { font: 700 11px/1 "Inter", sans-serif; }')).toBe(1);
    expect(count('a { font-size: .7rem }')).toBe(1);
    expect(count('a { font-size: .8em; }')).toBe(1);
    expect(count('a { animation: spin 1s; }')).toBe(1);
    expect(count('a { font-size: .75rem; line-height: 10px; } b { font: 400 1.25rem/1 "Jersey 10"; } i { font: 500 var(--kn-text-body)/1.4 "Inter"; }')).toBe(0);
    expect(count('a { animation: spin 1s; } @media (prefers-reduced-motion: reduce) { a { animation: none; } }')).toBe(0);
    expect(count('/* font-size: 9px */ a { color: red; }')).toBe(0);
  });
});
