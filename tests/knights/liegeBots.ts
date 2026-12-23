// Houses that live under the liege for whole seasons, to see what his decrees cost and whether turning him down
// is a real choice. They ride the real competitions and never hire or let anyone go, so the only thing that
// differs between two of them is how they answer. Used by liege.test.ts; for the tables, run:
//   LIEGE_SURVEY=150 npx vite-node tests/knights/liegeBots.ts
import { overallOf, wageBill } from '../../src/knights/house';
import { DECREE_IDS, DECREES, type Answer, type DecreeId } from '../../src/knights/liege';
import { newGame, playSeason, reply, type LabGame } from '../../src/labs/knights/liege/state';

export type Manner = (id: DecreeId, game: LabGame) => Answer;
/** The ones a sensible house obeys: see the table in docs/knights/liege.md. */
export const WORTH_IT: readonly DecreeId[] = ['hats', 'umbrella', 'turnips', 'dancing', 'bandages', 'horses', 'portrait', 'lefthanded'];
export const MANNERS = {
  loyal: () => 'obey', deaf: () => 'ignore', choosy: (id) => (WORTH_IT.includes(id) ? 'obey' : 'ignore'),
} as const satisfies Record<string, Manner>;

export function playUnder(seed: number, seasons: number, manner: Manner, start: LabGame = newGame(seed)): LabGame {
  let game = start;
  for (let i = 0; i < seasons; i++) game = playSeason(reply(game, manner(game.liege.decree.id, game)).game);
  return game;
}
export const mean = (all: readonly number[]): number => all.reduce((n, x) => n + x, 0) / all.length;

export interface Worth { crowns: number; renown: number; overall: number }
const worthOf = ({ house: h }: LabGame): Worth => ({ crowns: h.crowns - h.owed, renown: h.renown, overall: mean(h.knights.map(overallOf)) });

/** One decree, obeyed against ignored, over the same second season in the same houses. What obeying alone did. */
export function costOf(id: DecreeId, houses: readonly LabGame[]): Worth {
  const gaps = houses.map((g) => {
    const [yes, no] = (['obey', 'ignore'] as const).map((answer) => worthOf(playSeason(reply({ ...g, liege: { ...g.liege, favour: 50, decree: { ...g.liege.decree, id, visitChance: 0 } } }, answer).game)));
    return { crowns: yes!.crowns - no!.crowns, renown: yes!.renown - no!.renown, overall: yes!.overall - no!.overall };
  });
  return { crowns: mean(gaps.map((g) => g.crowns)), renown: mean(gaps.map((g) => g.renown)), overall: mean(gaps.map((g) => g.overall)) };
}

const asked = Number(process.env['LIEGE_SURVEY'] ?? 0);
if (asked) {
  const seeds = Array.from({ length: asked }, (_, i) => i * 7919 + 1), settled = seeds.map((s) => playUnder(s, 1, MANNERS.deaf)), show = (n: number, d = 0): string => n.toFixed(d).padStart(9);
  console.log('Obeying for a season, against ignoring it with no visit\n' + 'decree'.padEnd(28) + ['crowns', 'renown', 'overall'].map((s) => s.padStart(9)).join(''));
  for (const id of DECREE_IDS) { const c = costOf(id, settled); console.log(DECREES[id].title.padEnd(28) + show(c.crowns) + show(c.renown, 1) + show(c.overall, 2)); }
  for (const years of [3, 6, 12]) {
    console.log(`\nAfter ${years} seasons\n` + 'manner'.padEnd(10) + ['crowns', 'renown', 'overall', 'favour', 'owing'].map((s) => s.padStart(9)).join(''));
    for (const [name, manner] of Object.entries(MANNERS)) {
      const all = seeds.map((s) => playUnder(s, years, manner)), w = all.map(worthOf);
      console.log(name.padEnd(10) + show(mean(w.map((x) => x.crowns))) + show(mean(w.map((x) => x.renown))) + show(mean(w.map((x) => x.overall)), 1) + show(mean(all.map((g) => g.liege.favour))) + show(mean(all.map((g) => g.house.owed / wageBill(g.house))), 2));
    }
  }
}
