// Lays the table for a house, carelessly and carefully, to see whether who sits where is worth thinking about.
// Used by feast.test.ts. For the table in docs/knights/feast.md, run:
//   FEAST_SURVEY=60 npx vite-node tests/knights/feastBots.ts
import { makeRng, type Rng } from '../../src/utils/rng';
import { FEAST, renownFor, SPREAD_IDS, type Guest, type SpreadId } from '../../src/knights/feast';
import { chooseFood, guestList, newGame, nextWeek, seat, tableNow, takeIn, turnUp, type Game } from '../../src/knights/game';
import { hire } from '../../src/knights/house';
import { LODGER_TEXT } from '../../src/knights/lodgers';
import { makeRecruit } from '../../src/knights/people';

/** A house at this turn that has done nothing but keep its purse full, with this many more knights and the first two lodgers in. */
export function houseAt(seed: number, turn: number, hired = 0): Game {
  let game = newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
  for (let i = 1; i < turn; i++) game = nextWeek({ ...game, house: { ...game.house, crowns: 5000 } });
  for (let i = 0; i < hired; i++) { const done = hire({ ...game.house, crowns: 5000 }, makeRecruit(seed * 100 + i)); if (done.ok) game = { ...game, house: done.house }; }
  if (hired) for (const id of ['griffin', 'lady'] as const) { const came = takeIn(turnUp(game, LODGER_TEXT[id].quest), id); if (came.ok) game = came.game; }
  return { ...game, house: { ...game.house, crowns: 5000 } };
}
export const lay = (game: Game, ids: readonly (string | null)[]): Game => ids.reduce<Game>((g, id, i) => (id ? seat(g, i, id) : g), game);
const coming = (game: Game, spread: SpreadId): Guest[] => guestList(game, spread).filter((g) => !g.why).map((g) => g.guest);

/** The first eight through the door, in the order they came. */
export const careless = (game: Game, spread: SpreadId, dice: Rng): Game => lay(chooseFood(game, spread), dice.shuffle(coming(game, spread)).slice(0, FEAST.chairs).map((g) => g.id));
/** Swaps chairs and guests until nothing it tries is any better. What a patient player gets. */
export function careful(game: Game, spread: SpreadId, dice: Rng, tries = 300): Game {
  const all = coming(game, spread), score = (g: Game): number => tableNow(g).sat.reduce((n, s) => n + (s.points > 0 ? 1 : s.points < 0 ? -1 : 0), 0);
  let best = careless(game, spread, dice), was = score(best);
  for (let i = 0; i < tries && was < FEAST.chairs; i++) { const next = seat(best, dice.int(0, FEAST.chairs - 1), dice.pick(all).id), now = score(next); if (now >= was) { best = next; was = now; } }
  return best;
}
export interface Came { happy: number; cross: number; renown: number }
export function cameTo(game: Game): Came {
  const { sat } = tableNow(game);
  return { happy: sat.filter((s) => s.points > 0).length, cross: sat.filter((s) => s.points < 0).length, renown: renownFor(sat, game.feast.spread!) };
}

const asked = Number(process.env['FEAST_SURVEY'] ?? 0);
if (asked) for (const [name, turn, hired] of [['new, four knights', 11, 0], ['settled, eight knights and two lodgers', 30, 4]] as const) {
  const games = Array.from({ length: asked }, (_, i) => houseAt(i + 1, turn, hired));
  for (const spread of SPREAD_IDS) for (const [how, by] of [['careless', careless], ['careful', careful]] as const) {
    const all = games.map((g, i) => cameTo(by(g, spread, makeRng(i + 1)))), mean = (of: (c: Came) => number): string => (all.reduce((n, c) => n + of(c), 0) / asked).toFixed(1);
    console.log(`${name.padEnd(40)}${spread.padEnd(9)}${how.padEnd(10)}happy ${mean((c) => c.happy)}  cross ${mean((c) => c.cross)}  renown ${mean((c) => c.renown)}  all happy ${all.filter((c) => c.happy === FEAST.chairs).length}`);
  }
}
