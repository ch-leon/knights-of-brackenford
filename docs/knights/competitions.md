# Competitions

Leon's call, 23 December 2026: **a lot of different types of tourneys and competitions to enter**
([bible](bible.md), section 9), **odd ones included**. These are the rules for them. The names, numbers
and mix are drafts. Nothing here is connected to the main game. The four odd ones can be played now at
`#contestlab`, on the screen the house game will use.

- Rules: `src/knights/tourney/`. Every number is in `tuning.ts`, every word in `content.ts`. The odd
  contests' own games are in `src/knights/contest/`, set out the same way.
- The odd contests' screen: `src/knights/contest/screen/`. How to open it is in [contest-screen.md](contest-screen.md).
- Lab: `src/labs/knights/contests/`, opened at `#contestlab`
  (`#contestlab?contest=dragons&knight=iri&seed=12` replays one game).
- Tests: `tourney.test.ts`, `sports.test.ts`, `tourneyBalance.test.ts` and `contest.test.ts` in `tests/knights/`. The bots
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
`shapes.ts`.

## Adding a sport

Each competition has a **shape** (who meets whom) and a **sport** (what happens when they do). A row in
`tuning.ts` names its sport, and is a joust if it doesn't. The [Popinjay](archery.md) joined this
way, and the melee will once it has rules of its own.

A sport is one entry in `sports.ts`, and comes in two kinds:

- **`pair`:** two riders, one winner. Runs in every shape but `contest`. The joust is one.
- **`field`:** everybody in one bout, your knights first, ending in a full finishing order. Runs in the
  `contest` shape. The four odd ones and the Popinjay are these. Riders may take turns: `play()` carries on until you have
  to choose again.

It supplies its calls, how to start and play, what it is called, how good a rider is at it, who won and who
might be hurt. The entry desk, the field, the draw, the prizes, the odds and reloading need no changes.
Only jousts count towards a knight's jousting record. `tests/knights/sports.test.ts` runs a made-up sport of
each kind through every shape.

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

## Archery

**The Popinjay:** one knight against five others, open to any house. Fee 5, first prize 170 crowns and 10
renown. Six archers take turns at one wooden parrot, and whoever knocks off its last feather wins. It uses
Archery, then Piety, then a little Strength, and nobody gets hurt. [Its own page](archery.md) has the rules
and the balance.
## Twists of the day

About one joust in three has a twist, announced with the calendar and the same for everybody riding,
rivals too. The first two weeks of season 1 have none. A season deals its twists from a shuffled deck, so
none comes twice until all ten have been. They are drafts, in `src/knights/tourney/twists.ts`.

Each cell is wins in a hundred at the Cheese Round, over 3,600 of them, riding without your calls. The best
of the eight in each row is in bold, and so is anyone level with them.

| Twist | What it does | Torra | Cael | Pip | Iri | Hesper | Bram | Osric | Aldous |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| None | | 35 | 24 | 9 | **40** | 36 | 33 | 33 | 39 |
| Rain | Every spur tires the horse three times as much | 35 | 22 | 9 | **41** | 36 | 34 | 31 | 39 |
| Thick Fog | Tells mean nothing | 35 | 24 | 9 | **40** | 36 | 33 | 33 | 39 |
| The Duke's Nephew Is Judging | A miss scores 2 | 33 | 27 | 9 | 36 | 32 | 30 | 32 | **37** |
| The Bishop Is Judging | A broken lance scores 3 for Paladins, Templars and Clerics | 28 | 18 | 6 | **47** | 44 | 26 | 40 | 32 |
| Low Bunting | Nobody can aim high | 38 | 24 | 7 | 38 | **39** | 23 | 36 | **39** |
| Wet Paint | Nobody can set their shield | 34 | 29 | 10 | **42** | 36 | 32 | 37 | 38 |
| Second Breakfast | A third of a better rider's lead counts | 29 | 25 | 19 | **31** | 29 | 28 | 28 | 30 |
| Boggy Ground | More Strength than Speed: broken lances only scrape | 27 | 34 | 15 | **50** | 46 | 27 | 44 | 48 |
| Howling Gale | More Speed than Strength: broken lances only scrape | 39 | 15 | 5 | 28 | 40 | 37 | 21 | **42** |
| Hay Everywhere | Falls only crack the shield, so nobody is hurt | 36 | 24 | 9 | **43** | 38 | 32 | 34 | 40 |

- Fog matches None here because these odds are for riding without your calls. It takes away what you would
  gain by reading the rival.
- `twistOf(offer)` gives a screen the title, the announcement and the rule in plain words. `outlook()` counts
  the twist already.
- The house game shows it on the calendar and the entry page (`src/knights/ui/twist.ts`).
- Twists only go on jousts. The other sports have no hook for them yet.
- Horses drawn from a hat is left out until horses have stats.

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
| `guess` | Their tell points anywhere, and means nothing |

