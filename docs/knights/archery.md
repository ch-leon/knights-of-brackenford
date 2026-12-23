# Archery: the Popinjay

One wooden parrot on one very tall pole. Six archers take turns, and whoever knocks off its last feather
wins. These are the rules only: there is no screen, and it is not on the calendar yet. The names and
numbers are drafts.

- Rules: `src/knights/archery/`. Every number is in `tuning.ts`, every word in `content.ts`.
- Tests: `tests/knights/archery.test.ts`. The bots that check the balance are in `archeryBots.ts` beside it.

An open shoot (a few rounds of near, middle or far for points) was planned as well. The Hat Shoot in
pull request 19 already is that, so it was left out. The Popinjay differs because everybody shares one
target: a hit helps the next archer unless it finishes the job.

## How it goes

The parrot has 16 feathers. The order of turns is drawn. Before each of your arrows you see the wind, the
feathers left and your exact chance from each place you could stand:

| Stand | Chance to hit, average archer, still air | In the strongest wind | Feathers |
|---|---|---|---|
| Near | 80% | 75% | 1 |
| Back | 55% | 37% | 2 |
| Far | 32% | 12% | 3 |

- **Archery** is the chance to hit.
- **Strength** cuts how much the wind matters.
- **Piety** steadies the hand once three feathers or fewer are left, when one good hit could end it.

The winner is first. Everyone else is placed by feathers taken, then by who hit it first. If it is still up after eight
turns each, it gets dark and the most feathers wins. Nobody gets hurt.

A contest is about 20 arrows, 3 or 4 of them yours.

## Does choosing well pay?

Each cell is how often you win out of 10,000 contests against five archers as good as you, where an even
share is 17%. "Best read" weighs the chance to finish it now against what a hit or a miss leaves for the
next archer.

| Quality of everyone | Best read | Left to themselves | Guessing | Always near | Always back | Always far |
|---|---|---|---|---|---|---|
| 30 | 20% | 17% | 12% | 15% | 15% | 8% |
| 50 | 20% | 17% | 9% | 4% | 10% | 13% |
| 70 | 17% | 17% | 8% | 2% | 8% | 14% |

## Who should go?

Hired knights of the middle tier, choosing for themselves, against five archers rated 45: 3,000 contests each.

| Archer | Squire | Commander | Paladin | Templar | Cleric | Crusader | Berserker |
|---|---|---|---|---|---|---|---|
| 25% | 23% | 17% | 15% | 10% | 9% | 7% | 4% |

Rerun both with `ARCHERY_SURVEY=10000 npx vite-node tests/knights/archeryBots.ts`.

## For the other pieces

- **The calendar** needs one row, once it takes sports other than the joust.
- **The save** needs only the seed, the archers and your knight's stands so far: `replay()` gives back the
  same contest. Save before showing the arrow.
- **A screen** uses `skipTo()` to reach your turn, `nextTurn()` for the wind and the odds, and `shoot()`.
  Each shot carries its own line and the reasons behind it.
- **Traits** such as Eagle Eye do nothing here yet.
