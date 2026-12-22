// The Knights of Brackenford art kit and the #knightslab gallery route.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import {
  ASSETS, BUILDING_IDS, BUILDINGS, CLIPS, frameCount, HOUSE_IDS, HOUSES, KNIGHT_IDS, KNIGHTS, MODES, PLACEMENTS, PORTRAITS,
  STATES, horseFrame, knightFrame, knightStrip, livery, nextFrame, villageTextures, wrapFrame, type Coat,
} from '../../src/art/knights';
import { knightsLabRequested } from '../../src/labs/knights/route';
import { stateFromHash, change } from '../../src/labs/knights/state';

const opaque = (buf: { data: Uint8ClampedArray }): number => {
  let n = 0;
  for (let i = 3; i < buf.data.length; i += 4) if (buf.data[i]! > 0) n++;
  return n;
};
const same = (a: { data: Uint8ClampedArray }, b: { data: Uint8ClampedArray }): boolean =>
  a.data.length === b.data.length && a.data.every((v, i) => v === b.data[i]);

describe('knight roster and imported assets', () => {
  it('has all eight named knights, each with a portrait and a house', () => {
    expect(KNIGHT_IDS).toHaveLength(8);
    for (const id of KNIGHT_IDS) {
      expect(KNIGHTS[id].name).toBeTruthy();
      expect(HOUSE_IDS).toContain(KNIGHTS[id].house);
      expect(PORTRAITS[id]).toBeTruthy();
    }
  });

  it('ships every imported picture it lists', () => {
    expect(ASSETS.length).toBeGreaterThan(60);
    for (const a of ASSETS) {
      const file = fileURLToPath(new URL(`../../src/art/knights/assets/${a.group}/${a.name}.png`, import.meta.url));
      expect(existsSync(file), `${a.group}/${a.name}`).toBe(true);
    }
    for (const group of ['standing', 'portraits', 'actions', 'icons', 'estate', 'scenery']) {
      expect(ASSETS.some((a) => a.group === group), group).toBe(true);
    }
  });
});

describe('house recolour palettes', () => {
  it('gives every house its own cloth colour and a livery', () => {
    expect(HOUSE_IDS.length).toBeGreaterThanOrEqual(8);
    const cloths = new Set(HOUSE_IDS.map((h) => HOUSES[h].cloth));
    expect(cloths.size).toBe(HOUSE_IDS.length);
    for (const h of HOUSE_IDS) expect(livery(h)).toBeTruthy();
  });

  it('draws a knight differently in different house colours', () => {
    const teal = knightFrame({ knight: 'torra', house: 'lastlight-teal', state: 'idle', frame: 0, mode: 'foot' });
    const ruby = knightFrame({ knight: 'torra', house: 'lastlight-ruby', state: 'idle', frame: 0, mode: 'foot' });
    expect(same(teal, ruby)).toBe(false);
  });
});

describe('animation states', () => {
  it('defines the five states with frames and holds', () => {
    expect([...STATES]).toEqual(['idle', 'walk', 'cheer', 'slash', 'lanceCharge']);
    for (const s of STATES) {
      expect(frameCount(s)).toBeGreaterThanOrEqual(8);
      expect(CLIPS[s].hold.every((ms) => ms > 0)).toBe(true);
      expect(wrapFrame(s, -1)).toBe(frameCount(s) - 1);
    }
    // The lance is lowered once, then the charge repeats from frame 2.
    expect(nextFrame('lanceCharge', frameCount('lanceCharge') - 1)).toBe(2);
  });

  it.each([...MODES])('draws every knight in every state and frame (%s)', (mode) => {
    for (const knight of KNIGHT_IDS) {
      for (const state of STATES) {
        const strip = knightStrip({ knight, house: KNIGHTS[knight].house, state, mode });
        expect(strip).toHaveLength(frameCount(state));
        for (const f of strip) {
          expect([f.w, f.h]).toEqual(mode === 'foot' ? [120, 104] : [184, 140]);
          expect(opaque(f)).toBeGreaterThan(300);
        }
        // An animation: not every frame is the same drawing.
        expect(strip.some((f) => !same(f, strip[0]!)), `${knight} ${state} ${mode}`).toBe(true);
      }
    }
  });
});

describe('mounted horses and barding', () => {
  const coats: Coat[] = ['bay', 'dun', 'grey', 'black', 'chestnut', 'white', 'roan', 'palomino'];
  it('draws each coat, and bards it in the house colours', () => {
    for (const coat of coats) {
      const bare = horseFrame(coat, 'idle', 0);
      const teal = horseFrame(coat, 'idle', 0, 'lastlight-teal');
      const ruby = horseFrame(coat, 'idle', 0, 'lastlight-ruby');
      expect(opaque(bare)).toBeGreaterThan(300);
      expect(same(teal, bare), coat).toBe(false);
      expect(same(teal, ruby), coat).toBe(false);
    }
  });

  it('composites the rider onto the horse', () => {
    const horse = horseFrame(KNIGHTS.torra.mount.coat, 'lanceCharge', 4, 'lastlight-teal');
    const rider = knightFrame({ knight: 'torra', house: 'lastlight-teal', state: 'lanceCharge', frame: 4, mode: 'mounted' });
    expect(opaque(rider)).toBeGreaterThan(opaque(horse));
  });
});

describe('medieval village grounds', () => {
  it('places the keep, tiltyard, smithy and stables among the village buildings', () => {
    const placed = new Set(PLACEMENTS.map((p) => p.id));
    for (const id of ['keep', 'tiltyard', 'smithy', 'stables'] as const) expect(placed.has(id), id).toBe(true);
    for (const p of PLACEMENTS) expect(BUILDINGS[p.id]).toBeTruthy();
    expect(BUILDING_IDS.length).toBeGreaterThanOrEqual(20);
  });

  it('renders every building for a house', () => {
    const tex = villageTextures('emerald');
    expect(tex).toHaveLength(BUILDING_IDS.length);
    for (const t of tex) expect(opaque(t.buf), t.key).toBeGreaterThan(50);
  });
});

describe('#knightslab route and gallery state', () => {
  it('opens on #knightslab with or without options, and never in a release build', () => {
    expect(knightsLabRequested('#knightslab')).toBe(true);
    expect(knightsLabRequested('#knightslab?view=village')).toBe(true);
    expect(knightsLabRequested('#knightslabs')).toBe(false);
    expect(knightsLabRequested('#lab')).toBe(false);
    vi.stubEnv('VITE_RELEASE', '1');
    try { expect(knightsLabRequested('#knightslab')).toBe(false); } finally { vi.unstubAllEnvs(); }
  });

  it('reads its starting point from the address and ignores bad values', () => {
    const s = stateFromHash('#knightslab?view=village&knight=iri&house=emerald&state=slash&mode=mounted&frame=4');
    expect(s).toMatchObject({ view: 'village', knight: 'iri', house: 'emerald', state: 'slash', mode: 'mounted', frame: 4, playing: false });
    const bad = stateFromHash('#knightslab?view=nope&knight=nobody&state=dance&mode=flying');
    expect(bad).toMatchObject({ view: 'knights', knight: 'torra', state: 'idle', mode: 'foot' });
  });

  it('switches house with the knight and stops playback when stepping', () => {
    const s = stateFromHash('#knightslab');
    expect(change(s, { set: 'knight', to: 'bram' }).house).toBe(KNIGHTS.bram.house);
    const stepped = change(s, { set: 'step', to: -1 });
    expect(stepped.playing).toBe(false);
    expect(stepped.frame).toBe(frameCount('idle') - 1);
  });
});
