// src/knights/ui/boot.ts — `/#house`: the house game, from the title on. Opens before anything of the football
// game is read, and keeps its own saves (docs/knights/save.md).
import { BRAND } from '../../brand';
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
/** The spare step of history that Back uses up (see back() below). */
const SPARE_HASH = `${HOUSE_HASH}?in`, NAME = 'Knights of Brackenford';

export function bootHouse(): void {
  document.title = NAME;
  ensureHouseStyles();
  const style = document.createElement('style'), host = document.createElement('div');
  style.textContent = GAME_CSS; document.head.append(style); document.body.append(host);
  applyTextSize(settings().textSize); houseAudio();
  initLandscapeGuard({ onBlock: () => {}, onUnblock: () => {}, brand: { ...BRAND, name: NAME, titleText: NAME } });
  back();
  const title = (): void => openTitle(host, (house, game) => openGame(host, house, game, title));
  title();
}

/**
 * The browser's Back closes what is on top. installBack() does it by changing the hash to one that isn't the
 * way in: a reload would open the football game. So the web keeps one spare step of history instead, `#house?in`.
 *
 * The step is made by setting the hash and never by history.pushState: Playwright's WebKit (26.0) crashes the
 * page the second time it reloads one that was pushed, on a page with nothing else in it.
 */
function back(): void {
  if (APP_PLATFORM !== 'web') { installBack(); return; }
  const spare = (): void => { if (location.hash !== SPARE_HASH) location.hash = SPARE_HASH; };
  // Browsers skip steps that were added before a tap, so it is added at one. After a reload it is still there.
  addEventListener('click', spare, { capture: true });
  addEventListener('hashchange', () => {
    if (!location.hash.startsWith(HOUSE_HASH)) location.reload();
    else if (location.hash !== SPARE_HASH && closeTopMost()) spare();
  });
}
