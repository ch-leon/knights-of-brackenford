// The village through the year: which week looks like what, and that the art keeps its promises.
import { describe, expect, it } from 'vitest';
import {
  BUILDING_IDS, buildingArt, BUNTING_PLACEMENTS, BUNTING_STAGES, buntingArt, buntingOf, DECOR, decorArt, duskAt, duskTint, FLAG_FRAMES, glowOf, groundAt, groundTiles,
  LAMP_LIT, litColours, livery, SEASONS, seasonOf, sunsetOf, weekOfYear, YEAR_WEEKS,
} from '../../src/art/knights';
import { grassTile, surroundTexture } from '../../src/art/grounds/tiles';
import { TOURNEY_TUNING } from '../../src/knights/tourney/tuning';
import { yearFromHash } from '../../src/labs/knights/villageYear';

const c = livery('lionheart'), weeks = Array.from({ length: YEAR_WEEKS }, (_, i) => i + 1);
const bytes = (b: { data: Uint8ClampedArray }): string => Buffer.from(b.data).toString('base64');

describe('the year', () => {
  it('is as long as the tourney season, and ends on the Grand Tourney', () => {
    expect(YEAR_WEEKS).toBe(TOURNEY_TUNING.season.weeks);
    expect(TOURNEY_TUNING.season.backbone[YEAR_WEEKS]).toBe('grand');
  });
  it('goes blossom, summer, harvest, snow, three weeks each, and round again', () => {
    expect(weeks.map(seasonOf)).toEqual(SEASONS.flatMap((s) => [s, s, s]));
    expect(seasonOf(13)).toBe('blossom'); expect(weekOfYear(24)).toBe(12); expect(weekOfYear(0)).toBe(12);
  });
  it('puts up more bunting each week as the Grand Tourney nears, all of it over roads', () => {
    expect(weeks.map(buntingOf)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3]);
    for (let s = 1; s <= BUNTING_STAGES; s++) expect(BUNTING_PLACEMENTS.some((b) => b.stage === s)).toBe(true);
    for (const b of BUNTING_PLACEMENTS) for (const t of [0.01, 0.5, 0.99]) {
      const gx = b.gx + (b.along === 'x' ? b.tiles * t : 0), gy = b.gy + (b.along === 'y' ? b.tiles * t : 0);
      expect(groundAt(Math.floor(gx), Math.floor(gy)), `${b.gx},${b.gy} ${b.along}`).not.toBe('grass');
    }
  });
});

describe('dusk', () => {
  it('is light by day, dark at the end of it, and never jumps', () => {
    for (const w of weeks) {
      expect(duskAt(w, 0.4)).toBe(0); expect(duskAt(w, 0.94)).toBe(1); expect(duskAt(w, 0)).toBe(0);
      for (let p = 0; p < 1; p += 0.01) expect(Math.abs(duskAt(w, p + 0.01) - duskAt(w, p))).toBeLessThan(0.21);
    }
    expect(sunsetOf(12)).toBeLessThan(sunsetOf(5)); expect(duskTint(0)).toBe(0xffffff);
  });
  it('lights windows and lamps, but not a wheat field', () => {
    const lit = (id: 'tavern' | 'keep' | 'chapel' | 'field'): number => glowOf(buildingArt(id, c, 'snow').buf, litColours(id, c))?.opaqueCount() ?? 0;
    expect(lit('tavern')).toBeGreaterThan(50); expect(lit('keep')).toBeGreaterThan(50); expect(lit('chapel')).toBeGreaterThan(50); expect(lit('field')).toBe(0);
    for (const s of SEASONS) expect(glowOf(decorArt('lamp', c, 0, s).buf, LAMP_LIT), s).not.toBeNull();
  });
});

describe('the four looks', () => {
  it('leave high summer exactly as it was first drawn', () => {
    const t = groundTiles('summer');
    ([0, 1, 2] as const).forEach((v) => expect(bytes(t.grass[v])).toBe(bytes(grassTile(v))));
    expect(bytes(t.surround)).toBe(bytes(surroundTexture()));
  });
  it('change every building but keep its footprint, so nothing moves when the season turns', () => {
    for (const id of BUILDING_IDS) {
      const all = SEASONS.map((s) => buildingArt(id, c, s));
      // The statue stands on bare cobbles, which only snow changes.
      expect(new Set(all.map((a) => bytes(a.buf))).size, id).toBeGreaterThanOrEqual(id === 'statue' || id === 'market' ? 2 : 4);
      for (const a of all) { expect([a.buf.w, a.buf.h, a.x, a.y], id).toEqual([all[1].buf.w, all[1].buf.h, all[1].x, all[1].y]); expect(a.moving).toEqual(all[1].moving); }
    }
  });
  it('give each season its own lawn and its own oak', () => {
    expect(new Set(SEASONS.map((s) => bytes(groundTiles(s).grass[0]))).size).toBe(4);
    for (const v of [0, 1, 2]) expect(new Set(SEASONS.map((s) => bytes(decorArt('oak', c, v, s).buf))).size).toBe(4);
    for (const id of DECOR) for (const s of SEASONS) expect(decorArt(id, c, 0, s).buf.opaqueCount(), `${id} ${s}`).toBeGreaterThan(40);
  });
  it('keep bunting the same size as it flutters, whichever way it runs', () => {
    for (const along of ['x', 'y'] as const) {
      const all = Array.from({ length: FLAG_FRAMES }, (_, f) => buntingArt(c, along, 2, f));
      for (const a of all) expect([a.x, a.y, a.buf.w, a.buf.h]).toEqual([all[0].x, all[0].y, all[0].buf.w, all[0].buf.h]);
      expect(bytes(all[0].buf)).not.toBe(bytes(all[1].buf));
    }
  });
});

it('reads the week and hour from the address, ignoring bad values', () => {
  expect(yearFromHash('#knightslab?view=village&week=11&hour=night')).toEqual({ week: 11, hour: 'night' });
  expect(yearFromHash('#knightslab?week=40&hour=teatime')).toEqual({ week: 5, hour: 'clock' });
});
