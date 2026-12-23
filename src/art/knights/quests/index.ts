// src/art/knights/quests/index.ts — postcards from quests: a painted scene with whoever you sent in it.
//
// Each of the four kinds has a scene that suits any quest of that kind. A quest worth its own picture
// gets a row in OWN; anything without one, including a quest nobody has written yet, uses its kind's.
import type { QuestId } from '../../../knights/quests/content';
import type { QuestKind } from '../../../knights/quests/types';
import type { PixelBuffer } from '../../pixel';
import { livery, type HouseId } from '../palette';
import type { Figure } from '../roster';
import { court } from './court';
import { monster } from './monster';
import type { Ending, Scene } from './scene';
import { search } from './search';
import { Stage } from './stage';
import { war } from './war';

export { ENDINGS, MOST, type Ending } from './scene';
export { CARD } from './stage';

export const SCENES = { search, war, court, monster } as const satisfies Record<QuestKind, Scene> & Record<string, Scene>;
export type SceneId = keyof typeof SCENES;
export const SCENE_IDS = Object.keys(SCENES) as readonly SceneId[];

/** Quests with a scene all to themselves. */
const OWN: Readonly<Partial<Record<QuestId, SceneId>>> = {};
export const sceneFor = (quest: { id: QuestId; kind: QuestKind }): SceneId => OWN[quest.id] ?? quest.kind;

export interface Postcard {
  scene: SceneId;
  ending: Ending;
  house: HouseId;
  /** Whoever went, best suited first. Anyone with a look will do: one of the eight, or a hired knight. */
  who: readonly Figure[];
}

/** Paint one. It takes a few hundredths of a second, so keep the result rather than painting it every frame. */
export function postcardArt({ scene, ending, house, who }: Postcard): PixelBuffer {
  const s = new Stage();
  SCENES[scene].paint(s, { who, house, c: livery(house), ending });
  return s.out;
}

/** The picture in words. `party` is a list of names, such as "Torra and Bram". */
export const postcardAlt = (scene: SceneId, ending: Ending, party: string): string => SCENES[scene].says[ending].split('{party}').join(party);
