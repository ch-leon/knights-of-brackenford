# Competitions

Leon's call, 23 December 2026: **a lot of different types of tourneys and competitions to enter**
([bible](bible.md), section 9), **odd ones included**. These are the rules for them. The names, numbers
and mix are drafts. Nothing here is connected to the main game. The four odd ones can be played now at
`#contestlab`.

- Rules: `src/knights/tourney/`. Every number is in `tuning.ts`, every word in `content.ts`. The odd
  contests' own games are in `src/knights/contest/`, set out the same way.
- Lab: `src/labs/knights/contests/`, opened at `#contestlab`
  (`#contestlab?contest=dragons&knight=iri&seed=12` replays one game).
- Tests: `tourney.test.ts`, `tourneyBalance.test.ts` and `contest.test.ts` in `tests/knights/`. The bots
  that check the balance are in `tourneyBots.ts` and `contestBots.ts` beside them.

## How a season works

Twelve weeks, all announced on the first day so you can plan. Weeks 4 and 8 have a Quarter-Day Tourney
and week 12 has the Grand Tourney. An ordinary week has two other competitions and a big week has one
beside the main event. A knight can only be in one place, so who goes where is the puzzle.

## The fourteen jousts

| Competition | How it runs | Who may enter | Fee each | First prize |
|---|---|---|---|---|
| The Quarter-Day Tourney | Knockout, 8 | Up to 3 | 15 | 420 crowns, 16 renown |
| The Grand Tourney | Knockout, 8 | Up to 3 | 60 | 1,000 crowns, 40 renown |
| The Squeaky Boots Cup | Knockout, 8 | Up to 3 beginners | 5 | 130 crowns, 7 renown |
| The Immovable Cup | Knockout, 8 | Up to 2 Crusaders, Templars or Berserkers | 15 | 330 crowns, 12 renown |
| The Pig Fair Tilt | Knockout, 4 | Up to 2 | 5 | 105 crowns, 3 renown |
| A Matter of Honour | One joust | 1 | Free | 14 renown |
| The Masked Stranger | One joust, very hard | 1 | Free | 90 crowns, 26 renown |
| Trial by Joust | One joust | 1 | Free | 70 crowns, 1 renown |
| A Neighbourly Disagreement | House against house | 3 | 5 | 210 crowns, 14 renown |
| The Clash of Banners | House against house, hard | 3, house renown 40 | 15 | 480 crowns, 30 renown |
| The Cheese Round | Everyone rides everyone, 4 | Up to 2 | 10 | 150 crowns, 5 renown |
| The Duke's Garden Party | Everyone rides everyone, 4 | 1 Paladin, Cleric or Commander, house renown 20 | Free | 100 crowns, 16 renown |
| Hold the Bridge | One knight against five, until they lose | 1 | Free | 320 crowns, 24 renown |
| The Ogre's Toll Bridge | One knight against six, until they lose | 1, house renown 30 | Free | 800 crowns, 40 renown |

To add one, add a row to `tuning.ts` and one to `content.ts`. A new way of running one is a few lines in
`shapes.ts`. The melee and archery will join the same calendar once each has rules of its own.

## The four odd ones

One knight each, against four others, open to any house. They use the stats the joust mostly forgets,
so the best jouster is rarely the best at these.

| Contest | Rounds | Stats (careful, middling, daft) | What makes it its own game | Fee | First prize |
|---|---|---|---|---|---|
| The Great Pie-Off | 5 | Defense, Strength, Strength | Fullness climbs, and one bad pie finishes you. You keep your score | 5 | 140 crowns, 5 renown |
| The Dragon Dash | 4 | Piety, Defense, Speed | Annoy the dragon too much and it wanders off with most of the lap, then forgives you | 15 | 190 crowns, 14 renown |
| The Poetry Slam | 4 | Piety, Speed, Melee | The crowd wants something different each verse, and the same bit twice running scores a third less | Free | 40 crowns, 25 renown |
| The Hat Shoot | 4 | Archery for all three | The wind picks your shot. A miss scores nothing and shakes your nerves | 5 | 170 crowns, 7 renown |

They share one set of rules, so a fifth is a row of numbers and some jokes. Each round you see what is
special about it, then pick one of three moves. Each move shows exactly what it can score and its exact
chance of going wrong. Pushing your luck builds a strain that makes everything riskier, and the careful
move settles it. Everybody moves at once. A bad pie has a 20% chance of a week in the infirmary and a
dragon mishap 35%. Nobody is hurt by a poem or a hat.

Bots played each one 2,500 times against four riders of the same quality, where 20% is a fair share.
Changing your plan to suit each round is best in all four:

