// src/knights/ui/rivalStranger.ts — the way from the Rivals page to the case of the Masked Stranger, who might be one of them.
import { strangerCase, type Game } from '../game';
import { button } from './parts';
import type { RivalPart } from './rivalParts';

/** Nobody hears about the Stranger here before they have met them. */
export const hasCase = (game: Game): boolean => strangerCase(game).clues.length > 0 || game.stranger.unmasked.length > 0;

export const strangers: RivalPart = { button: (desk) => (hasCase(desk.game()) ? button('The Stranger', () => desk.go('stranger', 'rivals')).node : null) };
