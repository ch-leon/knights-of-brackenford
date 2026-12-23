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

## Traits in the joust

Fifteen traits change how a knight jousts, yours or a rival's. Ten more points in one stat move an even
joust by only one to three wins in a hundred, so a trait bends a rule and never adds to a stat. When one
matters, the pass names it.

Each cell is wins in a hundred, more or less, than the same rider without the trait: 16,000 jousts each,
all five stats equal, in the first joust of a day. "Reads" is a rider who answers the tell. "Seen" is how
often the trait mattered in an even joust.

| Trait | What it does | Even | Even, reads | 40 v 60 | 60 v 40 | Seen |
|---|---|---:|---:|---:|---:|---:|
| Iron Seat | The first fall of the day is only a wobble | +6 | +7 | +5 | +5 | 17% |
| Lucky Socks | One miss a day becomes a scrape | +8 | +7 | +6 | +5 | 55% |
| Lone Wolf | Out-calling the rival is worth half as much again | +4 | +8 | +4 | +2 | 20% |
| Carrot Pockets | Spurring never tires the horse, and a scrape on a spur breaks the lance | +3 | +3 | +3 | +2 | 32% |
| Cool Head | From the last pass on, being out-called costs nothing | +3 | +2 | +2 | +2 | 14% |
| Hothead | When behind: no set shield, and scrapes break the lance | +3 | +2 | +3 | +2 | 14% |
| Daredevil | A cracked shield scores four | +2 | +2 | +2 | +1 | 25% |
| Show-off | When ahead, scrapes break the lance | +2 | +2 | +2 | +1 | 15% |
| Slow Burner | Good hits scrape in the first pass, scrapes break the lance from the last | +1 | +1 | +2 | 0 | 46% |
| Fast Starter | The other way round | −1 | −2 | 0 | −2 | 46% |
| Giant Killer | Halves a better rider's lead in every stat | 0 | 0 | +12 | 0 | 58%, as 40 v 60 |
| Picks on Squires | Scrapes break the lance on a weaker rider, good hits scrape on a better one | 0 | 0 | −8 | +7 | 52%, as 40 v 60 |
| Loose Stirrups | A cracked shield is a fall, unless they set it | −5 | −4 | −3 | −5 | 18% |
| Wobbly Knees | From the last pass on, good hits scrape and their tell is always true | −5 | −5 | −3 | −5 | 26% |
| Hay Fever | In weeks 1 to 3, one good hit a day only scrapes | −8 | −8 | −6 | −7 | 59% |

- The rows are in `src/knights/people/joustTraits.ts`. "A day" is one competition: `Bout.used` carries
  what has been spent from joust to joust.
- `outlook()` counts traits, so the odds before you enter are honest.
- Cracked shields and tired horses still reset between jousts.

### Bending the joust's rules from anywhere else

`src/match/joust/effects.ts` is the one way in, for traits and signature moves now, and for horses, twists of
the day and the tent between rounds later. The joust never asks where an effect came from.

- **`Jouster.effects`** is a list of plain data: a name, the caller's line, when it is on, how many times it
  can be used, and its rules. `asJouster()` in `src/knights/tourney/field.ts` puts a rider's list together,
  so anything new adds to the list there.
- **`Jouster.start`** is the state they ride in with: cracks, spurs and what is already used. A finished
  joust's `condition` is the same shape, so it can be handed straight to the next one.
- **`PassResult.fired`** says which effects changed the pass, with the words for a pop-up.
- **`allowedCalls(match, side)`** says which calls to grey out. A rider told to make a barred call makes
  another one instead, and the effect says so.

| Rule | Bends |
|---|---|
| `turn` | One outcome into another, for their lance or the one hitting them |
| `worth` | What an outcome scores |
| `bar` | Which calls they can make |
| `edge` | What out-calling the rival, or being out-called, is worth |
| `tire` | How fast spurring tires the horse |
| `gap` | How much of a better rival's lead counts |
| `tell` | How often their tell is true |

A new kind of rule is a line in `Rule` and a line where that rule is applied. It must not throw a die.

**Something the rider asks for** has `asked` on its effect and is off until then. A call carries it as plain
text, `high+long-goodbye`, so a list of calls is still all a save needs. `askable(match, side)` says what
the button can offer and with which calls. Asking spends it even if nothing comes of it, and the pop-up
then has `flop`. Riders nobody is calling for ask when `asked` holds, which throws no die.

## Signature moves

A knight who keeps winning the same way earns a move with a name. It bends one thing for one pass, once a
competition, and you choose when. Rivals have them too. Every joust won counts towards exactly one move.

Each cell is wins in a hundred more than the same rider without the move, measured as for the traits above.
"Reads" also spends the move at the first chance. "Worked" is how often it was used and changed something,
in even jousts.

