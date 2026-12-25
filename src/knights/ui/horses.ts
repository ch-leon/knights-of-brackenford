// src/knights/ui/horses.ts — a horse on a page, and the field by the village: old horses at grass, and a stone for each one who died.
import { horseFrame, horseStoneArt, type Coat } from '../../art/knights';
import type { PixelBuffer } from '../../art/pixel';
import { toCanvas } from '../../labs/knights/canvas';
import { frameAt, standing } from '../../labs/knights/villageCast';
import { roam, type Critter } from '../../labs/knights/villageCritters';
import type { FieldHorse } from '../armoury';
import { isCalm } from './motion';

const pictures = new Map<string, HTMLCanvasElement>();
function picture(key: string, paint: () => PixelBuffer): HTMLCanvasElement {
  let c = pictures.get(key);
  if (!c) pictures.set(key, c = toCanvas(paint()));
  return c;
}

/** A horse standing still with nobody on it, cut to the horse so it sits in the middle of its frame. */
export function drawHorse(canvas: HTMLCanvasElement, coat: Coat): void {
  const from = picture(`still/${coat}`, () => horseFrame(coat, 'idle', 0)), seen = from.getContext('2d')!.getImageData(0, 0, from.width, from.height).data;
  let left = from.width, top = from.height, right = 0, bottom = 0;
  for (let y = 0; y < from.height; y++) for (let x = 0; x < from.width; x++) {
    if (!seen[(y * from.width + x) * 4 + 3]) continue;
    left = Math.min(left, x); right = Math.max(right, x + 1); top = Math.min(top, y); bottom = Math.max(bottom, y + 1);
  }
  canvas.width = right - left; canvas.height = bottom - top;
  canvas.getContext('2d')!.drawImage(from, -left, -top);
}

/** Just past the west edge of the village, where nothing can be built. Stones go along the back. */
const GRASS = [[-1.3, 6.4], [-2.2, 8.2], [-1.2, 9.6], [-2.4, 5.2]] as const, STONES = [[-1.1, 3.6], [-1.9, 3.7], [-2.7, 3.8], [-1.5, 2.8], [-2.3, 2.9], [-3.1, 3]] as const;

/** Everybody in the field at this moment: the last few to retire, and a stone for each who died. */
export function fieldAbout(field: readonly FieldHorse[] = [], ms: number): Critter[] {
  const old = field.filter((h) => !h.died).slice(-GRASS.length), lost = field.filter((h) => h.died).slice(-STONES.length);
  return [
    ...lost.map((_, i): Critter => ({ gx: STONES[i]![0], gy: STONES[i]![1], right: true, image: picture('stone', horseStoneArt), shadow: 8 })),
    ...old.map(({ coat }, i): Critter => {
      const r = isCalm() ? { dx: 0, dy: 0, right: i % 2 === 0, dashing: false } : roam(ms, 31 + i * 5, 0.45, 9000 + i * 1300), state = r.dashing ? 'walk' : 'idle', frame = r.dashing ? Math.floor(ms / 130) % 8 : frameAt('idle', isCalm() ? 0 : ms + i * 700);
      return { gx: GRASS[i]![0] + r.dx, gy: GRASS[i]![1] + r.dy, right: r.right, image: picture(`${coat}/${state}/${frame}`, () => standing(horseFrame(coat, state, frame), 'mounted')), shadow: 16 };
    }),
  ];
}
