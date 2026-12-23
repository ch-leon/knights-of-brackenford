// src/knights/game/screens.ts — the screens that belong to the house itself.
import type { ScreenDef } from './system';
import type { Game } from './systems';

export const HOUSE_SCREENS: readonly ScreenDef<Game>[] = [
  { id: 'village', label: 'Village', place: 'inside', load: () => import('../ui/screens/village') },
  { id: 'knights', label: 'Knights', place: 'home', load: () => import('../ui/screens/knights') },
];
