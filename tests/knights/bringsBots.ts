// What each family is worth to a house, from bots playing the whole game: how often they live there, how much of that time they
// help, and what came of it. For the balance piece, and for checking that nobody is always worth taking, or never. One command:
//   npx vite-node tests/knights/bringsBots.ts            8 houses of three kinds, about a minute
//   BRINGS_HOUSES=32 npx vite-node tests/knights/bringsBots.ts
// It plays each kind of house in a process of its own.
import { fork } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { FAMILY_IDS, type FamilyId } from '../../src/knights/families';
import { helps, inTheCrowd, livesHere, moodOf, type Game } from '../../src/knights/game';
import { PLANS, play } from './gameBots';

const KINDS = ['sensible', 'family', 'plain'] as const;
interface Row { /** Weeks with a home here, and weeks of those they helped. */ home: number; helped: number; settled: number; /** Things they were seen to do. */ did: number; houses: number }
interface Tally { rows: Record<FamilyId, Row>; hands: number; crowd: number; weeks: number; kept: number }

function tally(plan: (typeof KINDS)[number], houses: number, seasons: number): Tally {
  const rows = Object.fromEntries(FAMILY_IDS.map((id) => [id, { home: 0, helped: 0, settled: 0, did: 0, houses: 0 }])) as Record<FamilyId, Row>, out: Tally = { rows, hands: 0, crowd: 0, weeks: 0, kept: 0 };
  for (let i = 0; i < houses; i++) {
    const met = new Set<FamilyId>();
    const week = (game: Game): Game => {
      out.weeks++; out.crowd += inTheCrowd(game).length; out.hands += game.brings.old.filter((o) => o.since !== null).length;
      const turn = (game.house.season - 1) * 12 + game.house.week;
      for (const id of FAMILY_IDS) if (livesHere(game, id)) {
        const r = rows[id]; r.home++; met.add(id);
        if (helps(game, id)) r.helped++;
        if (['settled', 'devoted'].includes(moodOf(game, id).word)) r.settled++;
        r.did += game.brings.lately.filter((d) => d.who === id && d.turn === turn - 1).length;
      }
      return game;
    };
    play(i * 7919 + 1, seasons, PLANS[plan], undefined, undefined, { week, after: () => {} });
    for (const id of met) rows[id].houses++;
  }
  return out;
}

const share = process.env['BRINGS_SHARE'], houses = Number(process.env['BRINGS_HOUSES'] ?? 8), seasons = Number(process.env['BRINGS_SEASONS'] ?? 10);
if (share) process.send!(tally(share as (typeof KINDS)[number], houses, seasons));
else if (!process.env['VITEST']) {
  const cli = createRequire(import.meta.url).resolve('vite-node/cli'), self = fileURLToPath(import.meta.url), pc = (a: number, b: number): string => (b ? `${Math.round((100 * a) / b)}%` : '');
  const all = await Promise.all(KINDS.map((k) => new Promise<Tally>((resolve, reject) => { let got: Tally | undefined; const c = fork(cli, [self], { env: { ...process.env, BRINGS_SHARE: k }, execArgv: [] }); c.on('message', (m) => { got = m as Tally; }); c.once('close', () => (got ? resolve(got) : reject(new Error(k)))); })));
  KINDS.forEach((k, i) => {
    const t = all[i]!;
    console.log(`\n**${k}**, ${houses} houses, ${seasons} seasons. In the crowd: ${(t.crowd / t.weeks).toFixed(1)} families. Old knights with a cottage: ${(t.hands / t.weeks).toFixed(1)}.\n\n| Family | Houses they live in | Weeks they help | Weeks Settled or better | Things done a season |\n|---|---|---|---|---|`);
    for (const id of FAMILY_IDS) { const r = t.rows[id]; console.log(`| ${id} | ${pc(r.houses, houses)} | ${pc(r.helped, r.home)} | ${pc(r.settled, r.home)} | ${r.home ? ((12 * r.did) / r.home).toFixed(1) : ''} |`); }
  });
}
