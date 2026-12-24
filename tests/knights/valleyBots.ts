// The seven rival houses living their own weeks for many seasons, beside a house of yours that does nothing at all. Used to see that
// they rise and fall, stay solvent and stay about as good as they should. For the tables in docs/knights/houses.md:
//   VALLEY_GAMES=128 npx vite-node tests/knights/valleyBots.ts
import { newGame, nextWeek, rivalsOf, type Game } from '../../src/knights/game';
import { MOVE_KINDS, squadOf, standings, weekOfHouses, type MoveKind } from '../../src/knights/houses';
import { turnOf } from '../../src/knights/house';

export interface Valley {
  /** Which house had the best squad as each season ended, and how good on average the best and worst squads were. */
  best: string[]; /** Everybody who was the best in any week. */ ever: string[]; top: number[]; bottom: number[];
  /** Every rider's rating, averaged, and how many there are, as each season ended. */
  overall: number[]; riders: number[];
  fewest: number; most: number; poorest: number; richest: number;
  moves: Record<MoveKind, number>;
  /** Weeks with something to print, out of all since they began. */
  printed: number; weeks: number;
}

export function live(seed: number, seasons: number, look?: (game: Game) => void): Valley {
  let g = newGame({ seed, name: 'Watching', colours: 'lastlight-teal' });
  const v: Valley = { best: [], ever: [], top: [], bottom: [], overall: [], riders: [], fewest: 99, most: 0, poorest: Infinity, richest: 0, moves: Object.fromEntries(MOVE_KINDS.map((k) => [k, 0])) as Record<MoveKind, number>, printed: 0, weeks: 0 };
  for (let week = 0; week < seasons * 12; week++) {
    const turn = turnOf(g.house);
    g = nextWeek(g); look?.(g);
    for (const m of g.houses.moves) if (m.turn === turn) v.moves[m.what]++;
    if (turn >= 7) { v.weeks++; if (g.crier.back[g.crier.back.length - 1]!.elsewhere) v.printed++; }
    const all = rivalsOf(g), purses = all.map((h) => g.houses.books[h.house]!.purse), sizes = all.map((h) => h.riders.length);
    v.fewest = Math.min(v.fewest, ...sizes); v.most = Math.max(v.most, ...sizes); v.poorest = Math.min(v.poorest, ...purses); v.richest = Math.max(v.richest, ...purses);
    const place = standings(all), first = all.find((h) => place[h.house] === 1)!.house;
    if (!v.ever.includes(first)) v.ever.push(first);
    if (g.house.week !== 1) continue;
    const squads = all.map(squadOf), riders = all.flatMap((h) => h.riders);
    v.best.push(first); v.top.push(Math.max(...squads)); v.bottom.push(Math.min(...squads));
    v.riders.push(riders.length); v.overall.push(riders.reduce((n, r) => n + r.overall, 0) / riders.length);
  }
  return v;
}

/** Different houses that were the best in any week, and the most seasons any one of them ended as the best. */
export const reigns = ({ best, ever }: Pick<Valley, 'best' | 'ever'>): { different: number; longest: number } => ({ different: ever.length, longest: Math.max(...best.map((h) => best.filter((o) => o === h).length)) });

/** Milliseconds for one week of all seven, on this machine. */
export function weekTakes(seed: number, times = 200): number {
  let g = newGame({ seed, name: 'Watching', colours: 'lastlight-teal' }), took = 0;
  for (let i = 0; i < times; i++) {
    const { house } = g, at = { seed: house.seed, turn: turnOf(house) + 12, season: house.season, week: house.week, lastOfSeason: house.week === 12, leaving: [], retiring: new Set<string>(), stays: null, known: [] }, from = performance.now();
    weekOfHouses(g.houses, at); took += performance.now() - from;
    g = nextWeek(g);
  }
  return took / times;
}

if (!process.env['VITEST']) {
  const games = Number(process.env['VALLEY_GAMES'] ?? 32), seasons = Number(process.env['VALLEY_SEASONS'] ?? 10), all = Array.from({ length: games }, (_, i) => live(i * 7919 + 1, seasons));
  const mean = (of: (v: Valley) => number): string => (all.reduce((n, v) => n + of(v), 0) / games).toFixed(1), at = (of: (v: Valley) => number[]): string => Array.from({ length: seasons }, (_, i) => mean((v) => of(v)[i]!)).join(' ');
  const r = all.map(reigns), ok = r.filter((x) => x.different >= 5 && x.longest <= 5).length;
  console.log(`${games} games, ${seasons} seasons\ndifferent best houses ${mean((v) => reigns(v).different)}, longest reign ${mean((v) => reigns(v).longest)}, both targets met in ${ok} (five different ${r.filter((x) => x.different >= 5).length}, none over five ${r.filter((x) => x.longest <= 5).length})`);
  console.log(`rating ${at((v) => v.overall)}\nriders ${at((v) => v.riders)}\nbest squad ${at((v) => v.top)}\nworst squad ${at((v) => v.bottom)}`);
  console.log(`riders in a house ${Math.min(...all.map((v) => v.fewest))} to ${Math.max(...all.map((v) => v.most))}, purses ${Math.min(...all.map((v) => v.poorest))} to ${Math.max(...all.map((v) => v.richest))} (richest on average ${mean((v) => v.richest)})`);
  console.log(`moves a season: ${MOVE_KINDS.map((k) => `${k} ${(all.reduce((n, v) => n + v.moves[k], 0) / games / seasons).toFixed(1)}`).join(', ')}\nweeks with a column ${mean((v) => (100 * v.printed) / v.weeks)}%\none week of all seven ${weekTakes(1).toFixed(2)} ms`);
}
