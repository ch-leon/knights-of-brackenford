// src/knights/game/screens.ts — the screens that belong to the house itself. The village is always up, under all of them.
import { turnOf } from '../house';
import type { ScreenDef } from './system';
import type { Game } from './systems';

export const HOUSE_SCREENS: readonly ScreenDef<Game>[] = [
  { id: 'knights', label: 'Knights', place: 'home', when: (game) => turnOf(game.house) > 1, load: () => import('../ui/screens/knights') },
  { id: 'settings', label: 'Settings', place: 'inside', load: () => import('../ui/screens/settings') },
];
