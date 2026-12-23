// src/knights/ui/winnings.ts — the prize counted out a coin at a time. A tap anywhere gets it over with, and a phone
// that asks for less motion just gets the sum, in silence.
import { el } from '../../ui/dom';
import { coin } from './faces';
import { isCalm } from './motion';
import { houseAudio } from './settings';

/** The most coins in the row, however rich the prize. */
export const MOST_COINS = 14;
/** One coin for a small prize, a row of them for a big one. */
export const coinsFor = (crowns: number): number => (crowns <= 0 ? 0 : Math.min(MOST_COINS, Math.max(3, Math.round(Math.sqrt(crowns) / 1.6))));
const EACH_MS = 110;
/** What the count says once so many of the coins are down. It always ends on the whole prize. */
export const countAt = (crowns: number, down: number, coins: number): number => (down >= coins ? crowns : Math.round((crowns * down) / coins));

export function winnings(crowns: number, renown: number): HTMLElement[] {
  const coins = coinsFor(crowns), sum = el('span', { attrs: { 'aria-hidden': 'true' } }), pile = el('span', { class: 'kh-pile', attrs: { 'aria-hidden': 'true' } });
  let down = 0, timer = 0;
  const show = (n: number): void => { for (; down < n; down++) pile.append(coin()); sum.textContent = String(countAt(crowns, down, coins)); };
  const stop = (): void => { clearInterval(timer); removeEventListener('pointerdown', all, true); };
  function all(): void { stop(); show(coins); }
  if (isCalm() || !coins) show(coins);
  else {
    show(0);
    addEventListener('pointerdown', all, true);
    timer = window.setInterval(() => {
      // Off the screen before it was done.
      if (down && !pile.isConnected) { stop(); return; }
      show(down + 1);
      const last = down >= coins;
      houseAudio().playSfx('coins', { gain: last ? 0.9 : 0.45, pitch: 0.9 + 0.35 * (down / coins), gap: 0 });
      if (last) stop();
    }, EACH_MS);
  }
  return [el('span', { class: 'kh-crowns' }, pile, sum, el('span', { class: 'kn-spoken', text: `${crowns} crowns` })), el('span', { text: `${renown} renown` })];
}