A new kind of rule is a line in `Rule` and a line where that rule is applied. It must not throw a die.

## The tent between rounds

Cracked shields and tired horses carry into a rider's next joust in the same competition. In between there
is time for **one job**. Everything is as good as new again at the next competition.

| Job | What it does | Worth most when |
|---|---|---|
| Mend the shield | Every crack goes | It is cracked |
| Rest the horse | It is fresh again, and in the next joust one scrape on a spur breaks the lance | It has been spurred a lot, and you mean to spur again |
| Calm the knight | In the next joust, the first time being out-called would change the hit, less than half of it counts | You don't trust yourself to read the rival |
| Send Pip to spy | The rival's tell in the first pass is certain to be true | You read tells and the rival is hard to read |

Wins in a hundred in the next joust, both riders at 50 in every stat, 10,000 jousts each. "Reads" is a
rider who answers the tell.

| They come in with | Rides | No job | Mend | Rest | Calm | Spy |
|---|---|---:|---:|---:|---:|---:|
| Nothing wrong | Without you | 50 | | | 54 | 50 |
| Nothing wrong | Reads | 61 | | | 64 | 64 |
| Horse spurred twice | Without you | 50 | | 52 | 54 | 50 |
| Horse spurred twice | Reads | 59 | | 64 | 61 | 61 |
| One crack | Without you | 44 | 50 | | 48 | 44 |
| One crack | Reads | 54 | 61 | | 57 | 57 |
| One crack, spurred twice | Without you | 43 | 50 | 46 | 47 | 43 |
| One crack, spurred twice | Reads | 52 | 59 | 57 | 55 | 55 |

- **Rivals carry wear too.** Their squire mends a cracked shield first and otherwise rests a tired horse.
  Your own squire does the same if you never choose, and for any joust you leave to your knights.
- **Rules** are in `src/knights/tourney/tent.ts`, numbers in `TENT_TUNING`. Each finished `Bout` keeps the
  wear in `worn`, and the job sits in the competition's `tent` until that joust is over. No dice are thrown,
  so a reload gives the same joust.
- **For a screen:** `tentNow(competition)` is null unless there is a job to choose, which is before every
  joust of your knight's but their first of the day. `chooseJob()` returns the competition to save, and can
  be called again to change it until the first call. `pointless()` says why a job would be wasted.
- **The screen** is `tentScreen()` in `src/knights/ui/tent.ts`. The house game opens it from
  the results, before each joust but a knight's first (`src/knights/ui/screens/contest.ts`). There, `tentIn(game)` says when and `doJob(game, job)` keeps
  the choice:

  ```ts
  const tent = tentIn(game);
  if (tent) root.append(tentScreen({ tent, onJob: (job) => { save(game = doJob(game, job)); return tentIn(game); }, onRide: openTheJoust }));
  ```
- The odds in the table further down hardly moved: at most two wins in a hundred either way.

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
| Popinjay | 5%, 13, 1 | 11%, 28, 2 | 19%, 47, 3 | 27%, 65, 4 | 35%, 83, 5 |

Every one is the best choice in its week for some house, and none is always best. Rerun it with
`TOURNEY_SURVEY=80 npx vite-node tests/knights/tourneyBots.ts`.

These are for knights riding without your calls. Reading the rival should lift them once the calls
matter (the cut-over plan's A4).

## For the other pieces

- **The house (A1)** gets one plain result from `settle()`: crowns, renown, experience, hurts and each
  knight's record. Its `id` never changes, so apply each id once. The fee is paid on entry.
- **The save (A3)** stores the competition as it is. Save after `makeCall()` and before showing the
  pass: a reload replays the same pass. Every sport works this way: `calls` is all that is kept of an
  unfinished bout.
- **The screens (A6)** use `seasonCalendar()`, `refusal()` for why a knight can't enter, `outlook()` for
  honest odds before you do, then the same four for every sport: `skipToMine()`, `currentBout()`, `playCall()`
  and `isOver()`. `currentBout().sport` says which view to show, and `sportOf()` lists the calls.
  `nextJoust()` names the next bout of two and is null in a `contest`. `makeCall()`, `makeMove()` and `makeShot()`
  are `playCall()` for a joust, an odd contest and the Popinjay, with their own types. The Popinjay's view is
  [`openPopinjay()`](popinjay-screen.md).

## Open, for Leon

- Are these the right four odd ones, and which come next?
- Do the odd contests' scenes suit them? Pies are eaten at a table, dragons are ridden, poems have a stage and hats have scarecrows. They are drafts.
- Is two or three things a week the right amount?
- Lucky Socks works once a competition here. Its first sketch said once a season, which nobody would notice. Right?
- Are twists on a third of jousts the right amount, and may the Grand Tourney have one? It can now.
- Does losing to the same rival again and again start a feud?
