import { describe, expect, it } from 'vitest';
import { inTemper, KNIGHT_IDS, KNIGHTS, type Figure, type HouseId } from '../../src/art/knights';
import { GESTURE_CROP, GESTURES, gestureAt, gestureFrame, gesturePose, manner, PEAK } from '../../src/art/knights/gesture';
import { wearing } from '../../src/art/knights/people/trophy';
import { makeRecruit } from '../../src/knights/people';
import { stateFromHash } from '../../src/labs/knights/state';

describe('the introductions and the result', () => {
  it('holds the main silhouette, settles once and stays still throughout in calm mode', () => {
    expect([0, 110, 210, 310, 430, 719, 720, 840, 970, 30000].map((t) => gestureAt(t, false))).toEqual([0, 1, 2, 3, 4, 4, 5, 6, 7, 7]);
    for (const t of [0, 210, 430, 970, 30000]) expect(gestureAt(t, true)).toBe(PEAK);
  });

  for (const moment of GESTURES) {
    it(`has eight different unarmed poses for ${moment}, on foot and mounted`, () => {
      for (const mounted of [false, true]) {
        const mode = mounted ? 'mounted' : 'foot';
        expect(stateFromHash(`#knightslab?view=roster&sheet=${moment}&mode=${mode}`, false)).toMatchObject({ sheet: moment, mode, playing: false });
        const silhouettes = new Set<string>();
        for (const id of KNIGHT_IDS) {
          const who = KNIGHTS[id];
          for (let f = 0; f < 8; f++) {
            const pose = gesturePose(id, who, moment, f, mounted);
            expect(pose.held).toBe('none');
            if (f === PEAK) silhouettes.add(JSON.stringify([pose.near, pose.far, pose.lean, pose.nod]));
          }
          const { shield, ...look } = who.look;
          const paint = (r: Figure) => gestureFrame(id, r, who.house, mode, moment, PEAK).data.join();
          expect(paint(who)).toBe(paint({ ...who, look: { ...look, weapon: 'net', lance: 'long' } }));
        }
        expect(silhouettes.size).toBe(8);
      }
    });
  }

  it('keeps the whole cast inside the pennants including the plume, hands and toes', () => {
    const archer = makeRecruit(19, { order: 'Archer' });
    const cast = [...Object.values(KNIGHTS), archer, makeRecruit(27, { order: 'Berserker' }), inTemper(archer, 'nervous'), inTemper(archer, 'furious')];
    for (const who of cast) for (const mode of ['foot', 'mounted'] as const) {
      const crop = GESTURE_CROP[mode];
      for (const moment of GESTURES) for (let f = 0; f < 8; f++) {
        const { data, w } = gestureFrame(who.id, who, who.house, mode, moment, f);
        for (let i = 0; i < data.length / 4; i++) if (data[4 * i + 3]) {
          const dx = i % w - crop.x, dy = Math.floor(i / w) - crop.y;
          if (dx < 0 || dx >= crop.w || dy < 0 || dy >= crop.h) throw new Error(`${who.id} ${moment} ${f} outside at ${dx}, ${dy}`);
        }
      }
    }
  });

  it('keeps the same named manner in a trophy hat or without equipment', () => {
    for (const id of KNIGHT_IDS) {
      expect(manner(id, wearing(KNIGHTS[id], { headgear: 'cap', metal: 'iron', house: 'emerald' }))).toBe(id);
      expect(manner(id, wearing(KNIGHTS[id], null))).toBe(id);
    }
  });

  it('uses visible features and temper, retaining the recruit, earned trim and trait across reload and recolouring', () => {
    const a = makeRecruit(19, { order: 'Archer' }), b = makeRecruit(27, { order: 'Berserker' });
    expect(manner(a.id, a)).toBe('cael');
    expect(manner(b.id, b)).toBe('bram');
    expect(manner(b.id, inTemper(b, 'smug'))).toBe('aldous');
    expect(manner(a.id, inTemper(a, 'nervous'))).toBe('hesper');
    const hat = wearing(a, { headgear: 'antlers', house: 'dragon', metal: 'iron' });
    const rider = { ...hat, traits: ['geese'], look: { ...hat.look, armour: 'plate', made: { armour: 2 } } } as const;
    const saved = JSON.stringify(rider), copy = JSON.parse(saved) as typeof rider;
    const art = (who: Figure, house: HouseId = 'dragon') => gestureFrame(a.id, who, house, 'mounted', 'victory', PEAK).data;
    const pixels = art(rider);
    expect(pixels.join()).toBe(art(copy).join());
    expect(saved).toBe(JSON.stringify(rider));
    expect(copy.title).toBe(a.title);
    const changed = art(copy, 'emerald');
    expect(changed.join()).not.toBe(pixels.join());
    expect(changed.filter((_, i) => i % 4 === 3).join()).toBe(pixels.filter((_, i) => i % 4 === 3).join());
    for (const other of [wearing(rider, null), { ...rider, traits: [] }, { ...rider, look: { ...rider.look, made: {} } }]) {
      expect(art(other).join()).not.toBe(pixels.join());
    }
  });
});
