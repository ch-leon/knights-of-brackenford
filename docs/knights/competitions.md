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
- Tests: `tourney.test.ts`, `sports.test.ts`, `tourneyBalance.test.ts`, `contest.test.ts`,
  `meleeCalendar.test.ts` and `siegeCalendar.test.ts` in `tests/knights/`. The bots that check the balance are in `tourneyBots.ts` and `contestBots.ts` beside them.

## How a season works

Twelve weeks, all announced on the first day so you can plan. Weeks 4 and 8 have a Quarter-Day Tourney
and week 12 has the Grand Tourney. An ordinary week has two other competitions and a big week has one
beside the main event. A knight can only be in one place, so who goes where is the puzzle.
Once a season the house can add [a tourney of its own](hosting.md).

## Harder each season

Leon's call, 26 December 2026. Your knights get better every season, so the competitions do too. Every level goes up **half a point
each season** after the first: a Quarter-Day is 50 in season one, 50.5 in season two and 54.5 in season ten. It is `harder` in
`tuning.ts`, and `numbersOf(offer)` adds it, so ask there and never read a level from the table when there is an offer to hand.

- **The level decides who turns up.** Better rivals come, and better wandering knights make up the numbers. The entry page already shows
  who is coming and your chances against them. Fees, prizes and who may enter stay the same.
- **Not the Squeaky Boots Cup,** which is for beginners whatever the year, **or a tourney of your own,** which goes by the purse you put up.
- **The race to the Grand Tourney** counts stars from the level in the table, so no competition is worth more later on.
- **It stops nine points up,** in season nineteen. That limit is a first guess: the live rule has been measured for ten seasons.

