// Postcards from quests: a painted scene for every quest, with whoever went in it.
import { describe, expect, it } from 'vitest';
import { KNIGHTS, type Figure } from '../../src/art/knights';
import { CARD, ENDINGS, MOST, postcardAlt, postcardArt, postcardFilm, SCENE_IDS, SCENES, sceneFor, type Postcard, type SceneId } from '../../src/art/knights/quests';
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
  it('never gives two quests the same picture of their own, and draws none that nothing uses', () => {
    const used = QUEST_IDS.map((id) => sceneFor({ id, kind: questDef(id).kind }));
    // The kinds' own scenes are for quests nobody has painted yet, and any number can share those.
    const own = used.filter((scene) => !(QUEST_KINDS as readonly string[]).includes(scene));
    expect(new Set(own).size).toBe(own.length);
    expect([...new Set([...used, ...QUEST_KINDS])].sort()).toEqual([...SCENE_IDS].sort());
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

describe('the moving postcards', () => {
  it.each(['lake', 'ford', 'dragonWedding'] as const)('plays all three %s moments and settles on the export', (scene) => {
    for (const ending of ENDINGS) for (const who of [four.slice(0, 1), four]) {
      const card = { scene, ending, house: 'emerald', who } as const;
      const { still, frame } = postcardFilm(card);
      const original = print(postcardArt(card));
      expect(print(still) === original, ending).toBe(true);
      expect(print(frame!(450)) === original, ending).toBe(false);
      expect(print(frame!(1600)) === original, ending).toBe(true);
      expect(print(still) === original).toBe(true);
      expect(frame!(250)).toBe(frame!(950));
    }
  });
  it('leaves all other scenes still', () => {
    for (const scene of SCENE_IDS.filter((id) => !['lake', 'ford', 'dragonWedding'].includes(id))) {
      expect(postcardFilm({ scene, house: 'dragon', ending: 'won', who: four }).frame).toBeUndefined();
    }
  });
});
