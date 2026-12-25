// The village tab in #knightslab: its starting towns, and the view's own arithmetic.
import { describe, expect, it } from 'vitest';
import { building, BUILDING_IDS, KNIGHTS, TOWN } from '../../src/art/knights';
import { BONUSES, bonusesAt, checkSpot, openSpots, planOf, suggestSpot, TRADES } from '../../src/knights/village';
import { ACTS, Cast, frameAt } from '../../src/labs/knights/villageCast';
import { clampView, pickBuilding } from '../../src/labs/knights/villageStage';
import { startTown, TOWNS, townFromHash } from '../../src/labs/knights/villageStart';
import { targetAt, workAt } from '../../src/labs/knights/villageWork';
import { workFrame } from '../../src/art/knights/village/work';
import { gridToScreen } from '../../src/world/iso';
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

describe('work in the open yards', () => {
  const visitors = (id: 'archeryButts' | 'sparringRing' | 'smithy' | 'stables', n: number) => {
    const v = startTown('full', 1), lot = v.buildings.find((b) => b.id === id)!, cast = new Cast();
    for (const r of v.residents.slice(0, n)) r.doing = { kind: 'use', at: lot.uid, total: 70, left: 45 };
    cast.follow(v, 0, 1000); cast.follow(v, 1000, 1000);
    const actors = cast.actors.slice(0, n);
    const work = (ms: number, still = false) => [...workAt(actors, v.buildings, ms, still, new Set()).values()];
    return { v, lot, cast, actors, work };
  };

  it('gives the three shooting lanes their own bullseye, with a shared middle target for the extra archer', () => {
    const { lot, actors, work } = visitors('archeryButts', 4);
    const origin = gridToScreen(lot.gx, lot.gy);
    const marks = actors.map((a) => targetAt(lot, a.spot));
    expect(marks.map((m) => m.x - origin.x)).toEqual([5, -17, -35, -17]);
    expect(marks.map((m) => m.y - origin.y)).toEqual([4.5, 13.5, 24.5, 13.5]);
    expect(actors.every((a) => !a.right)).toBe(true);
    expect(new Set(work(0).map((w) => w.phase)).size).toBe(4);
  });

  it('alternates the hammers over one anvil and stops at a recognisable pose for reduced motion', () => {
    const { actors, work } = visitors('smithy', 2);
    const anvil = actors.map((a) => {
      const p = gridToScreen(a.gx, a.gy);
      return [Math.round(p.x) + (a.right ? 18 : -18), Math.round(p.y) - 8];
    });
    expect(anvil[0]).toEqual(anvil[1]);
    for (let ms = 0; ms < 1500; ms += 25) expect(work(ms).filter((w) => w.frame === 4).length).toBeLessThan(2);
    for (const id of ['smithy', 'archeryButts', 'stables', 'sparringRing'] as const) {
      const yard = visitors(id, 2);
      const held = yard.work(1200);
      yard.work(1600);
      expect(yard.work(1200)).toEqual(held);
      expect(yard.work(0, true)).toEqual(yard.work(11200, true));
      expect(yard.work(0, true)).toHaveLength(2);
    }
  });

  it('trades blows at the same frame and returns to a solo guard immediately when the partner leaves', () => {
    const { v, cast, lot, actors, work } = visitors('sparringRing', 2);
    expect(work(810).map(({ task, frame }) => [task, frame])).toEqual([['strike', 4], ['block', 4]]);
    expect(work(2310).map((w) => w.task)).toEqual(['block', 'strike']);
    expect(workAt(actors, v.buildings, 810, false, new Set([actors[1]!.id])).get(actors[0]!)?.task).toBe('drill');
    expect(workAt(actors, v.buildings, 810, false, new Set(), lot.uid).size).toBe(0);
    actors[1]!.asleep = true;
    expect(work(810).map((w) => w.task)).toEqual(['drill']);
    v.residents[1]!.doing = { kind: 'idle', left: 5 };
    cast.follow(v, 1100, 100);
    expect(work(1100).map((w) => w.task)).toEqual(['drill']);
    actors[0]!.state = 'walk';
    expect(work(1200)).toHaveLength(0);
  });

  it('lets the spare fighter cross to a vacant corner before trading blows', () => {
    const { v, cast, actors, work } = visitors('sparringRing', 3);
    expect(work(810).map((w) => w.task)).toEqual(['strike', 'block', 'drill']);
    v.residents[0]!.doing = { kind: 'idle', left: 1 };
    cast.follow(v, 1100, 100);
    expect(actors[2]).toMatchObject({ state: 'walk', spot: 0 });
    expect(work(1100).map((w) => w.task)).toEqual(['drill']);
    cast.follow(v, 2000, 900); cast.follow(v, 2100, 100);
    expect(work(2100).map((w) => w.task)).toEqual(['strike', 'block']);
  });

  it('releases a stall before a replacement earlier on the roster arrives', () => {
    const { v, cast, lot } = visitors('stables', 0);
    v.residents[1]!.doing = { kind: 'use', at: lot.uid, total: 70, left: 1 };
    cast.follow(v, 2000, 1000);
    v.residents[0]!.doing = { kind: 'use', at: lot.uid, total: 70, left: 70 };
    v.residents[1]!.doing = { kind: 'idle', left: 1 };
    cast.follow(v, 2100, 100);
    expect(cast.actors[0]!.spot).toBe(0);
  });

  it('paints distinct preparation, contact and recovery poses for each tool', () => {
    for (const task of ['hammer', 'feed', 'bow', 'strike', 'block', 'drill'] as const) {
      const [up, hit, back] = [2, 4, 6].map((frame) => workFrame(KNIGHTS.torra, 'lastlight-teal', task, frame).data);
      expect(hit!.some((pixel, i) => pixel !== up![i])).toBe(true);
      expect(hit!.some((pixel, i) => pixel !== back![i])).toBe(true);
    }
  });
});
