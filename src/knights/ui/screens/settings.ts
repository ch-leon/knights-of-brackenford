// src/knights/ui/screens/settings.ts — how it looks on this device, and the way out.
import { el } from '../../../ui/dom';
import { TEXT_SIZES } from '../../../ui/textSize';
import type { Desk, Game, OpenScreen } from '../../game';
import { button, picker, screen } from '../parts';
import { setTextSize, settings } from '../settings';

export function open(desk: Desk<Game>): OpenScreen {
  const sizes = picker('Text size', TEXT_SIZES, (id) => { setTextSize(id); sizes.show(id); });
  sizes.show(settings().textSize);
  return { node: screen({
    title: 'Settings', back: { name: 'Back to the village', go: () => desk.home() },
    body: [el('h2', { text: 'Text size' }), sizes.node, el('p', { class: 'kn-soft kh-gap', text: 'The house saves itself after everything you do.' })],
    right: [button('Save and close', () => desk.leave()).node],
  }) };
}
