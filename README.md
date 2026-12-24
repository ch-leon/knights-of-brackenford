# Knights of Brackenford

A pixel-art management sim for phones where you run a house of knights. Hire and train
them, build the village around your keep, and send them to tourneys, where you make the
calls as they ride. Phaser 3 + TypeScript.

**Where it stands:** in development. `main` publishes to
[ch-leon.github.io/knights-of-brackenford](https://ch-leon.github.io/knights-of-brackenford/)
once GitHub Pages is switched on ([deployment.md](docs/deployment.md)). To play on your own
computer, run `npm run dev` and open
[`/#house`](http://localhost:5173/#house). It is being built beside the rugby game this repo
was forked from, [NRL Sim](https://github.com/ch-leon/nrl-sim), which still opens at the front
page until the switch.

- [Game bible](docs/knights/bible.md): what the game is, and what has been decided
- [Cut-over plan](docs/knights/cutover-plan.md): the steps from rugby to Knights
- [All the Knights docs](docs/knights/): the rules and numbers for each part
- [CLAUDE.md](CLAUDE.md) and [AGENTS.md](AGENTS.md): what goes where, and how work moves

## Develop

Use Node 22, the version CI runs.

```bash
npm install
npm run dev                   # http://localhost:5173 (add `-- --host` to open it on a phone on the same Wi-Fi)
npx vitest run tests/knights  # the Knights tests
npm test                      # every unit test, rugby included
npm run build                 # typecheck + production build into dist/
```

## The labs

Each part of Knights can also be tried on its own. Run `npm run dev` and open one of these.
Nothing in a lab is saved, and labs never open in a release build.

| Address | What it is |
|---|---|
| [`/#knightslab`](http://localhost:5173/#knightslab) | The knights: art, animations and colours |
| [`/#knightslab?view=village`](http://localhost:5173/#knightslab?view=village) | The village: place buildings and watch knights use them (`&town=full` for a busy one) |
| [`/#joustlab`](http://localhost:5173/#joustlab) | Ride a joust, one call at a time (`?left=torra&right=bram&seed=12`) |
| [`/#questlab`](http://localhost:5173/#questlab) | A quest board, a house of eight and a Next week button (`?seed=12`) |
| [`/#recruitlab`](http://localhost:5173/#recruitlab) | Knights for hire (`?view=gallery` for a crowd) |
| [`/#contestlab`](http://localhost:5173/#contestlab) | The odd contests: pies, dragons, poetry and hats |
| [`/#letterlab`](http://localhost:5173/#letterlab) | Letters from the rival houses, and how to answer them |

The same seed always gives the same result, so an address is enough to show someone what
you saw. `src/labs/knights/route.ts` has the full list.

## Balance

Bots play thousands of competitions, contests, quests and seasons to check that each is worth doing:

```bash
TOURNEY_SURVEY=80 npx vite-node tests/knights/tourneyBots.ts
QUEST_SURVEY=300 npx vite-node tests/knights/questBots.ts
CONTEST_SURVEY=2000 npx vite-node tests/knights/contestBots.ts
HOUSE_SURVEY=200 npx vite-node tests/knights/houseBots.ts
```

The results are in [competitions.md](docs/knights/competitions.md),
[quests.md](docs/knights/quests.md) and [house.md](docs/knights/house.md).

## The rugby game

It stays, and has to keep running, until stage C of the cut-over plan. `npm run dev` opens
it, and `/#lab` opens its match lab. Its docs are still here:
[architecture](docs/ARCHITECTURE.md), [feature specs](docs/specs/), the
[match lab](docs/specs/BAK-207-live-match-sim.md) and the
[balance harness](balance/README.md). For its live site, releases and full README, see
[NRL Sim](https://github.com/ch-leon/nrl-sim).
