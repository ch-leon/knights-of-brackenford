// src/labs/knights/popinjay/boot.ts — `/#popinjaylab`: the Popinjay's screen with nobody's house at stake.
//
// Saves nothing. The address carries the knight and the dice, so a good one can be sent to someone:
// #popinjaylab?knight=cael&seed=12
import { KNIGHTS } from '../../../art/knights';
import { shoot, skipTo } from '../../../knights/archery';
import { openPopinjay, type PopinjayScreen } from '../../../knights/popinjay';
import type { Speed } from '../../../knights/joust';
import { iconButton } from '../../../knights/ui';
import { reloadOnHop } from '../controls';
import { POPINJAY_LAB_HASH } from '../route';
import { hashFor, nextKnight, nextSeed, open, stateFromHash, type LabState } from './state';

export interface PopinjayLab { state(): LabState; screen(): PopinjayScreen; stop(): void }

export function bootPopinjayLab(): PopinjayLab {
  document.title = 'Popinjay lab · Knights of Brackenford';
  let s = stateFromHash(location.hash, nextSeed(Date.now() % 99_991)), speed: Speed = 1, screen = show();
  function show(): PopinjayScreen {
    history.replaceState(null, '', location.pathname + location.search + hashFor(s));
    const swap = iconButton('⇄', `Playing as ${KNIGHTS[s.knight].name}. Tap for another knight.`, () => again({ knight: nextKnight(s.knight), seed: s.seed }));
    return openPopinjay(document.body, {
      ...open(s), me: s.knight, occasion: `Seed ${s.seed}`, speed, onSpeed: (to) => { speed = to; },
      onCall: (stand, game) => skipTo(shoot(game, stand), s.knight),
      endings: [{ label: 'Same again', act: () => again(s) }, { label: 'New parrot', act: () => again({ ...s, seed: nextSeed(s.seed) }) }],
      tools: { end: [swap] },
    });
  }
  function again(to: LabState): void { screen.close(); s = to; screen = show(); }
  const unhop = reloadOnHop(POPINJAY_LAB_HASH);
  return { state: () => s, screen: () => screen, stop: () => { unhop(); screen.close(); } };
}
