# Competitions

Leon's call, 23 December 2026: **a lot of different types of tourneys and competitions to enter**
([bible](bible.md), section 9). These are the rules for them. The names, numbers and mix are drafts.
Nothing here has a screen yet or is connected to the main game.

- Rules: `src/knights/tourney/`. Every number is in `tuning.ts`, every word in `content.ts`.
- Tests: `tests/knights/tourney.test.ts`. The bots that check the balance are in `tourneyBots.ts` beside it.

## How a season works

Twelve weeks, all announced on the first day so you can plan. Weeks 4 and 8 have a Quarter-Day Tourney
and week 12 has the Grand Tourney. An ordinary week has two other competitions and a big week has one
beside the main event. A knight can only be in one place, so who goes where is the puzzle.

## The fourteen so far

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
`shapes.ts`. All fourteen are jousts for now. The melee and archery will join the same calendar once
each has rules of its own.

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
- `makeCall(competition, call, move)` spends it. `CompetitionResult.ways` says how everybody won. Whoever
  keeps the career adds those up with `addWays`, asks `moveEarned` and puts the answer on the knight as
  `move`. `withMoves` does the same for rivals.
- Not done yet: a button on the joust screen, and the house keeping count. Until then only the best rivals use moves.

## Getting hurt

A fall has a 30% chance of a week or two in the infirmary. Nobody dies.

## Is each one worth entering?

Bots rode each one thousands of times. Each cell is the chance of first place, then what it brings the
house on average in crowns after the fee, and in renown. "Quality" is the average of the five stats the
joust reads. The eight named knights run from 33 to 56.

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

Every one is the best choice in its week for some house, and none is always best. Rerun it with
`TOURNEY_SURVEY=80 npx vite-node tests/knights/tourneyBots.ts`.

These are for knights riding without your calls. Reading the rival should lift them once the calls
matter (the cut-over plan's A4).

## For the other pieces

- **The house (A1)** gets one plain result from `settle()`: crowns, renown, experience, hurts and each
  knight's record. Its `id` never changes, so apply each id once. The fee is paid on entry.
- **The save (A3)** stores the competition as it is. Save after `makeCall()` and before showing the
  pass: a reload replays the same pass.
- **The screens (A6)** use `seasonCalendar()`, `refusal()` for why a knight can't enter, `outlook()` for
  honest odds before you do, and `nextJoust()` and `makeCall()` to ride.

## Open, for Leon

- Which odd ones do you want? See bible section 9.
- Is two or three things a week the right amount?
- Lucky Socks works once a competition here. Its first sketch said once a season, which nobody would notice. Right?
- A knight keeps the first signature move they earn. Should a later one be able to replace it?
- Does losing to the same rival again and again start a feud?
