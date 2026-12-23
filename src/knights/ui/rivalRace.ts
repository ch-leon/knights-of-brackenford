// src/knights/ui/rivalRace.ts — the race to the Grand Tourney, as a page beside the houses: who would ride if the season ended now.
import { HOUSES } from '../../art/knights';
import { el } from '../../ui/dom';
import { ordinal } from '../../utils/ordinal';
import { raceIn, type Game, type RaceRow } from '../game';
import { SEASON } from '../house';
import { pointsShort, TOURNEY_TUNING } from '../tourney';
import { dressed } from './faces';
import type { RivalPart } from './rivalParts';
import { plural } from './words';

const { places } = TOURNEY_TUNING.circuit;

/** Everyone with a point, and all of yours, split at the line. */
export function raceRows(game: Game): { through: RaceRow[]; rest: RaceRow[] } {
  const seen = raceIn(game).filter((r) => r.yours || r.points > 0);
  return { through: seen.filter((r) => r.through), rest: seen.filter((r) => !r.through) };
}
/** What the line across the table says. */
export function lineText(through: number): string {
  const hero = 'One more place is kept for a local hero.';
  return through < places ? `${plural(places - through, 'place')} still empty. ${hero}` : `Only the first ${places} ride. ${hero}`;
}

function row(game: Game, r: RaceRow): HTMLElement {
  const short = r.yours ? pointsShort(raceIn(game), r.id) : 0;
  return dressed(el('li', { class: `kh-flag${r.yours ? ' is-mine' : ''}` }, el('span', { text: r.points ? ordinal(r.place) : '–' }),
    el('div', {}, el('strong', { text: r.name }), ' ', el('small', { text: r.yours ? (short ? `Yours, ${plural(short, 'point')} short of a place` : 'Yours, and in') : HOUSES[r.house].name })),
    el('span', { text: plural(r.points, 'point') })), r.house);
}

export const race: RivalPart = {
  rider: (game, rider) => { const r = raceIn(game).find((o) => o.id === rider.id); return r?.points ? el('p', { class: 'kn-soft', text: `${ordinal(r.place)} in the race, with ${plural(r.points, 'point')}.` }) : null; },
  page: { id: 'race', label: 'The race', draw: (desk) => {
    const game = desk.game(), { through, rest } = raceRows(game), rows = (list: RaceRow[]): HTMLElement[] => list.map((r) => row(game, r));
    return [
      el('p', { text: `The Grand Tourney is in week ${SEASON.weeks}. Every competition gives its riders points, and the table is added up as each week ends.` }),
      el('ol', { class: 'kh-race' }, ...rows(through), el('li', { class: 'kh-line', text: lineText(through.length) }), ...rows(rest)),
    ];
  } },
};
