// The odd contests played over and over in different styles, to see that choosing well pays and that no one
// move is always right. Used by contest.test.ts; for the table, run:
//   CONTEST_SURVEY=2000 npx vite-node tests/knights/contestBots.ts
import { CONTEST_IDS, contestOver, MOVES, playRound, ranking, startContest, wisest, type Contender, type ContestId, type Move } from '../../src/knights/contest';
import { makeRng } from '../../src/utils/rng';

export const person = (id: string, level: number): Contender => ({ id, name: id, stats: { strength: level, speed: level, defense: level, melee: level, archery: level, piety: level } });
export const STYLES = ['wisest', 'left alone', 'random', ...MOVES] as const;
export type Style = (typeof STYLES)[number];

export interface Tally { first: number; place: number; mishaps: number; moves: Record<Move, number> }
/** How a rider playing this way does against four rated 50 who are left to themselves. */
export function play(id: ContestId, style: Style, games: number, level = 50): Tally {
  const out: Tally = { first: 0, place: 0, mishaps: 0, moves: { safe: 0, solid: 0, bold: 0 } };
  for (let seed = 1; seed <= games; seed++) {
    const rng = makeRng(seed * 31);
    let c = startContest(id, seed, [person('me', level), ...['a', 'b', 'c', 'd'].map((n) => person(n, 50))]);
    while (!contestOver(c)) {
      const move = c.standings['me']!.out || style === 'left alone' ? undefined : style === 'wisest' ? wisest(c, 'me') : style === 'random' ? rng.pick(MOVES) : style;
      c = playRound(c, move ? { me: move } : {});
      const mine = c.rounds[c.rounds.length - 1]!.turns.find((t) => t.id === 'me');
      if (mine) { out.moves[mine.move]++; if (mine.mishap) out.mishaps++; }
    }
    const { place } = ranking(c).find((r) => r.id === 'me')!;
    out.first += place === 1 ? 1 / games : 0; out.place += place / games;
  }
  out.mishaps /= games;
  return out;
}

const games = Number(process.env['CONTEST_SURVEY'] ?? 0);
if (games) for (const id of CONTEST_IDS) {
  console.log(`\n${id}: first% / average place / mishaps`);
  for (const style of STYLES) { const t = play(id, style, games), n = t.moves.safe + t.moves.solid + t.moves.bold; console.log(`  ${style.padEnd(11)} ${(t.first * 100).toFixed(0).padStart(3)}%  ${t.place.toFixed(2)}  ${t.mishaps.toFixed(2)}   safe/solid/bold ${MOVES.map((m) => Math.round((100 * t.moves[m]) / n)).join('/')}`); }
  console.log(`  by quality 30/40/50/60/70: ${[30, 40, 50, 60, 70].map((l) => `${(play(id, 'left alone', games, l).first * 100).toFixed(0)}%`).join(' ')}`);
}
