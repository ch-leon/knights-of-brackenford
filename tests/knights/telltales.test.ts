// Traits you can see: that each can be told from the rest, on everybody, and leaves the face and hat alone.
import { describe, expect, it } from 'vitest';
import { figureFrame, figureKey, TELLTALES, telltaleArt, telltalesOf, telltalesOver, portraitArt, STATES, TEMPERS, type Figure, type Telltale } from '../../src/art/knights';
import { fallFrame, FALL_FRAMES } from '../../src/art/knights/fall';
import { isoFallFrame, isoKnightFrame } from '../../src/art/knights/iso';
import { HEADGEAR, type Face } from '../../src/art/knights/people/face';
import { SMALL_PIXELS } from '../../src/art/knights/people/telltalesSmall';
import type { Build, Look } from '../../src/art/knights/roster';
import { CLIPS } from '../../src/art/knights/clips';
import { namedKnight } from '../../src/knights/house/knight';
import { makeRecruit, TRAITS } from '../../src/knights/people';
import { KNIGHT_IDS } from '../../src/art/knights/roster';

type Buf = { data: Uint8ClampedArray; w: number; h: number };
const IDS = Object.keys(TELLTALES) as Telltale[], ANN = makeRecruit(5, { order: 'Templar' });
const print = (buf: Buf): string => { let h = 2166136261; for (const v of buf.data) h = Math.imul(h ^ v, 16777619) >>> 0; return String(h); };
const dressed = (face: Partial<Face>, traits: readonly string[], look: Partial<Look> = {}): Figure & { look: Look & { face: Face } } => ({ mount: ANN.mount, look: { ...ANN.look, ...look, face: { ...ANN.look.face, ...face } }, traits });
/** Where two pictures differ. */
function changes(a: Buf, b: Buf): [x: number, y: number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < a.data.length; i += 4) if ([0, 1, 2, 3].some((k) => a.data[i + k] !== b.data[i + k])) out.push([(i / 4) % a.w, Math.floor(i / 4 / a.w)]);
  return out;
}
const cropped = ({ data, w, h }: Buf): boolean => { for (let i = 3; i < data.length; i += 4) { const n = (i - 3) / 4, x = n % w, y = Math.floor(n / w); if (data[i] && (x === 0 || y === 0 || x === w - 1 || y === h - 1)) return true; } return false; };

describe('which traits show', () => {
  it('only knows real traits, and has a small picture of each that fits on a sprite', () => {
    const real = new Set(TRAITS.map((t) => t.id));
    for (const id of IDS) {
      expect(real.has(id), id).toBe(true);
      const rows = SMALL_PIXELS[id];
      expect(new Set(rows.map((r) => r.length)).size, id).toBe(1); expect(Math.max(rows.length, rows[0]!.length), id).toBeLessThanOrEqual(12);
    }
    expect(new Set(IDS.map((id) => print(telltaleArt(id)))).size).toBe(IDS.length);
  });

  it('leaves out the ones nobody could see, and changes nothing for them', () => {
    expect(telltalesOf({ traits: ['cool-head', 'geese'] })).toEqual(['geese']); expect(telltalesOf({})).toEqual([]); expect(telltalesOf({ traits: ['toString'] })).toEqual([]);
    const plain = dressed({}, []), calm = dressed({}, ['cool-head']);
    expect(figureKey(calm)).toBe(figureKey(plain)); expect(print(portraitArt(calm.look, 'emerald', calm.traits))).toBe(print(portraitArt(plain.look, 'emerald')));
  });

  it('gives most of the eight named knights something', () => {
    expect(KNIGHT_IDS.filter((id) => telltalesOf(namedKnight(id, 0)).length > 0).length).toBeGreaterThanOrEqual(7);
  });
});

