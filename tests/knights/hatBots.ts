// A house that enters what it can and never says no to a dare, to see how many hats end up on the wrong
// heads. Used by hats.test.ts; for the table, run:
//   HAT_SURVEY=30 npx vite-node tests/knights/hatBots.ts
import { enterCompetition, finish, hatTalk, isOver, leaveThemToIt, newGame, nextWeek, onThisWeek, takeDare, toMine, whyNotEnter, type Game } from '../../src/knights/game';

export interface HatYears { dares: number; won: number; lost: number; home: number; returned: number; /** Hats on the wrong heads as each season ends. */ out: number[] }

export function hatYears(seed: number, seasons: number, each: (game: Game) => void = () => {}): HatYears {
  const years: HatYears = { dares: 0, won: 0, lost: 0, home: 0, returned: 0, out: [] };
  let game: Game = newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
  for (let week = 1; week <= seasons * 12; week++) {
    for (const offer of onThisWeek(game)) {
      const ids = game.house.knights.map((k) => k.id), team = [ids.slice(0, 3), ...ids.map((id) => [id])].find((t) => whyNotEnter(game, offer, t) === null);
      const entry = team && enterCompetition(game, offer.id, team);
      if (!entry?.ok) continue;
      game = toMine(entry.game);
      while (!isOver(game.competitions.running!)) {
        const talk = hatTalk(game), before = game.hats.taken;
        if (talk?.kind === 'dare') { years.dares++; game = takeDare(game); }
        game = toMine(leaveThemToIt(game));
        const now = game.hats.taken;
        for (const t of now) if (!before.includes(t)) years[t.by.startsWith('rival-') ? 'lost' : 'won']++;
        for (const t of before) if (!now.includes(t)) years[t.by.startsWith('rival-') ? 'home' : 'returned']++;
        each(game);
      }
      game = finish(game).game;
    }
    game = nextWeek(game);
    if (week % 12 === 0) years.out.push(game.hats.taken.length);
  }
  return years;
}

const asked = Number(process.env['HAT_SURVEY'] ?? 0);
if (asked) {
  const all = Array.from({ length: asked }, (_, i) => hatYears(i + 1, 5)), mean = (f: (y: HatYears) => number): string => (all.reduce((n, y) => n + f(y), 0) / asked).toFixed(1);
  console.log(`over 5 seasons: dares ${mean((y) => y.dares)}, won ${mean((y) => y.won)}, lost ${mean((y) => y.lost)}, brought home ${mean((y) => y.home)}, taken back ${mean((y) => y.returned)}`);
  console.log(`on the wrong heads after each season: ${[0, 1, 2, 3, 4].map((s) => mean((y) => y.out[s]!)).join(' ')}`);
}