| Move | Earned by | What it does | Even | Even, reads | 40 v 60 | 60 v 40 | Worked |
|---|---|---|---:|---:|---:|---:|---:|
| The Long Goodbye | 5 falls from Aim high | With Aim high, any solid hit is a fall | +10 | +8 | +11 | +6 | 25% |
| The Runaway Wardrobe | 3 falls from Spur on | With Spur on, a scrape or a broken lance cracks the shield | +7 | +6 | +7 | +4 | 35% |
| Closed for Lunch | 2 falls from Set shield | With Set shield, the rival can do no better than a scrape | +5 | +5 | +5 | +3 | 25% |
| The Unwanted Encore | 3 wins in sudden death or by the judges | From the last pass on, out-calling the rival is worth three times as much | +4 | +9 | +4 | +2 | 19% |
| The Second Breakfast | 2 wins on points from behind | When behind, a broken lance scores four | +4 | +4 | +4 | +3 | 13% |
| The Tin Opener | 2 wins on points with two cracked shields | A scrape cracks the shield instead | +7 | +6 | +8 | +4 | 28% |
| Nobody Home | 4 wins on points with the rival on one or none | A lance that would break on them misses instead | +7 | +6 | +7 | +5 | 30% |
| The Sensible Option | 10 other wins on points | A miss breaks the lance anyway | +6 | +5 | +6 | +4 | 26% |

- The rows are in `src/knights/people/moves.ts`. The first move takes about 12 wins, whoever the knight is.
- The best three or four rivals have a move from the first day, each a different one. The rest earn theirs: in
  twelve careers where a house of three entered all it could, 4 to 6 of the 21 had one after the first season and 8 to
  15 after the fifth.
- `makeCall(competition, call, move)` spends it. `CompetitionResult.ways` says how everybody won. The
  house adds up your knights' in `applyResult`, gives them the move and puts it in the week's news. The game
  adds up the rivals' in `rivalWays`, and `withMoves` hands theirs out.
- Not done yet: a button on the joust screen. Until there is one, a knight uses a move only in jousts you leave to them.

## Getting hurt

A fall has a 30% chance of a week or two in the infirmary. Nobody dies.

## Is each one worth entering?

Bots rode each one thousands of times. Each cell is the chance of first place, then what it brings the
house on average in crowns after the fee, and in renown. "Quality" is the average of the five stats the
joust reads, or for an odd contest the average of the stats it uses. The eight named knights run from
33 to 56 as jousters.

| Competition | Quality 30 | 40 | 50 | 60 | 70 |
|---|---|---|---|---|---|
| Quarter-Day | 1%, 13, 1 | 4%, 36, 2 | 11%, 72, 3 | 23%, 128, 6 | 40%, 194, 8 |
| Grand | 0%, −22, 2 | 1%, 7, 3 | 4%, 54, 5 | 10%, 141, 8 | 21%, 271, 13 |
| Squeaky Boots | 8%, 20, 1 | 16%, 33, 2 | too good | too good | too good |
| Immovable | 1%, 6, 1 | 3%, 22, 1 | 9%, 50, 2 | 20%, 88, 4 | 35%, 138, 6 |
| Pig Fair | 11%, 17, 1 | 22%, 29, 1 | 37%, 44, 1 | 51%, 58, 2 | 65%, 71, 2 |
| Matter of Honour | 27%, 0, 4 | 38%, 0, 5 | 50%, 0, 7 | 64%, 0, 9 | 76%, 0, 11 |
| Masked Stranger | 6%, 5, 3 | 9%, 8, 4 | 16%, 15, 6 | 26%, 23, 8 | 36%, 32, 11 |
| Trial by Joust | 31%, 32, 0 | 42%, 38, 0 | 57%, 47, 1 | 70%, 53, 1 | 80%, 59, 1 |
| Neighbourly (three knights) | 22%, 55, 5 | 39%, 85, 7 | 57%, 118, 9 | 75%, 151, 11 | 88%, 173, 13 |
| Banners (three knights) | 8%, 57, 6 | 18%, 97, 9 | 31%, 152, 12 | 50%, 231, 17 | 69%, 308, 22 |
| Cheese Round | 6%, 19, 1 | 15%, 38, 2 | 29%, 64, 3 | 48%, 90, 3 | 66%, 110, 4 |
| Garden Party | 4%, 14, 3 | 10%, 25, 4 | 21%, 40, 7 | 39%, 57, 10 | 59%, 74, 12 |
| Hold the Bridge | 0%, 16, 1 | 1%, 27, 2 | 5%, 53, 4 | 14%, 94, 7 | 28%, 140, 10 |
| Ogre's Bridge | 0%, 18, 1 | 0%, 31, 2 | 0%, 57, 3 | 3%, 121, 6 | 11%, 215, 11 |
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
- Lucky Socks works once a competition here. Its first sketch said once a season, which nobody would notice. Right?
- A knight keeps the first signature move they earn. Should a later one be able to replace it?
- Does losing to the same rival again and again start a feud?
