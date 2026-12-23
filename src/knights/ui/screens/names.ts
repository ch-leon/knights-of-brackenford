// src/knights/ui/screens/names.ts — what people have started calling your knights, and whether it sticks.
// One slip for each knight with a name waiting. There is no hurry: a name waits until it is answered.
import { el } from '../../../ui/dom';
import type { Desk, Game, OpenScreen } from '../../game';
import { answerName, knightIn, nameOffers, type NameOffer } from '../../house';
import { knownAs } from '../../people';
import { button, ensureHouseStyles, screen } from '..';

export const NAMES_CSS = `
.kn .nm { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: 12px; align-items: start; }
.kn .nm-slip { display: grid; gap: 6px; padding: 12px 14px; }
.kn .nm-slip:focus { outline: none; }
.kn .nm-slip h2 { font-size: var(--kn-text-title); }
.kn .nm-say { display: flex; flex-wrap: wrap; gap: var(--kn-size-gap); margin-top: 4px; } .kn .nm-say .kn-btn { flex: 1 1 130px; }
`;
const STYLE_ID = 'kn-names-styles';

export function open(desk: Desk<Game>): OpenScreen {
  ensureHouseStyles();
  if (!document.getElementById(STYLE_ID)) document.head.append(el('style', { text: NAMES_CSS, attrs: { id: STYLE_ID } }));
  const list = el('div', { class: 'nm' }), status = el('span', { class: 'kn-soft' });

  function answer(o: NameOffer, sticks: boolean): void {
    const game = desk.game(), said = answerName(game.house, o.knightId, o.id, sticks);
    if (!said.ok) { desk.say(said.message); return; }
    const now = knownAs(knightIn(said.house, o.knightId)!);
    desk.set({ ...game, house: said.house });
    desk.say(sticks ? `It has stuck: ${now}` : 'You never want to hear it again. You won\'t.');
    draw();
    list.querySelector<HTMLElement>('.nm-slip')?.focus({ preventScroll: true });
  }

  function slip(o: NameOffer): HTMLElement {
    const { name } = knightIn(desk.game().house, o.knightId)!;
    return el('article', { class: 'kn-card kn-paper nm-slip', attrs: { tabindex: '-1' } },
      el('h2', { text: knownAs({ name, byname: o.name }) }), el('p', { text: o.because }),
      ...(o.instead ? [el('small', { text: `It would replace “${o.instead}”.` })] : []),
      el('div', { class: 'nm-say' }, button('Not on my watch', () => answer(o, false), { note: 'Never brought up again' }).node, button('Let it stick', () => answer(o, true)).node));
  }

  function draw(): void {
    const offers = nameOffers(desk.game().house);
    status.textContent = offers.length ? `${offers.length} waiting` : '';
    list.replaceChildren(...(offers.length ? offers.map(slip) : [el('p', { class: 'kn-soft', text: 'Nobody is calling anybody anything new. Give it a week.' })]));
  }

  const node = screen({ title: 'What they\'re being called', back: { name: 'Back to the village', go: () => desk.home() }, status: [status], body: [list] });
  draw();
  return { node, changed: draw };
}
