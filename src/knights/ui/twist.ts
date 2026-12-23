// src/knights/ui/twist.ts — the twist of the day on a card: what it is called, and what it does.
import { el } from '../../ui/dom';
import { twistOf, type Offer } from '../tourney';
import { toned } from './parts';

/** Nothing at all on a plain day, so it can be spread into whatever it sits in. `announced` adds how it was put to the crowd. */
export function twistNote(offer: Offer, announced = false): HTMLElement[] {
  const twist = twistOf(offer);
  if (!twist) return [];
  return [el('div', { class: 'kh-twist' }, el('h3', {}, toned('mixed', twist.title)), ...(announced ? [el('p', { class: 'kn-soft', text: twist.pitch })] : []), el('p', {}, el('strong', { text: twist.rule })))];
}
