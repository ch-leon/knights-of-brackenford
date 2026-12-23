// src/knights/ui/screens/banner.ts — the house banner, from the keep: raise a first one, or change it. The
// colours were settled with the house, because its rivals were chosen to go with them.
import { el } from '../../../ui/dom';
import { raise, rollBanner, type Desk, type Game, type OpenScreen } from '../../game';
import { bannerPicture, designer } from '../banner';
import { button, screen } from '../parts';

/** Math.random is fine here: it only offers something to start from, and nothing in the week depends on it. */
const dice = (sides: number): number => Math.floor(Math.random() * sides);

export function open(desk: Desk<Game>): OpenScreen {
  const { house: { colours }, banner: { raised: old } } = desk.game();
  let banner = old ?? rollBanner(dice);
  const flag = bannerPicture(3, colours, banner);
  const design = designer({ colours, banner, dice, onBanner: (next) => { banner = next; flag.show(colours, banner); } });
  return { node: screen({
    title: 'The house banner', back: { name: 'Back to the village', go: () => desk.home() },
    body: [el('div', { class: 'kh-split is-banner' }, flag.node, el('section', { class: 'kn-card' }, design, el('p', { class: 'kn-soft', text: 'Your knights wear it on their shields and horses, and it hangs on the keep.' })))],
    right: [button('Raise it', () => { desk.set(raise(desk.game(), banner)); desk.home(); if (desk.game().steward.said.includes('banner')) desk.say('Up it goes.'); else desk.tell('banner'); }, { kind: 'main' }).node],
  }) };
}
