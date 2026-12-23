import type { Desk, Game, OpenScreen } from '../../game';
export const open = (_desk: Desk<Game>, _about?: string): OpenScreen => ({ node: document.createElement('section') });