| Contest | Best read | Left to themselves | Guessing | Always careful | Always middling | Always daft |
|---|---|---|---|---|---|---|
| Pies | 25% | 20% | 14% | 3% | 12% | 9% |
| Dragons | 30% | 21% | 14% | 0% | 16% | 23% |
| Poetry | 26% | 21% | 3% | 0% | 0% | 1% |
| Hats | 24% | 20% | 16% | 4% | 17% | 14% |

Rerun it with `CONTEST_SURVEY=2500 npx vite-node tests/knights/contestBots.ts`.

## Who you meet

Seven rival houses of three named riders each, the same people all career, improving a little every
season. Now and then a wandering knight makes up the numbers. Nobody wears your colours.

## Rivals who remember you

Rules in `src/knights/rivals/`, tests in `tests/knights/rivals.test.ts`. The numbers are drafts.

The house keeps a ledger of every joust with each of the 21 rivals. Each meeting adds bad blood: 1 for a
win, 2 for a loss, 3 for a loss that ends in the mud. That sets the feud level:

| Level | Called | Bad blood | Extra renown for settling it |
|---|---|---|---|
| 0 | No hard feelings | 0 | – |
| 1 | A bit of needle | 4 | 4 |
| 2 | Bad blood | 9 | 8 |
| 3 | Sworn enemies | 15 | 14 |

- **Before a joust** you see the record ("Fourth time this season. You have won none of them.") and a taunt
  that fits the feud and who is ahead.
- **A Matter of Honour** is with the rival you have the worst feud with, out of those who have beaten you.
  That holds however good they are, so its difficulty changes as your grudges do. With no such feud, the
  opponent is picked as before.
- **Winning it settles the feud,** pays the extra renown and starts them again at 0. Losing makes it worse.
  Beating them anywhere else doesn't settle it.
- **Between seasons** bad blood halves. The record is kept for good.
- **Not remembered:** the odd contests, which have no jousts in them, wandering knights, and the Masked Stranger, because that would give the game away.

Bots rode 60 careers of five seasons with four knights who enter all they can. Each row is for knights
who start at that quality.

| Quality | Sworn enemies after season 1, 3, 5 | Feuds settled | Extra renown, on top of |
|---|---|---|---|
| 35 | 0.2, 1.2, 1.3 | 2.3 | 20 on 421 |
| 45 | 0.2, 0.9, 1.0 | 3.2 | 24 on 634 |
| 55 | 0.1, 0.7, 0.6 | 3.9 | 28 on 942 |
| 65 | 0.0, 0.4, 0.3 | 4.7 | 29 on 1,259 |

Rerun it with `RIVAL_SURVEY=60 npx vite-node tests/knights/rivalBots.ts`.

## Riding for their hat

Rules in `src/knights/rivals/hats.ts`, words in `hatWords.ts`, tests in `tests/knights/hats.test.ts`. The numbers are drafts.

Before some jousts, a rival with a feud dares your knight. Say yes, and the winner wears the loser's hat until it
is won back. **Only hats can be staked,** never crowns, horses or anything else, and saying no costs nothing.

- **Who dares:** a rival at feud level 1, 2 or 3 does it 35%, 60% or 85% of the time. Both riders must be wearing a hat
  of their own, so nobody ever has two trophies. Wandering knights and the Masked Stranger never dare.
- **Winning it back:** there is no asking the second time. A won hat is on the line whenever its wearer rides against
  the house it came from. Any of your knights can bring yours home, and any rider of theirs can take theirs back.
- **Between seasons** hats stay where they are. If a knight leaves your house, any hat they won goes back.
- **How it looks:** a won hat keeps its old house's colours. Whoever lost theirs goes bareheaded. The named knights have
  faces for this in `src/art/knights/people/under.ts`.

A house that rides all it can with its four starting knights, and always says yes, gets about 9 dares in five seasons.
It wins 6 and loses 3, and ends each season with one to three hats on the wrong heads. Rerun it with
`HAT_SURVEY=30 npx vite-node tests/knights/hatBots.ts`.

## Getting hurt

A fall has a 30% chance of a week or two in the infirmary. Nobody dies.

## Is each one worth entering?

Bots rode each one thousands of times. Each cell is the chance of first place, then what it brings the
house on average in crowns after the fee, and in renown. "Quality" is the average of the five stats the
joust reads, or for an odd contest the average of the stats it uses. The eight named knights run from
33 to 56 as jousters.

