// src/knights/postcard — a picture of a moment worth bragging about, to share or to keep (docs/knights/postcards.md).
import type { Edition } from '../crier';
import type { Game, Homecoming } from '../game';
import type { Competition } from '../tourney';
import { crierCard, momentCard } from './card';
import { competitionMoment, questMoment, type Moment } from './moments';
import { postcardButton } from './page';
import { fileName, PAPER_NAME } from './words';

const momentButton = (game: Game, m: Moment): HTMLElement =>
  postcardButton(() => ({ alt: `${m.headline}. ${m.under} ${m.alt}`, file: fileName(m.season, m.week), paint: () => momentCard(game, m) }));

/** A button for a competition just finished, or nothing if it is best forgotten. Pass the game after `finish()`. */
export function competitionPostcard(game: Game, c: Competition): HTMLElement[] {
  const m = competitionMoment(game, c);
  return m ? [momentButton(game, m)] : [];
}
export const questPostcard = (game: Game, news: Homecoming): HTMLElement => momentButton(game, questMoment(game, news));
export const crierPostcard = (game: Game, paper: Edition): HTMLElement =>
  postcardButton(() => ({ alt: `${PAPER_NAME}. ${[paper.lead, ...paper.others].map((s) => `${s.headline}. ${s.under}`).join(' ')}`, file: fileName(paper.season, paper.week), paint: () => crierCard(game, paper) }));
