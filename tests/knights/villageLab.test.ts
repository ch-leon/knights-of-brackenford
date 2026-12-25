// The village tab in #knightslab: its starting towns, and the view's own arithmetic.
import { describe, expect, it } from 'vitest';
import { building, BUILDING_IDS, TOWN } from '../../src/art/knights';
import { BONUSES, bonusesAt, checkSpot, openSpots, planOf, suggestSpot, TRADES } from '../../src/knights/village';
import { ACTS, frameAt } from '../../src/labs/knights/villageCast';
import { clampView, pickBuilding } from '../../src/labs/knights/villageStage';
import { startTown, TOWNS, townFromHash } from '../../src/labs/knights/villageStart';
import { PixelBuffer } from '../../src/art/pixel';

describe('the starting towns', () => {
  it('stand on open ground, with a way in to every building', () => {
    for (const town of TOWNS) {
      const v = startTown(town, 1);
      expect(planOf(v).cutOff, town).toEqual([]);
      for (const p of v.buildings) expect(checkSpot(v, p.id, p.gx, p.gy, p.uid), `${town} ${p.id}`).toEqual({ ok: true });
      expect(v.residents).toHaveLength(8);
    }
  });
  it('leave the small town room for every building, and an armoury by the smithy', () => {
    const v = startTown('small', 1);
    for (const id of BUILDING_IDS) if (id !== 'keep') expect(openSpots(v, id).length, id).toBeGreaterThan(0);
    const s = suggestSpot(v, 'armoury', { x: TOWN.gx + 11, y: TOWN.gy + 7 })!;
    expect(bonusesAt(v, 'armoury', s.x, s.y).map((b) => b.rule)).toContain('arms');
  });
  it('come from the address, ignoring bad values', () => {
    expect(townFromHash('#knightslab?view=village&town=full&seed=12')).toEqual({ town: 'full', seed: 12 });
    expect(townFromHash('#knightslab?town=huge&seed=-3')).toEqual({ town: 'small', seed: 1 });
  });
});

describe('the village view', () => {
  it('has somewhere on the lot for everyone an open-air building lets in, a banner’s extra included', () => {
    const extra = BONUSES.reduce((n, b) => n + (b.toB?.places ?? 0) + (b.toA?.places ?? 0), 0);
    for (const [id, act] of Object.entries(ACTS) as [keyof typeof ACTS & string, NonNullable<(typeof ACTS)[keyof typeof ACTS]>][]) {
      const d = building(id), rallied = d.group === 'training' || d.group === 'earning';
      expect(act.spots.length, id).toBeGreaterThanOrEqual(TRADES[id].places + (rallied ? extra : 0));
      for (const s of act.spots) { expect(s.u).toBeGreaterThan(0); expect(s.u).toBeLessThan(d.w); expect(s.v).toBeGreaterThan(0); expect(s.v).toBeLessThan(d.h); }
    }
  });
  it('keeps every clip inside its frames', () => {
    for (const ms of [0, 1, 500, 12345]) { expect(frameAt('slash', ms)).toBeLessThan(8); expect(frameAt('lanceCharge', ms + 1000)).toBeGreaterThanOrEqual(2); }
  });
  it('lets the view slide further when a panel covers the right', () => {
    const plain = clampView(9999, 200, 844, 340).x, covered = clampView(9999, 200, 844, 340, 244).x;
    expect(covered - plain).toBe(244);
  });
  it('picks the front building under a finger, by its painted pixels', () => {
    const art = new PixelBuffer(4, 4); art.set(1, 1, 0xffffff);
    const stills = [{ left: 0, top: 0, art, uid: 1 }, { left: 0, top: 0, art, uid: 2 }];
    expect(pickBuilding(stills, 1, 1)).toBe(2); expect(pickBuilding(stills, 3, 3)).toBeNull();
  });
});
