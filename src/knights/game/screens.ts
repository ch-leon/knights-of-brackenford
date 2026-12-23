// src/knights/game/screens.ts — the screens that belong to the house itself. The rest come with step A6's screens.
import { nameOffers } from '../house';
import type { ScreenDef } from './system';
import type { Game } from './systems';

/** Names the knights have earned (src/knights/house/naming.ts). Its button is only there while somebody has one waiting. */
const names: ScreenDef<Game> = { id: 'names', label: 'New names', place: 'home', when: (g) => nameOffers(g.house).length > 0, load: () => import('../ui/screens/names') };

export const HOUSE_SCREENS: readonly ScreenDef<Game>[] = [names];
