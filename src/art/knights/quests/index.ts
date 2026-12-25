// src/art/knights/quests/index.ts — postcards from quests: a painted scene with whoever you sent in it.
//
// Each of the four kinds has a scene that suits any quest of that kind. A quest worth its own picture
// gets a row in OWN; anything without one, including a quest nobody has written yet, uses its kind's.
import type { QuestId } from '../../../knights/quests/content';
import type { QuestKind } from '../../../knights/quests/types';
import { PixelBuffer } from '../../pixel';
import { livery, type HouseId } from '../palette';
import type { Figure } from '../roster';
import { beekeeping, longStay, sockWagon } from './ansel';
import { barricade } from './barricade';
import { barrow } from './barrow';
import { bathhouse } from './bathhouse';
import { bridge } from './bridge';
import { cellar } from './cellar';
import { chapel } from './chapel';
import { contest } from './contest';
import { court } from './court';
import { bedCastle, pondRepublic, standingDinner } from './crumb';
import { digging } from './digging';
import { dragonWedding } from './dragonWedding';
import { namingDay, twoFamilies } from './emberFell';
import { ford } from './ford';
import { frogPond } from './frogPond';
import { duets, poems } from './ghostTales';
import { hatHoard, magpieNest, weathercock } from './griffinTales';
import { hillRoad } from './hillRoad';
import { inn } from './inn';
import { lake } from './lake';
import { marsh } from './marsh';
import { maze } from './maze';
import { mist } from './mist';
import { monster } from './monster';
import { road } from './road';
import type { Ending, Scene } from './scene';
import { search } from './search';
import { smallCastle } from './smallCastle';
import { Stage } from './stage';
import { tor } from './tor';
import { trial } from './trial';
import { valley } from './valley';
import { war } from './war';
import { wellBottom } from './wellBottom';

export { ENDINGS, MOST, type Ending } from './scene';
export { CARD } from './stage';

export const SCENES = { search, war, court, monster, lake, cellar, road, bathhouse, maze, tor, ford, dragonWedding, bridge, barrow, chapel, wellBottom,
  mist, marsh, digging, inn, smallCastle, valley, trial, frogPond, hillRoad, barricade, contest,
  pondRepublic, bedCastle, standingDinner, sockWagon, longStay, beekeeping, magpieNest, hatHoard, weathercock, duets, poems, namingDay, twoFamilies } as const satisfies Record<QuestKind, Scene> & Record<string, Scene>;
export type SceneId = keyof typeof SCENES;
export const SCENE_IDS = Object.keys(SCENES) as readonly SceneId[];

/** Quests with a scene all to themselves. */
const OWN: Readonly<Partial<Record<QuestId, SceneId>>> = {
  serpent: 'lake', cellar: 'cellar', giant: 'road', basilisk: 'bathhouse', hedge: 'maze', griffin: 'tor', geese: 'ford', dragonWedding: 'dragonWedding',
  trolls: 'bridge', barrow: 'barrow', ghost: 'chapel', well: 'wellBottom',
  lute: 'mist', toe: 'marsh', cheese: 'digging', heir: 'inn',
  siege: 'smallCastle', duke: 'valley', champion: 'trial', matchmaker: 'frogPond',
  escort: 'hillRoad', pies: 'barricade', duchess: 'contest',
  crumbPond: 'pondRepublic', crumbBeds: 'bedCastle', crumbPeace: 'standingDinner', dukeSocks: 'sockWagon', dukeGuest: 'longStay', dukeHobby: 'beekeeping',
  griffinEgg: 'magpieNest', griffinHats: 'hatHoard', griffinGone: 'weathercock', ghostDuets: 'duets', ghostPoems: 'poems', dragonBaby: 'namingDay', dragonDinner: 'twoFamilies',
};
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

/** Paint the fixed layers once. Only the moving cast is redrawn at each beat. */
class MovingStage extends Stage {
  private back?: Uint8ClampedArray;
  private draw?: (ms: number) => void;

  override action(draw: (ms: number) => void): void {
    this.back = this.out.data.slice();
    this.draw = draw;
    this.out.data.fill(0);
  }

  film(): { still: PixelBuffer; frame?: (ms: number) => PixelBuffer } {
    const { back, draw, out } = this;
    if (!back || !draw) return { still: out };
    const front = new PixelBuffer(out.w, out.h, out.data.slice());
    // Reuse the same working board throughout. The still can outlive playback.
    const frame = (ms: number): PixelBuffer => {
      out.data.set(back);
      draw(ms);
      out.blit(front);
      return out;
    };
    return { still: new PixelBuffer(out.w, out.h, frame(0).data.slice()), frame };
  }
}

export function postcardFilm({ scene, ending, house, who }: Postcard): ReturnType<MovingStage['film']> {
  const s = new MovingStage();
  SCENES[scene].paint(s, { who, house, c: livery(house), ending });
  return s.film();
}

/** The picture in words. `party` is a list of names, such as "Torra and Bram". */
export const postcardAlt = (scene: SceneId, ending: Ending, party: string): string => SCENES[scene].says[ending].split('{party}').join(party);