| Competition | Quality 30 | 40 | 50 | 60 | 70 |
|---|---|---|---|---|---|
| Quarter-Day | 1%, 15, 1 | 5%, 41, 2 | 11%, 77, 4 | 24%, 130, 6 | 40%, 196, 8 |
| Grand | 0%, −19, 2 | 2%, 14, 3 | 4%, 64, 5 | 10%, 148, 8 | 22%, 279, 14 |
| Squeaky Boots | 7%, 20, 1 | 16%, 33, 2 | too good | too good | too good |
| Immovable | 1%, 7, 1 | 4%, 25, 1 | 11%, 53, 2 | 21%, 91, 4 | 38%, 145, 6 |
| Pig Fair | 12%, 17, 1 | 23%, 30, 1 | 37%, 44, 1 | 52%, 59, 2 | 66%, 72, 2 |
| Matter of Honour | 27%, 0, 4 | 38%, 0, 5 | 52%, 0, 7 | 66%, 0, 9 | 76%, 0, 11 |
| Masked Stranger | 7%, 6, 4 | 12%, 11, 5 | 20%, 18, 7 | 31%, 28, 10 | 44%, 39, 13 |
| Trial by Joust | 32%, 33, 0 | 44%, 39, 0 | 57%, 47, 1 | 70%, 54, 1 | 80%, 59, 1 |
| Neighbourly (three knights) | 23%, 57, 5 | 40%, 86, 7 | 58%, 120, 9 | 77%, 153, 11 | 89%, 175, 13 |
| Banners (three knights) | 10%, 64, 7 | 20%, 105, 9 | 34%, 166, 13 | 54%, 246, 18 | 72%, 322, 23 |
| Cheese Round | 6%, 20, 1 | 15%, 40, 2 | 30%, 65, 3 | 48%, 90, 3 | 67%, 111, 4 |
| Garden Party | 4%, 15, 3 | 11%, 26, 5 | 23%, 40, 7 | 40%, 57, 10 | 60%, 74, 12 |
| Hold the Bridge | 0%, 17, 1 | 1%, 30, 2 | 5%, 56, 4 | 14%, 96, 7 | 28%, 141, 10 |
| Ogre's Bridge | 0%, 18, 1 | 0%, 33, 2 | 1%, 63, 3 | 4%, 130, 6 | 12%, 223, 11 |
| Pie-Off | 4%, 14, 1 | 13%, 30, 1 | 25%, 48, 2 | 41%, 67, 3 | 53%, 80, 3 |
| Dragon Dash | 1%, −7, 1 | 5%, 13, 2 | 17%, 43, 4 | 37%, 83, 7 | 59%, 120, 10 |
| Poetry Slam | 1%, 1, 1 | 6%, 5, 4 | 23%, 13, 9 | 48%, 23, 15 | 67%, 30, 19 |
| Hat Shoot | 7%, 26, 1 | 14%, 41, 2 | 26%, 62, 3 | 38%, 80, 3 | 50%, 98, 4 |

Every one is the best choice in its week for some house, and none is always best. Rerun it with
`TOURNEY_SURVEY=80 npx vite-node tests/knights/tourneyBots.ts`.

These are for knights riding without your calls. Reading the rival should lift them once the calls
matter (the cut-over plan's A4).

## For the other pieces

- **The house (A1)** gets one plain result from `settle()`: crowns, renown, experience, hurts and each
  knight's record. Its `id` never changes, so apply each id once. The fee is paid on entry.
- **The ledger** is the house's to keep. Start with `newLedger()`, pass the rivals through `callOut()` before
  `enter()`, and call `noteCompetition()` beside `settle()`, adding its `renown` to the house. Save both
  results together. Noting the same competition twice does nothing. `outlook()` leaves the extra renown out,
  so show it from `fightingTalk()`, which also has the words for before a joust.
- **In the house game** the ledger is the `rivals` section (`src/knights/game/rivals.ts`). `finish()` notes each
  competition, puts the news in the week's diary and pays for a settled feud. Screens ask `talkBefore()` for
  the words before a joust.
- **Hats** are the `hats` section (`src/knights/game/hats.ts`). Before the first pass, `hatPage()` in
  `src/knights/ui/hatDare.ts` shows `hatTalk()` and, for a dare, calls `takeDare()` on a yes. The hats then change heads by themselves. Draw knights and rivals through `asSeen()`;
  `riderIn()` already does. A named knight then has a `look.face` for `portraitArt()`, so use that and not their painted portrait.
- **The save (A3)** stores the competition as it is. Save after `makeCall()` and before showing the
  pass: a reload replays the same pass. Odd contests are the same, with `makeMove()`.
- **The screens (A6)** use `seasonCalendar()`, `refusal()` for why a knight can't enter, `outlook()` for
  honest odds before you do, `nextJoust()` and `makeCall()` to ride, and
  `currentContest()` and `makeMove()` for the odd ones. `nextJoust()` is null in an odd contest, so ask
  `isOver()` whether it has finished.

## Open, for Leon

- Are these the right four odd ones, and which come next?
- Should each odd one get its own scene, with the knights at a table or on a dragon? The lab only has faces and words.
- Is two or three things a week the right amount?
- Should beating a rival in a big final settle a feud too, or only A Matter of Honour?
