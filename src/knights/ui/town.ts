// src/knights/ui/town.ts — the living village as a picture: under the game, and behind the title.
import type { HouseId, Someone } from '../../art/knights';
import { VillageStage } from '../../labs/knights/villageStage';
import { el } from '../../ui/dom';
import type { Village } from '../village';

export interface TownPicture {
  node: HTMLElement;
  stage: VillageStage;
  /** Village time and wall-clock time, both in ms. Looks for a new size by itself. */
  draw(ms: number, real: number): void;
}

export function townPicture(village: Village, house: HouseId, who: (id: string) => Someone | undefined, label: string): TownPicture {
  const art = el('canvas', { attrs: label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' } }), words = el('canvas', { attrs: { 'aria-hidden': 'true' } });
  const node = el('div', { class: 'kh-town' }, art, words), stage = new VillageStage(art, words, house, village, who);
  stage.setHouse(house);
  let size = '';
  return { node, stage, draw(ms, real) {
    const w = node.clientWidth, h = node.clientHeight, dpr = Math.max(1, window.devicePixelRatio || 1), now = `${w}x${h}@${dpr}`;
    if (!w || !h) return;
    if (now !== size) { const first = !size; size = now; stage.resize(w, h, dpr); if (first) stage.home(); }
    stage.prepare(); stage.draw(ms, real);
  } };
}
