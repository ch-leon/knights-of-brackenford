// Hired knights and rivals drawn as themselves: from behind, falling, and about the village.
import { describe, expect, it } from 'vitest';
import { FALL_FRAMES, fallFrame, figureFrame, figureKey, frameCount, KNIGHT_IDS, KNIGHTS, knightFrame, spriteKey, type Face, type Figure, type State } from '../../src/art/knights';
import { Brush } from '../../src/art/knights/brush';
import { HEADINGS, isoFallFrame, isoKey, isoKnightFrame } from '../../src/art/knights/iso';
import { livery } from '../../src/art/knights/palette';
import { drawFaceBack } from '../../src/art/knights/people/back';
import { BEARDS, HAIR_COLOURS, HAIR_STYLES, HEADGEAR, SKINS } from '../../src/art/knights/people/face';
import type { PixelBuffer } from '../../src/art/pixel';
import { makeHousehold, makeRecruit } from '../../src/knights/people';
import { hiredId, personOf } from '../../src/labs/knights/folk';
import { folkFromHash, startTown } from '../../src/labs/knights/villageStart';
import { makeRng } from '../../src/utils/rng';

const base: Face = { skin: 'fair', hair: 'bald', hairColour: 'brown', beard: 'none', expression: 'bright', iris: 'green', mark: 'none', headgear: 'none' };
const print = (b: PixelBuffer): string => b.data.join();
const cropped = ({ data: d, w, h }: PixelBuffer): boolean => {
  for (let x = 0; x < w; x++) if (d[x * 4 + 3] || d[((h - 1) * w + x) * 4 + 3]) return true;
  for (let y = 0; y < h; y++) if (d[y * w * 4 + 3] || d[(y * w + w - 1) * 4 + 3]) return true;
  return false;
};
const back = (face: Face): PixelBuffer => { const b = new Brush(64, 64, 32, 34); drawFaceBack(b, face, 'steel', livery('emerald'), { blink: false, shout: false, sway: 1 }); return b.out; };
const wearing = (face: Partial<Face>): Figure => { const r = makeRecruit(1, { order: 'Crusader' }); return { look: { ...r.look, build: 'heavy', face: { ...base, ...face } }, mount: r.mount }; };

describe('heads from behind', () => {
  it('draws every hat, hairstyle, hair colour and skin differently, inside the frame', () => {
    for (const [part, all, from] of [['headgear', HEADGEAR, base], ['hair', HAIR_STYLES, base], ['hairColour', HAIR_COLOURS, { ...base, hair: 'long' }], ['skin', SKINS, base]] as const) {
      const seen = all.map((v) => { const b = back({ ...from, [part]: v }); expect(cropped(b), `${part} ${v}`).toBe(false); return print(b); });
      expect(new Set(seen).size, part).toBe(all.length);
    }
  });
  it('lets a big beard and an eye patch strap show, and hides what is in front', () => {
    const plain = print(back(base));
    for (const beard of BEARDS) expect(print(back({ ...base, beard })) !== plain, beard).toBe(['full', 'long', 'forked'].includes(beard));
    expect(print(back({ ...base, mark: 'patch' }))).not.toBe(plain);
    expect(print(back({ ...base, mark: 'freckles', expression: 'fierce' }))).toBe(plain);
  });
});

