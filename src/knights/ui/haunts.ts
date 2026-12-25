// src/knights/ui/haunts.ts — where the strange lodgers stand about in the village, and their pictures.
import { building, lodgerArt, LODGER_FRAMES, inTown, TOWN, type BuildingId } from '../../art/knights';
import type { Guest } from '../../labs/knights/villageStage';
import type { Game } from '../game';
import { toCanvas } from '../joust/canvas';
import { LODGER_IDS, type LodgerId } from '../lodgers';
import type { Placed } from '../village';
import { isCalm } from './motion';

/** Which building each hangs about, best first. The keep is always there. */
const HAUNTS: Readonly<Record<LodgerId, readonly BuildingId[]>> = {
  dragon: ['smithy', 'keep'], griffin: ['market', 'field', 'keep'], key: ['keep'], lady: ['chapel', 'barracks', 'keep'],
};
/** Milliseconds a frame. The key is in more of a hurry than the ghost. */
const BEAT: Readonly<Record<LodgerId, number>> = { dragon: 260, griffin: 420, key: 170, lady: 300 };

const painted = new Map<string, HTMLCanvasElement>();
/** One frame, with its feet on the bottom edge. */
export function lodgerFrame(id: LodgerId, ms: number): HTMLCanvasElement {
  const frame = isCalm() ? 0 : Math.floor(ms / BEAT[id]) % LODGER_FRAMES, key = `${id}/${frame}`;
  let c = painted.get(key);
  if (!c) {
    const { buf, y } = lodgerArt(id, frame), whole = toCanvas(buf);
    c = document.createElement('canvas'); c.width = whole.width; c.height = y + 1;
    c.getContext('2d')!.drawImage(whole, 0, 0); painted.set(key, c);
  }
  return c;
}

/** In front of the building it haunts, each on its own side of the door so two never stand in one place. */
export function hauntOf(buildings: readonly Placed[], id: LodgerId): { gx: number; gy: number } {
  const p = HAUNTS[id].map((b) => buildings.find((o) => o.id === b)).find((b) => b !== undefined);
  if (!p) return inTown({ gx: 8.5, gy: 4.5 });
  const { w, h } = building(p.id), along = p.id === 'keep' ? 0.4 + LODGER_IDS.indexOf(id) * 1.05 : w * 0.3;
  return { gx: Math.min(TOWN.gx + TOWN.w - 0.3, p.gx + along), gy: p.gy + h + 0.3 };
}

/** For the stage: who is about this frame. Anyone waiting for an answer stands on the cobbles below the keep. */
export function lodgersAbout(game: () => Game): (ms: number) => Guest[] {
  return (ms) => {
    const { lodgers: { here, gate }, village: { buildings } } = game();
    return [
      ...here.map(({ id }): Guest => ({ id, ...hauntOf(buildings, id), right: true, image: lodgerFrame(id, ms) })),
      ...gate.map(({ id }, i): Guest => ({ id, ...inTown({ gx: 8.6 + i, gy: 5.7 }), right: true, image: lodgerFrame(id, ms), calls: true })),
    ];
  };
}
