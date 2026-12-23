// Postcards from quests: a painted scene for every quest, with whoever went in it.
import { describe, expect, it } from 'vitest';
import { KNIGHTS, type Figure } from '../../src/art/knights';
import { CARD, ENDINGS, MOST, postcardAlt, postcardArt, SCENE_IDS, SCENES, sceneFor, type Postcard, type SceneId } from '../../src/art/knights/quests';
import type { PixelBuffer } from '../../src/art/pixel';
import { makeHousehold } from '../../src/knights/people';
import { QUEST_IDS, QUEST_KINDS, questDef, type QuestId } from '../../src/knights/quests';
import { postcardsRequested } from '../../src/labs/knights/quests/postcards';
import { makeRng } from '../../src/utils/rng';

const four: readonly Figure[] = [KNIGHTS.torra, KNIGHTS.osric, KNIGHTS.bram, KNIGHTS.pip];
const paint = (p: Partial<Postcard>): PixelBuffer => postcardArt({ scene: 'search', ending: 'away', house: 'emerald', who: four, ...p });
const print = (b: PixelBuffer): string => Buffer.from(b.data).toString('base64');

describe('which picture', () => {
  it('gives every quest a scene, and one nobody has drawn its kind\'s', () => {
    for (const id of QUEST_IDS) expect(SCENE_IDS, id).toContain(sceneFor({ id, kind: questDef(id).kind }));
    for (const kind of QUEST_KINDS) expect(sceneFor({ id: 'written-tomorrow' as QuestId, kind })).toBe(kind);
  });
  it('gives every monster its own, and uses every scene for something', () => {
    const used = new Set(QUEST_IDS.map((id) => sceneFor({ id, kind: questDef(id).kind })));
    const monsters = QUEST_IDS.filter((id) => questDef(id).kind === 'monster');
    expect(new Set(monsters.map((id) => sceneFor({ id, kind: 'monster' }))).size).toBe(monsters.length);
    expect([...used].sort()).toEqual([...SCENE_IDS].sort());
  });
  it('has room for the biggest party any quest takes', () => {
    expect(Math.max(...QUEST_IDS.map((id) => questDef(id).party[1]))).toBeLessThanOrEqual(MOST);
  });
});

describe.each([...SCENE_IDS])('the %s scene', (scene: SceneId) => {
  it('fills the card, the same every time, and differently for each ending', () => {
    const cards = ENDINGS.map((ending) => paint({ scene, ending }));
    for (const c of cards) { expect([c.w, c.h]).toEqual([CARD.w, CARD.h]); expect(c.opaqueCount()).toBe(CARD.w * CARD.h); }
    expect(new Set(cards.map(print)).size).toBe(ENDINGS.length);
    expect(print(paint({ scene }))).toBe(print(cards[0]!));
  });
  it('shows everyone who went, as themselves, in the house\'s colours', () => {
    const hired = makeHousehold(makeRng(4), MOST);
    for (const ending of ENDINGS) {
      // Nobody, then one more each time: each has to change the picture.
      expect(new Set(Array.from({ length: MOST + 1 }, (_, n) => print(paint({ scene, ending, who: four.slice(0, n) })))).size, ending).toBe(MOST + 1);
      expect(new Set([paint({ scene, ending }), paint({ scene, ending, who: hired }), paint({ scene, ending, house: 'dragon' })].map(print)).size, ending).toBe(3);
    }
  });
  it('says what it shows', () => {
    expect(new Set(Object.values(SCENES[scene].says)).size).toBe(ENDINGS.length);
    for (const ending of ENDINGS) { const said = postcardAlt(scene, ending, 'Torra and Bram'); expect(said).toContain('Torra and Bram'); expect(said).not.toContain('{'); }
  });
});

describe('the gallery\'s address', () => {
  it('is a view of the quest lab', () => {
    expect(postcardsRequested('#questlab?view=postcards')).toBe(true);
    for (const hash of ['#questlab', '#questlab?seed=12', '']) expect(postcardsRequested(hash)).toBe(false);
  });
});
