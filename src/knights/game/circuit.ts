// src/knights/game/circuit.ts — the race to the Grand Tourney in the house game. As each week ends, the
// competitions nobody here entered are ridden without you, and the whole week goes on the table.
import { HOUSES } from '../../art/knights/palette';
import { note, type HouseState, type Line } from '../house';
import { ordinal } from '../../utils/ordinal';
import { finishWeek, invite, newCircuit, placings, pointsShort, TOURNEY_TUNING, type Circuit, type Competition } from '../tourney';
import { afterTheWeek } from './legs';
import { onThisWeek, raceIn, ridersNow } from './competitions';
import { prizesWon } from './houses';
import { afterThem } from './rivalGear';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

const { circuit: T, season: { weeks } } = TOURNEY_TUNING;

const news = (text: string, knightId?: string): Line => ({ what: 'news', text, ...(knightId ? { knightId } : {}) });

/** What the week did to your knights' chances: who crossed the line, and in the last week before it, who is going. */
function standingNews(before: Game, after: Game): Line[] {
  const { week } = after.house, was = raceIn(before), table = raceIn(after), mine = table.filter((r) => r.yours);
  if (week === weeks - 1) {
    const going = mine.filter((r) => r.through);
    return going.length ? going.map((r) => news(`${r.name} finished ${ordinal(r.place)} in the race and has a place in the Grand Tourney.`, r.id))
      : [news('Nobody here earned a place in the Grand Tourney. One is kept for a local hero, and you are fairly local.')];
  }
  if (week < T.newsFrom || week >= weeks) return [];
  return mine.flatMap((r) => {
    const placed = was.find((o) => o.id === r.id)?.through ?? false;
    if (placed === r.through) return [];
    const short = pointsShort(table, r.id);
    return [news(r.through ? `${r.name} is ${ordinal(r.place)} in the race. The first ${T.places} ride in the Grand Tourney.`
      : `${r.name} has slipped to ${ordinal(r.place)} in the race, ${short} ${short === 1 ? 'point' : 'points'} short of a place.`, r.id)];
  });
}

/** Who won the Grand Tourney, if you weren't there to see it. */
function champion(c: Competition): Line[] {
  if (c.offer.competition !== 'grand') return [];
  const { id } = placings(c).find((p) => p.place === 1)!, e = c.entrants.find((o) => o.id === id)!;
  return [news(`${e.name} of ${HOUSES[e.house].name} won the Grand Tourney. You heard the cheering from here.`)];
}

function addUp(game: Game): Game {
  const { house, competitions: { ridden } } = game, offers = onThisWeek(game), rivals = ridersNow(game), grand = offers.some((o) => o.competition === 'grand');
  const { circuit, missed, elsewhere } = finishWeek(game.circuit, { seed: house.seed, number: house.week, offers, ridden, rivals: grand ? invite(rivals, raceIn(game), []) : rivals, yours: house.colours });
  // The next county pays nobody. A tourney of your own is yours to pay for, whoever wins it.
  const after = { ...missed.reduce(afterThem, prizesWon(game, [...ridden, ...missed])), circuit, legs: afterTheWeek(game.legs, house, rivals, ridden, elsewhere ? [...missed, elsewhere] : missed) }, lines = [...standingNews(game, after), ...missed.flatMap(champion)];
  return lines.length ? { ...after, house: note(house, ...lines) } : after;
}

export const circuit: System<Game, 'circuit'> = {
  id: 'circuit',
  fresh: (house: HouseState): Circuit => newCircuit(house.season),
  check: (v) => (isRecord(v) ? firstProblem(
    [Number.isInteger(v.season), 'no season'], [Array.isArray(v.counted) && v.counted.every((id) => typeof id === 'string'), 'nothing counted'],
    [isRecord(v.points) && Object.values(v.points).every((n) => Number.isInteger(n) && (n as number) >= 0), 'the points are not numbers']) : 'not an object'),
  // After the competitions' own step, which finishes anything you walked out of.
  steps: [{ id: 'circuit', when: 'competitions', run: addUp }],
  morning: (game) => (game.circuit.season === game.house.season ? game : { ...game, circuit: newCircuit(game.house.season) }),
};