describe('anyone in the joust', () => {
  it('rides with their own head both ways', () => {
    for (const heading of HEADINGS) {
      const ride = (face: Partial<Face>): string => print(isoKnightFrame({ knight: wearing(face), house: 'emerald', heading, state: 'lanceCharge', frame: 4 }));
      expect(new Set([ride({}), ride({ headgear: 'pot' }), ride({ hair: 'braids' }), ride({ headgear: 'antlers' })]).size, heading).toBe(4);
    }
  });
  it.each([...HEADINGS])('fits every hat, riding and falling, in the frame (%s)', (heading) => {
    for (const headgear of HEADGEAR) {
      const knight = wearing({ headgear, hair: 'long', beard: 'long' });
      for (const state of ['idle', 'lanceCharge', 'cheer'] as State[]) for (let frame = 0; frame < frameCount(state); frame += 3) {
        expect(cropped(isoKnightFrame({ knight, house: 'dragon', heading, state, frame })), `${headgear} ${state} ${frame}`).toBe(false);
      }
      for (const fidget of ['lance', 'seat', 'horse'] as const) for (let frame = 0; frame < frameCount('idle'); frame += 2) {
        expect(cropped(isoKnightFrame({ knight, house: 'dragon', heading, state: 'idle', frame, fidget })), `${headgear} ${fidget} ${frame}`).toBe(false);
      }
      for (let f = 0; f < FALL_FRAMES; f += 1) expect(cropped(isoFallFrame(knight, 'dragon', heading, f)), `${headgear} fall ${f}`).toBe(false);
    }
  });
  it('falls off side-on as themselves too', () => {
    for (const headgear of HEADGEAR) for (let f = 0; f < FALL_FRAMES; f++) expect(cropped(fallFrame(wearing({ headgear, hair: 'long', beard: 'long' }), 'dragon', f)), `${headgear} ${f}`).toBe(false);
    expect(print(fallFrame(wearing({ headgear: 'pot' }), 'dragon', 5))).not.toBe(print(fallFrame(wearing({}), 'dragon', 5)));
  });
  it('takes a named knight by id or by figure, for the same picture', () => {
    const s = { house: 'emerald', state: 'idle', frame: 0 } as const;
    expect(print(knightFrame({ ...s, knight: 'iri', mode: 'foot' }))).toBe(print(figureFrame(KNIGHTS.iri, { ...s, mode: 'foot' })));
    expect(print(isoKnightFrame({ ...s, knight: 'iri', heading: 'away' }))).toBe(print(isoKnightFrame({ ...s, knight: KNIGHTS.iri, heading: 'away' })));
  });
  it('names pictures by what is drawn, not by who', () => {
    const people = makeHousehold(makeRng(4), 24), s = { house: 'emerald', state: 'idle', frame: 0 } as const;
    expect(new Set(people.map(figureKey)).size).toBe(24);
    expect(new Set(people.map((knight) => isoKey({ ...s, knight, heading: 'away' }))).size).toBe(24);
    // Two rivals from different careers can carry the same id.
    const a = { ...people[0]!, id: 'rival-0-0' }, b = { ...people[1]!, id: 'rival-0-0' };
    expect(spriteKey({ ...s, knight: a, mode: 'foot' })).not.toBe(spriteKey({ ...s, knight: b, mode: 'foot' }));
    expect(figureKey(a)).toBe(figureKey(people[0]!)); expect(figureKey('pip')).toBe('pip');
  });
});

describe('hired knights in the labs', () => {
  it('come back the same from their id, and nonsense is nobody', () => {
    for (const r of makeHousehold(makeRng(9), 12)) { const p = personOf(hiredId(r))!; expect(p.title).toBe(r.title); expect(p.look).toEqual(r.look); expect(p.id).toBe(hiredId(r)); }
    for (const id of KNIGHT_IDS) expect(personOf(id)).toBe(KNIGHTS[id]);
    for (const id of [null, '', 'bob', 'r1', 'r1-solid-Baker', 'r1-huge-Archer', 'rzzzzzzz-solid-Archer', 'constructor']) expect(personOf(id), String(id)).toBeUndefined();
  });
  it('can fill the village, and the named eight still do by default', () => {
    expect(startTown('small', 1).residents.map((r) => r.id)).toEqual([...KNIGHT_IDS]);
    const { residents } = startTown('small', 1, 'hired');
    expect(residents).toHaveLength(8);
    for (const r of residents) expect(personOf(r.id)!.stats).toEqual(r.stats);
    expect(folkFromHash('#knightslab?view=village&folk=hired')).toBe('hired'); expect(folkFromHash('#knightslab?folk=geese')).toBe('named');
  });
});
