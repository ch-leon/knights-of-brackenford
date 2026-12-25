# Knights of Brackenford: notes for agents

A pixel-art management sim for phones, played in landscape: run a house of knights, build
the village around your keep, and send your knights to tourneys. Phaser 3 + TypeScript,
with DOM menus over the top.

The repo is a fork of [nrl-sim](https://github.com/ch-leon/nrl-sim), a rugby league club
sim. **The rugby game is still here, still opens at the front page and still has to run**
until stage C of the cut-over plan deletes it. New work is for Knights, whose game opens
at `/#house`.

Read these before you build anything:

1. [Game bible](docs/knights/bible.md): what the game is, and what Leon has decided.
2. [Cut-over plan](docs/knights/cutover-plan.md): the steps from rugby to Knights, in order.
3. The page in `docs/knights/` for the part you are changing.

`AGENTS.md` covers how work moves: issues, checks, play-testing and merging. `README.md`
covers running the game and the labs.

## Where things go

New Knights code goes in the Knights folders. Each session keeps to its own part, because
several usually work at once.

| Folder | What belongs there |
|---|---|
| `src/knights/game/` | The house game's rules put together: one game, one week, one save |
| `src/knights/house/` | The house, its knights, money, healing, the week and the season (plan step A1) |
| `src/knights/tourney/` | Competitions, the season calendar, rival houses, prizes (A2) |
| `src/knights/contest/` | The odd contests that aren't jousts, such as the pie-off |
| `src/knights/archery/`, `src/knights/melee/` | The rules of archery, and of the four-a-side melee |
| `src/knights/siege/` | The Wooden Castle: its rules and its screen |
| `src/knights/houses/` | The seven rival houses and their riders, as the save keeps them |
| `src/knights/rivals/` | Rival riders who remember you, and feuds with them |
| `src/knights/neighbours/` | The lords and ladies of the rival houses, and their letters |
| `src/knights/liege/` | Your liege, his decrees and his favour |
| `src/knights/bonds/` | Friends and rivals among your own knights |
| `src/knights/memory/` | The long memory: one record of who did what to whom |
| `src/knights/court/` | The morning court: its numbers and names. What people come about is in `src/knights/game/matters/` |
| `src/knights/loyalty/` | How loyal your knights are, why, and the one thing each wants most |
| `src/knights/armoury/` | The horses and gear the house owns, who wears what, what events break, and how horses tire, age and die. What gear does in a joust is `src/match/joust/kit.ts` |
| `src/knights/contracts/` | How long each knight is yours for, and what they ask to stay |
| `src/knights/captain/` | Your captain, and which of your knights look up to which |
| `src/knights/promises/` | The six things you can promise a knight. Giving, keeping and breaking them is `src/knights/game/promises.ts` |
| `src/knights/feast/` | The feast: who sits beside whom, and what comes of it |
| `src/knights/save/` | The house save (A3) |
| `src/knights/joust/` | The joust as a game screen (A5) |
| `src/knights/ui/` | House screens and the parts they share (A6) |
| `src/knights/land/` | The plots round the village and who holds them. Moving one is `movePlot` in `src/knights/house/holdings.ts` |
| `src/knights/estate/` | Dues, the harvest, the winter store and work in town: numbers, words and sums. The weekly rules are `src/knights/game/estate.ts` |
| `src/knights/families/` | The families on your land: who each is, in `content.ts`, and their words and numbers. Who comes and who gets a plot is `src/knights/game/families.ts` |
| `src/knights/village/` | Village rules: land, buildings, what knights do there |
| `src/knights/quests/` | Quests |
| `src/knights/people/` | Knights for hire: names, looks, traits, the hiring board |
| `src/knights/crier/` | The Brackenford Crier, the week's news sheet |
| `src/knights/postcard/` | Pictures of big moments, to share or save |
| `src/knights/sound/` | Knights sounds, generated in code |
| `src/match/joust/` | The rules of a joust, its calls and its dice (A4) |
| `src/art/knights/` | All Knights art. `assets/` holds PNGs; the rest is drawn in code |
| `src/labs/knights/` | The Knights labs |
| `tests/knights/` | Knights tests, and the bots that check balance |
| `docs/knights/` | Knights docs, usually one page per system |

A folder listed here but missing from `main` is in an open pull request, or not started.
Look before you create it.

**Files that sessions collide on.** Keep edits to these small, and check whether an open
pull request already touches them:

- `src/main.ts` and `src/labs/knights/route.ts`: every new route goes through them.
- `src/knights/game/systems.ts`: the list where each system joins the game.
- `src/match/joust/`: one pull request at a time.
- `docs/knights/bible.md` and `docs/knights/cutover-plan.md`.

**Everything else under `src/` belongs to the rugby game, or is shared with it.** Section 1
of the plan marks each system Keep, Rename, Rebuild or Remove. Until stage C:

- Edit an existing rugby or shared file only where you have to.
- Use the "Keep" files where they are, such as `src/utils/`, `src/core/storage/` and
  `src/ui/dom.ts`. Don't import the rugby state, week, save or economy into Knights code:
  loading any one of them loads the whole rugby club.
- Don't delete rugby code early. The stage C steps remove it in order.
- NRL Sim is a separate game. Bring its work across only when Knights will use it (bible
  section 5), and never push to it.

## Checks

```bash
npx vitest run tests/knights             # Knights tests: seconds, run them as you work
npx tsc --noEmit -p tsconfig.tools.json  # Node scripts, Vite and Capacitor config
npx vitest run                           # every unit test, rugby included: slow
npm run build                            # check the game and tests, then bundle
```

A PR that only changes Knights code skips the rugby unit tests and WebKit. It runs the build and
`npx vitest run $(node scripts/ci-scope.mjs --tests)`. The rule is in `scripts/ci-scope.mjs`. Anything
else gets the full checks: rugby or shared code, `src/main.ts`, or Knights code the rugby game loads.

A few tests read every file in `src/`, Knights included. `tests/moneyGuard.test.ts`,
`tests/ordinalGuard.test.ts`, `tests/brandGuard.test.ts` and `tests/layoutPrefGuard.test.ts`
fail on hand-written `$` amounts, "1st" / "2nd" suffixes, the rugby game's name, and
hand-rolled view preferences.

## Conventions

- Match the surrounding code: comment density, naming, the vocabulary of that game.
- Knights rules are plain data in and plain data out: no drawing, page or storage code.
- In a rules folder, numbers go in `tuning.ts` and player-facing words in `content.ts` or
  `words.ts`. `index.ts` is what other folders import.
- Everything random goes through `src/utils/rng.ts`, never `Math.random`: same seed, same
  result. Another dice roll can reshuffle every seed, so give a new decision its own dice
  (as `src/knights/quests/dice.ts` does) and compare averages over many seeds.
- Save keys for Knights start with `brackenford-`. Never read or write a rugby save.
- Measure balance with the bots in `tests/knights/` (`tourneyBots.ts`, `questBots.ts`,
  `contestBots.ts`, `houseBots.ts`), not a throwaway script. When a number changes, update the table in its `docs/knights/` page.
- Labs never open in a release build.

Game text is cheeky, in a medieval village with light fantasy (bible section 10). The limits in
[docs/hub/tone.md](docs/hub/tone.md) still apply: about 12+, gambling stays flavour text only,
and paid random rewards are never allowed. Its footy voice and examples are for the rugby game.

## Where things are decided

- The bible marks each section **Decided**, **Draft** or **Open**. Change something Decided
  only with Leon's say-so, and log it in the table at the bottom.
- Your own proposals go in as Draft, and questions for Leon as Open. Say so plainly when
  something is a first guess.
- Update the `docs/knights/` page, and the plan if a step changes, in the pull request that
  changes the game.
- `docs/hub/`, `docs/project/`, `docs/specs/`, `docs/status/`, `docs/plans/`,
  `docs/ARCHITECTURE.md` and `docs/deployment.md` describe the rugby game. Use them to
  understand code you are bringing across, not as direction for Knights.

## Screenshots

Don't commit screenshots. Use the webkit job's per-shard `e2e-webkit-<group>` artifact
(kept 7 days), or drag images into the PR description. Only the reference sets in
`docs/screenshots/18/` and `docs/screenshots/broadcast-quiet/` live in the repo.

## If you have to change the rugby match

- Every number is listed in `docs/specs/BAK-208-tuning.md`. When one changes, update its
  row and the spec section it came from.
- Measure it with the balance harness (`balance/README.md` and the `balance-experiments`
  skill), not a throwaway script. That harness knows only rugby.

## Cloud environment

Cursor cloud agents and Claude Code on the web both bootstrap from
`scripts/cloud-setup.sh` (idempotent; details in AGENTS.md). It pins Node 22, the
version CI uses; nothing else in the repo pins one.
