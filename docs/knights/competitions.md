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

## Every house rides its own way

Each rival house has one riding habit, shared by its three riders and kept all career. It changes which
calls they lean towards, never their stats, and you learn it by riding against them. The words and numbers
are drafts, in `src/knights/rivals/styles.ts`.

| Style | The habit | Ignored | Habit only | Tell only | Both |
|---|---|---:|---:|---:|---:|
| None, to compare | | 50% | | 60% | |
| Second Helpings | Same call again | 51% | 57% | 60% | 63% |
| Borrowed Moves | Copies your last call | 50% | 58% | 61% | 63% |
| No Need to Rush | Hardly ever spurs | 50% | 56% | 59% | 61% |
| Late Risers | Shield in the first pass, spurs from the last pass on | 50% | 57% | 61% | 64% |
| By the Books | Level: spur. Ahead: shield. Behind: high | 49% | 60% | 59% | 63% |
| Too Good to Be True | Drops a call that worked, sticks with one that didn't | 50% | 53% | 60% | 63% |
| Straight to Your Face | Aims high | 52% | 59% | 60% | 62% |

Each cell is how often you beat a rider exactly as good as you, over 48,000 jousts. "Both" answers the tell
unless it is the bluff that would hide the habit. So knowing a house adds 2 to 4 wins in a hundred to
reading the tell, and is worth 2 to 11 to somebody who never looks at the tell at all. Nobody can do much
better: weighing up every lean and tell exactly wins at most 64%. Rerun it with
`STYLE_SURVEY=6000 npx vite-node tests/knights/styleBots.ts`.

- **Finding out.** After 2 jousts against a house, all riders together, `fightingTalk().riding` is a rumour.
  After 6 it is the habit, by name. A busy house of four knights has a rumour about nearly all seven by the
  end of the first season and knows about four of them properly.
- **The letters are a clue.** Each style belongs to one of the seven lords and ladies who write to you: the
  one who trusts cows never hurries, and the one who sleeps till noon starts slowly. `dealStyles()` deals
  with the same dice as the letters do, so keep the two lists in the same order.
- **The Masked Stranger** keeps their house's habit when they come from one, and nothing gives it away in words.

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

`src/match/joust/effects.ts` is the one way in, for traits now and for horses, twists of the day, the tent
between rounds and signature moves later. The joust never asks where an effect came from.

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
| `lean` | Which call they are likely to make when left to themselves. Never pops up |

A new kind of rule is a line in `Rule` and a line where that rule is applied. It must not throw a die.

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
- Should beating a rival in a big final settle a feud too, or only A Matter of Honour?
