// src/knights/ui/screens/settings.ts — how it looks and sounds on this device, and the way out.
import { el } from '../../../ui/dom';
import { TEXT_SIZES } from '../../../ui/textSize';
import type { Desk, Game, OpenScreen } from '../../game';
import { button, picker, screen } from '../parts';
import { changeSettings, settings, wordyTells } from '../settings';

const SOUND = [{ id: 'on', label: 'On' }, { id: 'off', label: 'Off' }] as const;

const TELLS = [{ id: 'seen', label: 'Just show me' }, { id: 'words', label: 'Tells in words' }] as const;

export function open(desk: Desk<Game>): OpenScreen {
  const show = (): void => { sizes.show(settings().textSize); sound.show(settings().muted ? 'off' : 'on'); tells.show(wordyTells() ? 'words' : 'seen'); };
  const sizes = picker('Text size', TEXT_SIZES, (textSize) => { changeSettings({ textSize }); show(); });
  const sound = picker('Sound', SOUND, (id) => { changeSettings({ muted: id === 'off' }); show(); });
  const tells = picker('Reading a rival', TELLS, (id) => { changeSettings({ tellWords: id === 'words' }); show(); });
  show();
  return { node: screen({
    title: 'Settings', back: { name: 'Back to the village', go: () => desk.home() },
    body: [el('h2', { text: 'Sound' }), sound.node, el('h2', { class: 'kh-gap', text: 'Text size' }), sizes.node,
      el('h2', { class: 'kh-gap', text: 'Reading a rival' }), tells.node, el('p', { class: 'kn-soft', text: 'Before a joust, your rival gives something away. Spot it yourself, or have it called out.' }),
      el('p', { class: 'kn-soft kh-gap', text: 'The house saves itself after everything you do.' })],
    right: [button('Save and close', () => desk.leave()).node],
  }) };
}