What it does to a house is in [balance.md](balance.md#half-a-point-harder-each-season).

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

Some are ridden on ground of their own, from a bridge to a rose garden:
see [the joust screen](joust-screen.md#fields).

To add one, add a row to `tuning.ts` and one to `content.ts`. A new way of running one is a few lines in
`shapes.ts`.

## Adding a sport

Each competition has a **shape** (who meets whom) and a **sport** (what happens when they do). A row in
`tuning.ts` names its sport, and is a joust if it doesn't. The [Popinjay](archery.md) and the
[melee](melee.md) joined this way.

A sport is one entry in `sports.ts`, and comes in two kinds:

- **`pair`:** two riders, one winner. Runs in every shape but `contest`. The joust is one.
- **`field`:** everybody in one bout, your knights first, ending in a full finishing order. Runs in the
  `contest` shape. The four odd ones, the Popinjay, the melee and the castle are these. Riders may take turns: `play()`
  carries on until you have to choose again.

A row marked `asHouse` is house against house: the rivals all come from one other house, and yours is paid
once however many knights went. A house with too few riders hires a wandering knight and lends them its colours.

It supplies its calls, how to start and play, what it is called, how good a rider is at it, who won and who
might be hurt. The entry desk, the field, the draw, the prizes, the odds and reloading need no changes.
`start()` is also told the day: which competition it is, and what each rider has already used up. What `result()`
gives back as `used` is kept for their next bout.
Only jousts count towards a knight's jousting record. `tests/knights/sports.test.ts` runs a made-up sport of
each kind through every shape.

## The four odd ones

One knight each, against four others, open to any house. They use the stats the joust mostly forgets,
so the best jouster is rarely the best at these.

| Contest | Rounds | Stats (careful, middling, daft) | What makes it its own game | Fee | First prize |
|---|---|---|---|---|---|
| The Great Pie-Off | 5 | Defense, Strength, Strength | Fullness climbs, and one bad pie finishes you. You keep your score | 5 | 140 crowns, 5 renown |
| The Dragon Dash | 4 | Piety, Defense, Speed | Annoy the dragon too much and it wanders off with most of the lap, then forgives you | 15 | 190 crowns, 14 renown |
| The Poetry Slam | 4 | Piety, Speed, Piety | The crowd wants something different each verse, and the same bit twice running scores a third less | Free | 40 crowns, 25 renown |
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

## The melee

**The Great Muddy Melee:** four of yours on foot against four from one other house, open to any house with
four knights to send. Fee 5 each. The winning house gets 320 crowns and 20 renown, and the other gets 40
crowns and 3 renown for the laundry. You say where your four stand, then there is a call for each beat: a
shout, or nothing. Each time a knight is floored there is a 10% chance of a week in the infirmary, so about
one trip in three brings somebody home hurt. [Its own page](melee.md) has the rules and the balance.

## The Wooden Castle

**The Wooden Castle:** five of yours storm a castle made of planks, and five from one other house hold it. Open to
any house with five knights to send, and built once a season at most. Fee 5 each. Taking it pays 420 crowns and 28
renown, and leaving it standing pays 50 crowns and 4 renown. You give all five a job, then there is a call for each
beat: a shout, or nothing. Each time a knight is put out of it there is an 8% chance of a week in the infirmary.
It is a day out for Archers and Berserkers. [Its own page](siege.md) has the rules and the balance. All draft.

`yearly: true` on a row in `tuning.ts` is what keeps it to once a season. It turns up in about 97 seasons in 100.
A season has the same number of competitions as before, so the others give way a little: the melee now misses 4
seasons in 100, and a season has about 16 jousts where it had 17.

## Who you meet

Seven rival houses of two to five named riders each. They start with three. Riders are bought, signed, let go and retire, and
what a house does with its week is on [a page of its own](houses.md). Now and then a wandering knight makes up the numbers. Nobody wears your colours.

They live in the save, in the `houses` section (`src/knights/houses/`). The seed deals them once, as a house is
founded, and a house saved before this gets the same people it already knew the first time it is opened.

- **Ask the game who they are:** `rivalsOf(game)` for all seven houses, `ridersNow(game)` with the moves they have
  earned, and `houseOfRider(game, id)` for where one of them rides today. `rivalHouses()` only deals them, for a new
  house, the labs and the bots.
- **An id is for life and says nothing about a house.** Feuds, hats and race points are kept by rider id, so they stay with
  a rider who moves. Never read a house out of an id: a test looks for that.
- **What you know of a house's riding** stays with the house. A rider who moves takes their own record and any feud along, and
  `moveRival()` leaves the jousts they rode there behind.
- **`isPassing()`** is somebody hired for the day, or the Masked Stranger. Their ids are used again for other people, so
  nothing may be remembered by them.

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

- Five of the eight named knights have one: Torra an Iron Seat, Cael is a Slow Burner, Pip a Giant Killer, Bram a
  Hothead and Osric has a Cool Head. Against the other seven, Pip now wins 38% of jousts, up from 27%, and
  the rest win between 44% and 58%.
- The rows are in `src/knights/people/joustTraits.ts`. "A day" is one competition: `Bout.used` carries
  what has been spent from joust to joust.
- `outlook()` counts traits, so the odds before you enter are honest.

### Bending the joust's rules from anywhere else

`src/match/joust/effects.ts` is the one way in, for traits and signature moves now, and for horses, twists of
the day and the tent between rounds later. The joust never asks where an effect came from.

- **`Jouster.effects`** is a list of plain data: a name, the caller's line, when it is on, how many times it
  can be used, and its rules. `asJouster()` in `src/knights/tourney/sports.ts` puts a rider's list together,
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
| `lean` | Which call they are likely to make when left to themselves. Never pops up |

A new kind of rule is a line in `Rule` and a line where that rule is applied. It must not throw a die.

**Something the rider asks for** has `asked` on its effect and is off until then. A call carries it as plain
text, `high+long-goodbye`, so a list of calls is still all a save needs. `askable(match, side)` says what
the button can offer and with which calls. Asking spends it even if nothing comes of it, and the pop-up
then has `flop`. Riders nobody is calling for ask when `asked` holds, which throws no die.

## What they ride with

Every jouster has a horse, armour, a shield, a lance and a saddle, and each is good at one thing and bad at another. Yours come from
the house's armoury, or the old set. See [armoury.md](armoury.md).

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
- The joust screen has a button for it. A knight you leave to ride alone uses theirs without being told.

## The tent between rounds

Cracked shields and tired horses carry into a rider's next joust in the same competition. In between there
is time for **one job**. Everything is as good as new again at the next competition.

| Job | What it does | Worth most when |
|---|---|---|
| Mend the shield | Every crack goes | It is cracked |
| Rest the horse | It is fresh again, and in the next joust one scrape on a spur breaks the lance | It has been spurred a lot, and you mean to spur again |
| Calm the knight | In the next joust, the first time being out-called would change the hit, less than half of it counts | You don't trust yourself to read the rival |
| Send Pip to spy | The rival's tell in the first pass is certain to be true | You read tells and the rival is hard to read |
| Swap to the spare | Whatever they packed goes on, and what it replaces goes in the bag ([armoury.md](armoury.md#getting-ready)) | They packed the answer to this rival |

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
- **The spare** is only offered to somebody who packed one. A swap is written on the `Bout` as `swapped`, and `kitOn()` works out what they have on from that.
- The odds in the table further down hardly moved: at most two wins in a hundred either way.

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
- **Their face says it first.** `fightingTalk` also gives the rival's temper, and `inTemper(rival, temper)` draws it:

  | Temper | When | What you see |
  |---|---|---|
  | Bruised | You knocked them off last time, up to 4 weeks ago | Black eye, and a bandage or a dented helmet |
  | Smug | They are ahead, or level and they won the last one | A smirk and a rosette |
  | Nervous | They are not ahead, and it is not yet bad blood | Wide eyes and the shakes. Never sweat: in the lists that means easy to read |
  | Furious | They are not ahead, and it is bad blood or worse | Red in the face, with steam |

  The first that fits wins. Strangers, the Masked Stranger and anyone you have settled with look as they usually do.
  See any crowd in any temper at `/#recruitlab?view=gallery&temper=smug`.
- **Between seasons** bad blood halves. The record is kept for good.
- **Not remembered:** the odd contests, which have no jousts in them, wandering knights, and the Masked Stranger, because that would give the game away.

### Who is the Masked Stranger?

**Draft.** The rules are in [`rivals/stranger.ts`](../../src/knights/rivals/stranger.ts) and the words in `strangerWords.ts`.

- **Under the mask** is one of the 21 rivals, somebody who has left your house (35% if anybody has) or, one time in ten, the baker.
- **Every meeting gives a true clue,** before the joust: how they are built, then which half
  of the alphabet their name is in, then their class, then whose colours they wear. Two clues leave three or four people and four
  usually leave one. After that there is nothing new to learn, only a mask to knock off.
- **Beating them is the reveal.** It goes in the week's diary. Then somebody new puts the mask on, and nobody is caught twice.
- **A case lasts until it is solved.** The Stranger comes about twice a season, so it can run into the next, with the same face.
- **It is your house's secret.** Every reveal swears you to silence, so the Crier never prints a name.
- **Fresh bread is not a clue.** The Crier and the names knights earn mention it whoever it is.
- **The joust is as hard as before,** and pays the same. How well they ride comes from the field and not from who they are,
  so never show the Stranger's class or stats as if they were a clue.

**The case so far** ([`ui/screens/stranger.ts`](../../src/knights/ui/screens/stranger.ts)) lists every clue, everybody it could still be, and
who it was before. It opens from the Stranger's entry page, result and calendar card, and any screen can add `caseButton(desk, from)`.
The result page now says the clue or the reveal, and any news of a feud. `talkBefore(game)` has the clue before the joust, but no page shows it yet.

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

## The race to the Grand Tourney

Rules in `src/knights/tourney/circuit.ts`, tests in `circuit.test.ts` and `gameCircuit.test.ts`. The numbers are drafts.

Every competition gives points, to rivals as well as to your knights. The first seven in the table at the end
of week 11 have a place in the Grand Tourney. The eighth place is always kept for a local hero.

| Jousts won in one competition | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|
| Points for each star | 0 | 2 | 5 | 9 | 12 | 15 | 18 |

- **A point for turning up,** once a competition, on top of those.
- **Stars** are how hard it is: one for the Pig Fair, two from level 45, three from level 55 and for the Quarter-Day.
- **Odd contests** go by place: 9, 5 and 2 for each star.
- **What you skip is ridden without you.** Nobody is in two places in one week, and the eight best rested
  rivals left over ride a knockout in the next county, worth two stars. If only four to seven are rested it is a knockout for four, and with fewer there isn't one. Without it the best riders hardly score, because most of
  what comes to you is too easy for them, and the Grand Tourney's field came out 10 rating points weaker.
- **The Masked Stranger** never scores, because the table would say who they are. Your knight does.
- **A tie goes to your knight.** The clerk drinks at your tavern.
- **The local hero** is one of yours, whoever you choose, if none of your knights with a place is free to ride.
  Otherwise it is somebody passing through. So missing out never ends a season early.
- **If somebody with a place stays away,** it goes to the next in the table. Three of yours can ride at most.

Four knights of the same quality took turns over 150 seasons of jousts, riding without calls:

| Quality | Earned a place, entering all they can | Earned a place, entering one a week | Best knight finished | Wins the Grand Tourney |
|---|---|---|---|---|
| 30 | 9% | 1% | 12th | 0% |
| 40 | 26% | 7% | 9th | 1% |
| 50 | 61% | 29% | 7th | 4% |
| 60 | 91% | 64% | 5th | 12% |
| 70 | 100% | 83% | 3rd | 35% |

The last two columns are for entering all they can. It takes about 56 points to come seventh.

A new house that sends its best to everything, without calls, earned a place in 20 of 24 first seasons.
Rerun the table with `RACE_SURVEY=150 npx vite-node tests/knights/circuitBots.ts`.

## Getting hurt

A fall has a 30% chance of a week or two in the infirmary, and twice that for a Spent rider. Nobody dies.

## Tired legs

**Draft numbers, corrected by the bots.** Rules in `src/knights/tourney/legs.ts`, numbers in `tuning.ts` (`legs`), who is how tired in
`src/knights/game/legs.ts`, tests in `legs.test.ts`. The [spec](release-1/your-knights.md#tired-legs) is part of Release 1.

| Word | How it happens | What it does |
|---|---|---|
| Fresh | Two weeks at home after a ride | Nothing |
| Fine | Riding every other week | Nothing |
| Tired | Riding two weeks running | 5 off every stat in competitions |
| Spent | Riding three weeks running or more | 15 off, and twice the chance of being hurt |

- **Behind the words is a number.** A joust, melee or castle adds 30, an odd contest 10 and a week on a quest 15. A week at home, in
  bed or not, takes off 25, or 20 for anybody over 35. It stops at 100, so two weeks at home make anybody Fine.
- **The liege's errands** neither tire nor rest anybody. With a map room a knight can ride twice in a week, and tires twice.
- **The bots moved two numbers.** The spec had 4 and 10 off. At that, the busiest knight still rode 8.6 times a season, not 8 or fewer.
- **You are told first.** The entry page has the word on every knight, counts it in the odds and the rating, picks for you by it, and
  says who this would leave Tired or Spent. Your knights says how many weeks at home would put it right.
- **The entry desk judges a knight rested,** so nobody can be worn down until they are bad enough for the Squeaky Boots Cup.
- **Rivals tire by the same rules.** A Tired one is less likely to come, a Spent one stays at home if there is any choice, and the entry
  page says so when one comes tired. The Masked Stranger never looks it.
- **One map holds everybody,** by rider id, in the `legs` section of the save, so it stays with a rider who changes house. For what
  is on the page use `legsIn(game, id)`; `ridersNow(game)` already has it for rivals.

## Is each one worth entering?

Bots rode each one thousands of times. Each cell is the chance of first place, then what it brings the
house on average in crowns after the fee, and in renown. "Quality" is the average of the five stats the
joust reads, or for the others the average of the stats they use. The eight named knights run from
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
| Neighbourly (three knights) | 15%, 42, 4 | 28%, 66, 5 | 46%, 98, 8 | 65%, 132, 10 | 80%, 160, 12 |
| Banners (three knights) | 8%, 57, 6 | 17%, 94, 8 | 31%, 151, 12 | 50%, 229, 17 | 68%, 303, 22 |
| Cheese Round | 6%, 20, 1 | 15%, 40, 2 | 30%, 65, 3 | 48%, 90, 3 | 67%, 111, 4 |
| Garden Party | 4%, 15, 3 | 11%, 26, 5 | 23%, 40, 7 | 40%, 57, 10 | 60%, 74, 12 |
| Hold the Bridge | 0%, 17, 1 | 1%, 30, 2 | 5%, 56, 4 | 14%, 96, 7 | 28%, 141, 10 |
| Ogre's Bridge | 0%, 18, 1 | 0%, 33, 2 | 1%, 63, 3 | 4%, 130, 6 | 12%, 223, 11 |
| Pie-Off | 4%, 14, 1 | 13%, 30, 1 | 25%, 48, 2 | 41%, 67, 3 | 53%, 80, 3 |
| Dragon Dash | 1%, −7, 1 | 5%, 13, 2 | 17%, 43, 4 | 37%, 83, 7 | 59%, 120, 10 |
| Poetry Slam | 1%, 1, 1 | 6%, 5, 4 | 22%, 13, 9 | 45%, 22, 15 | 65%, 29, 19 |
| Hat Shoot | 7%, 26, 1 | 14%, 41, 2 | 26%, 62, 3 | 38%, 80, 3 | 50%, 98, 4 |
| Popinjay | 5%, 13, 1 | 11%, 28, 2 | 19%, 47, 3 | 27%, 65, 4 | 35%, 83, 5 |
| Muddy Melee (four knights) | 4%, 32, 4 | 10%, 47, 5 | 26%, 93, 8 | 52%, 166, 12 | 78%, 239, 16 |
| Wooden Castle (five knights) | 1%, 27, 4 | 7%, 52, 6 | 35%, 153, 12 | 69%, 280, 21 | 91%, 362, 26 |

Every one is the best choice in its week for some house, and none is always best. Rerun it with
`TOURNEY_SURVEY=80 npx vite-node tests/knights/tourneyBots.ts`.

These are for knights riding without your calls. Reading the rival should lift them once the calls
matter (the cut-over plan's A4).

## The report card

`npm run contests` prints it in about half a minute. The table above uses riders whose stats are all equal.
This one uses the knights you can really hire, so it can see one class doing worse than another:

- **Who wins what:** first places for each class in each competition, with a star where a class is good at it.
  "Good at it" means winning at least 10% more often than the average class allowed in, beyond luck.
- **Worth the week?** How often each one is the best thing on, for a prospect, a solid hand and a star.
- **Five seasons:** crowns, renown, wins and hurts for Torra, Cael, Pip and Aldous, who hire nobody and
  improve as fast as the rivals do. It is a yardstick for the competitions. For the money and training of a real
  house, see [house.md](house.md).

Any new sport joins the card by joining the calendar. On 23 December 2026, with the fourteen jousts and the
four odd ones:

| Class | Wins against the average class | Good at |
|---|---|---|
| Commander | 129% | 16 of the 17 it may enter |
| Squire | 122% | 8 of 16 |
| Paladin | 119% | 14 of 17 |
| Templar | 106% | 5 of 17 |
| Crusader | 104% | 8 of 17 |
| Archer | 75% | The Hat Shoot |
| Berserker | 73% | The Great Pie-Off |
| Cleric | 72% | The Poetry Slam |

The Wooden Castle was added after that table. On its own, over 150 castles a class, Berserkers win 35% more often than
the average class and Archers 15% more, so both now have two. Clerics win 22% less often when all five are Clerics,
but one Cleric in a mixed five is the best swap there is ([siege.md](siege.md)).

**The rule:** every class has a competition it is good at. `reportCard.test.ts` fails if one doesn't. Clerics had
none until the Poetry Slam's daft move was changed from Melee to Piety, which took them from 18% of first places
there to 41%.

## For the other pieces

- **The house (A1)** gets one plain result from `settle()`: crowns, renown, experience, hurts and each
  knight's record. Its `id` never changes, so apply each id once. The fee is paid on entry.
- **The ledger** is the house's to keep. Start with `newLedger()`, pass the rivals through `callOut()` before
  `enter()`, and call `noteCompetition()` beside `settle()`, adding its `renown` to the house. Save both
  results together. Noting the same competition twice does nothing. `outlook()` leaves the extra renown out,
  so show it from `fightingTalk()`, which also has the words for before a joust.
- **In the house game** the ledger is the `rivals` section (`src/knights/game/rivals.ts`). `finish()` notes each
  competition, puts the news in the week's diary and pays for a settled feud. Screens ask `talkBefore()` for
  the words before a joust. `talkCard()` in `src/knights/ui/rivalTalk.ts` draws them, once you have met.
- **Hats** are the `hats` section (`src/knights/game/hats.ts`). Before the first pass, `hatPage()` in
  `src/knights/ui/hatDare.ts` shows `hatTalk()` and, for a dare, calls `takeDare()` on a yes. The hats then
  change heads by themselves. Draw knights and rivals through `asSeen()`; `riderIn()` already does. A named knight
  then has a `look.face` for `portraitArt()`, so use that and not their painted portrait.
- **The race** is the `circuit` section of the house game (`src/knights/game/circuit.ts`). It moves on as each week
  ends, and puts news in the diary when a knight gains or loses a place. Screens draw `raceIn(game)` for the table,
  `pointsShort()` for "3 points short", and `starsOf()` for what a competition is worth. `whyNot()` and
  `whyNotEnter()` already refuse a knight with no place.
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

- Should a new season start everybody Fresh? Now the winter counts for nothing, so whoever rode in the Grand Tourney starts the year on those legs.
- Are these the right four odd ones, and which come next?
- Do the odd contests' scenes suit them? Pies are eaten at a table, dragons are ridden, poems have a stage and hats have scarecrows. They are drafts.
- Is two or three things a week the right amount?
- Lucky Socks works once a competition here. Its first sketch said once a season, which nobody would notice. Right?
- A knight keeps the first signature move they earn. Should a later one be able to replace it?
- Are twists on a third of jousts the right amount, and may the Grand Tourney have one? It can now.
- Is seven places and a local hero the right split, and should the hero be your choice or the best of yours?
- Should beating a rival in a big final settle a feud too, or only A Matter of Honour?