describe('seeing them', () => {
  it('tells every one apart on foot, in both saddles and in a portrait, first or second', () => {
    for (const traits of [(id: string) => [id], (id: string) => [id === 'geese' ? 'rusty' : 'geese', id]]) {
      const seen = [new Set<string>(), new Set<string>(), new Set<string>(), new Set<string>(), new Set<string>()];
      for (const id of IDS) {
        const knight = dressed({}, traits(id));
        const all = [figureFrame(knight, { house: 'emerald', mode: 'foot', state: 'idle', frame: 0 }), ...(['toward', 'away'] as const).map((heading) => isoKnightFrame({ knight, house: 'emerald', heading, state: 'idle', frame: 0 })), portraitArt(knight.look, 'emerald', knight.traits)];
        all.forEach((p, i) => seen[i]!.add(print(p))); seen[4]!.add(figureKey(knight));
      }
      for (const s of seen) expect(s.size).toBe(IDS.length);
    }
  });

  it('is never covered, whatever they have on their head, and never covers the face', () => {
    for (const headgear of HEADGEAR) for (const hair of ['long', 'braids', 'shaggy'] as const) {
      const face = { headgear, hair, beard: 'long' } as const, bare = dressed(face, []), who = dressed(face, ['mother-hen', 'carrot-pockets']), at = `${headgear} ${hair}`;
      const large = changes(portraitArt(bare.look, 'dragon'), portraitArt(who.look, 'dragon', who.traits));
      expect(large.length, at).toBeGreaterThan(500); expect(large.filter(([x, y]) => y < 40 || (Math.abs(x - 36) < 9 && y < 60)), at).toEqual([]);
      const spec = { house: 'dragon', state: 'idle', frame: 0 } as const;
      expect(changes(figureFrame(bare, { ...spec, mode: 'foot' }), figureFrame(who, { ...spec, mode: 'foot' })).length, at).toBeGreaterThan(120);
      for (const heading of ['toward', 'away'] as const) expect(changes(isoKnightFrame({ ...spec, heading, knight: bare }), isoKnightFrame({ ...spec, heading, knight: who })).length, `${at} ${heading}`).toBeGreaterThan(110);
    }
  });

  it('sits with every mood: a smug rosette keeps its shoulder', () => {
    for (const temper of TEMPERS) {
      const bare = dressed({ temper }, []), who = dressed({ temper }, ['sunny', 'geese']), at = changes(portraitArt(bare.look, 'emerald'), portraitArt(who.look, 'emerald', who.traits));
      expect(at.some(([x]) => x > 48), temper).toBe(true); expect(at.some(([x]) => x < 30), temper).toBe(temper !== 'smug');
    }
  });

  it('stays in the picture in every pose, build and fall', () => {
    for (const build of ['heavy', 'balanced', 'nimble', 'compact'] as Build[]) {
      const knight = dressed({ headgear: 'none', hair: 'crop' }, ['show-off', 'silver-tongue'], { build });
      for (const state of STATES) for (let frame = 0; frame < CLIPS[state].hold.length; frame++) {
        for (const heading of ['toward', 'away'] as const) expect(cropped(isoKnightFrame({ knight, house: 'dragon', heading, state, frame })), `${build} ${heading} ${state} ${frame}`).toBe(false);
      }
      for (let f = 0; f < FALL_FRAMES; f++) { expect(cropped(fallFrame(knight, 'dragon', f)), `${build} ${f}`).toBe(false); for (const heading of ['toward', 'away'] as const) expect(cropped(isoFallFrame(knight, 'dragon', heading, f)), `${build} ${heading} ${f}`).toBe(false); }
    }
  });

  it('can be laid over a named knight\'s portrait: clear everywhere else', () => {
    const { data, w } = telltalesOver(['geese', 'rusty']), alpha = (x: number, y: number): number => data[(y * w + x) * 4 + 3]!;
    expect(alpha(36, 20)).toBe(0); expect(alpha(2, 2)).toBe(0); expect(alpha(13, 60)).toBe(255); expect(alpha(59, 57)).toBe(255);
  });
});
