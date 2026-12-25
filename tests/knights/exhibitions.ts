// Local #231 experiment. No default action. The disposable game/memory.ts overlay lets the
// existing Good Company rule see this one kind of duty when wishes are checked.
import { feelingBetween } from '../../src/knights/bonds';
import { legsIn, type Game } from '../../src/knights/game';
import { atHome, send, spend, turnOf, wageBill } from '../../src/knights/house';
import { KEEP } from '../../src/knights/keep';
import { tireBy, tiringOf } from '../../src/knights/tourney';
import type { Watch } from './gameBots';

export type Choice = 'save' | 150 | 300;
export const line = 'Local exhibition';
interface Outing {
  season: number;
  week: number;
  turn: number;
  fee: 150 | 300;
  rider: string;
  friend: string;
  starts: number;
  average: number;
  wanted: string[];
  granted: string[];
  before: number;
  reserve: number;
}

export function checkSurvey(curve: string, arm: string, policy: string, choice: Choice) {
  if (process.env['CAPPED_SURPLUS_CONFIRMED'] !== '1' || curve !== 'capped' || arm !== 'both' || policy !== 'decline')
    throw Error('Exhibitions require confirmation of a material surplus under the combined capped trial, with supporters off');
  if (choice !== 'save' && choice !== 150 && choice !== 300) throw Error('Expected save, 150 or 300');
}

/** Attach last, after the existing hooks have been set up. One observer per career. */
export function exhibitions(observer: Watch, choice: Choice, keepWeeks: number) {
  const outings: Outing[] = [];
  const full: number[] = [], pairs: number[] = [], wanted: number[] = [], affordable150: number[] = [], affordable300: number[] = [];
  const starts = new Map<string, number>();
  const note = (seasons: number[], season: number) => { if (!seasons.includes(season)) seasons.push(season); };
  const watch: Watch = {
    ...observer,
    after(c) {
      observer.after(c);
      for (const id of c.mine) starts.set(id, (starts.get(id) ?? 0) + 1);
    },
    week(original) {
      const game = observer.week(original);
      const { house, legs } = game, { season, week } = house;
      const last = outings[outings.length - 1];
      if (last && last.turn + 1 === turnOf(house)) {
        last.granted = last.wanted.filter((id) => game.memory.facts.some((f) =>
          f.turn === last.turn && f.what === 'wish' && f.about === 'company' && f.by.people.includes(id)));
      }
      if (week === 1) {
        starts.clear();
        if (game.keep.rooms.length === KEEP.spaces) note(full, season);
      }
      if (week < 6 || week > 11 || last?.season === season || !full.includes(season) || game.keep.rooms.length !== KEEP.spaces) return game;
      const rides = (id: string) => starts.get(id) ?? 0;
      const average = house.knights.reduce((n, k) => n + rides(k.id), 0) / house.knights.length;
      const available = atHome(house).filter((k) => ['fresh', 'fine'].includes(legsIn(game, k.id)));
      const candidates = available.filter((k) => rides(k.id) < average).sort((a, b) => rides(a.id) - rides(b.id));
      for (const k of candidates) {
        const friend = available.find((other) => other.id !== k.id && feelingBetween(k, other) === 'friends');
        if (!friend) continue;
        note(pairs, season);
        const wishes = [k, friend].filter((r) => r.loyalty.wants === 'company').map((r) => r.id);
        if (!wishes.length) continue;
        note(wanted, season);
        const reserve = keepWeeks * wageBill(house), spare = house.crowns - reserve;
        if (house.owed > 0 || spare < 150) return game;
        note(affordable150, season);
        if (spare >= 300) note(affordable300, season);
        if (choice === 'save' || spare < choice) return game;
        const ids = [k.id, friend.id];
        const sent = send(house, ids, { kind: 'duty', id: 'local-exhibition', title: line });
        if (!sent.ok) throw Error(sent.message);
        const paid = spend(sent.house, choice, line);
        if (!paid.ok) throw Error(paid.message);
        const tiredness = { ...legs.tiredness };
        for (const id of ids) tiredness[id] = tireBy(tiredness[id], tiringOf('joust'));
        outings.push({ season, week, turn: turnOf(house), fee: choice, rider: k.id, friend: friend.id, starts: rides(k.id),
          average, wanted: wishes, granted: [], before: house.crowns, reserve });
        return { ...game, house: paid.house, legs: { ...legs, tiredness } };
      }
      return game;
    },
  };
  return { watch, report: { choice, full, pairs, wanted, affordable150, affordable300, outings } };
}
