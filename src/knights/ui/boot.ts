// src/knights/ui/boot.ts — `/#house`: the house game, from the title on. Opens before anything of the football
// game is read, and keeps its own saves (docs/knights/save.md).
import { APP_PLATFORM } from '../../platform';
import { closeTopMost, installBack } from '../../ui/back';
import { initLandscapeGuard } from '../../ui/orientation';
import { applyTextSize } from '../../ui/textSize';
import { GAME_CSS } from './gameStyle';
import { houseAudio, settings } from './settings';
import { openGame } from './shell';
import { ensureHouseStyles } from './style';
import { openTitle } from './title';

export const HOUSE_HASH = '#house';

export function bootHouse(): void {
  document.title = 'Knights of Brackenford';
  ensureHouseStyles();
  const style = document.createElement('style'), host = document.createElement('div');
  style.textContent = GAME_CSS; document.head.append(style); document.body.append(host);
  applyTextSize(settings().textSize); houseAudio();
  initLandscapeGuard({ onBlock: () => {}, onUnblock: () => {} });
  back();
  const title = (): void => openTitle(host, (house, game) => openGame(host, house, game, title));
  title();
}

/**
 * The browser's Back closes what is on top. installBack() does it by changing the hash, which here is the
 * way in: a reload would open the football game. So the web keeps one spare step of history instead.
 */
function back(): void {
  if (APP_PLATFORM !== 'web') { installBack(); return; }
  addEventListener('hashchange', () => { if (!location.hash.startsWith(HOUSE_HASH)) location.reload(); });
  const spare = (): void => history.pushState({ house: true }, '');
  // Browsers skip steps that were added before the first tap, so add it at the first tap.
  addEventListener('pointerdown', spare, { once: true, capture: true });
  addEventListener('popstate', () => { if (location.hash.startsWith(HOUSE_HASH) && closeTopMost()) spare(); });
}
