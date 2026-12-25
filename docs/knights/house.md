# The house

The rules that hold the game together: your knights, your purse, and the weeks going by. This is step A1
of the [cut-over plan](cutover-plan.md). The numbers are drafts. There is no screen yet, and nothing is saved yet.

- Rules: `src/knights/house/`. Every number is in `tuning.ts`, every word in `words.ts`.
- Tests: `tests/knights/house.test.ts`. The bots that check the money are in `houseBots.ts` beside it.

## The rules

**A new house** has Torra, Cael, Pip and Aldous, and 400 crowns, which is four weeks of their wages and a
bit over. The most it can hold is 12 knights.

**A knight does one thing a week:** ride, go on a quest, mend, or train. Training is what happens when they
have nothing else on. Up to the age of 27 it gives two points a week, or up to three in a town with good yards. Riding teaches about as much, but only if you win: one
point for each joust ridden, one more for winning it, and half a point for putting the other rider on the ground.
The stats a class needs come up most, and nothing goes past the knight's ceiling.

**Being hurt** works one way, whatever did it. A knight hurt for two weeks misses the next two whole weeks.
A second knock never makes it shorter. Nobody dies.

**Light duties** are one gentle job a week for a hurt knight. You choose it, and are asked again each week.

| Job | What it brings |
|---|---|
| Mind the tavern | 8 crowns |
| Coach a beginner | One more point that week for a knight who is at home and at least 10 overall below the coach |
| Write their memoirs | 1 renown |

In the game, an Infirmary button appears beside the village while somebody is hurt, and on the infirmary if there is one.

Each is less than a fit knight's week, and none of them slows the healing. The job is paid when the week ends. If the pupil
rides out in the meantime, the lesson is lost. While wages are owed there are no lessons.

Before the village paid its way, 60 bot houses played 6 seasons. A house had three or four hurt weeks a season to fill. Spending every one of them in the
tavern changed what it had saved by less than 5% either way, and spending them on memoirs added about 2% to its renown.

**Wages** go out every week, to the hurt and the away too. A wage only changes with a new [contract](contracts.md), so bringing on
your own is cheaper than hiring until theirs runs out.

**If you can't pay,** the wages are owed. Until they are paid nobody trains, nobody new will join, and the
house loses 2 renown a week. Nobody leaves over it, though nobody signs a new contract either, and hurt knights still mend. Three things stop it becoming a trap:

- Wages never take your last 60 crowns, so there is always an entry fee.
- You never owe more than two weeks. The rest is forgiven.
- You can let a knight go, down to your last one.

**Traits** change some of this. Their numbers are all in `src/knights/people/habits.ts`:

| Trait | At home |
|---|---|
| Takes Notes | Trains a quarter faster |
| Perfectionist | Trains a quarter faster, but learns half as much from a competition they lost a joust in |
| Heavy Sleeper | Sleeps through one week's training in five |
| Mother Hen | The two youngest train a quarter faster while they are at home and well |
| Thick Skull | Hurt for a week less, but never under a week |
| Glass Jaw, Daredevil | Hurt for a week more |
| Healing Hands | While they are at home and well, everyone in the infirmary mends two weeks in one |
| Crowd Darling, Hates a Fuss | A quarter more, or less, renown for their share of the wins |

The ones for quests are in [quests.md](quests.md). Each of the eight named knights has two, in `NAMED_TRAITS`. Traits
for the saddle are in [competitions.md](competitions.md#traits-in-the-joust).

**The village** has no purse and no stats of its own. What it earns goes in the house's, buildings are paid for out
of it, and a point earned in the pell yard is on the knight who rides. One village day, a minute at 1×, is one week.

- A visit to a yard is a **lesson**. Two lessons in one stat make a point, and a knight takes at most six a week.
- Lessons come out of the week's training, not on top of it. So a knight at home always learns about two points a
  week. The yards decide which stats, and only a town with yards side by side teaches more.
- Lessons stop at the knight's ceiling. While wages are owed nobody takes any, but they still work.
- A knight's own rate of learning (`trainingRate()`) counts in the yards too. A Heavy Sleeper who overslept takes no lessons that week.
- The hurt and the busy are off the streets at once. They set out from the keep when they are back.
- Watching the week, skipping it or watching half of it comes to the same.

**A season** is 12 weeks. A competition's result can be paid in any week, as many as you like, and each one only once.

## Getting older

**A season is a year,** for your knights and the rivals alike. The rules are in `src/knights/people/ageing.ts`, the numbers are
`AGEING` in `tuning.ts` beside it, and the house game runs them from `src/knights/game/ageing.ts`. All of it is a draft.

| Age | What happens |
|---|---|
| Up to 27 | They learn, from training, yards, lessons, wins and books |
| 28 to 34 | They hold. Nothing teaches them any more |
| From 35 | Speed and Strength lose 1 to 3 points each, every season. From 40, Defense, Melee and Archery lose 1 or 2 as well. Piety never fades |
| From 46 | Each season they may say that the next is their last. The odds are 25%, 35%, 50%, 70%, and then certain |

- **They say so a whole season ahead,** in the paper as a season ends. Their page says it is their last. Somebody 15 below the best
  they were ever rated gives notice at any age.
- **They go as that season's last week ends.** Anybody on a quest or in the infirmary finishes that first, and your very last knight
  stays until there is somebody else.
- **Hair goes grey at 44,** three times in four, and faces are lined from 45.
- **Rivals keep the same rules.** One who is learning gains 4 in each stat a season, up to their ceiling. When one retires, somebody
  young takes their place if [the house](houses.md) needs them (`newcomer()`), as good as it can pay for. Your feud with them is over, they send home
  any hat of yours, and you keep any of theirs. What you learnt of how their house rides stays learnt.
- **A rival under the Masked Stranger's mask** can't retire until you have had it off them.
- **An older save** starts with nobody going, so everyone in it has at least a season left. Ages count from the day it is opened.
- **Other systems** ask `retiring(game, id)`, and `saidSo(game)` for who gave notice as the last week ended.

A retired knight just goes home for now. Keeping one as a coach is a later piece
([#148](https://github.com/ch-leon/knights-of-brackenford/issues/148)).

## What quests bring home

Crowns and renown go straight in. Everything else does something from the moment it arrives, so a quest never
promises what the game can't give. The numbers are drafts, under `SPOILS` in `tuning.ts`.

| Prize | What it does |
|---|---|
| A new knight | Joins the house, free, and draws a wage from then on. They are as good as an ordinary knight off the hiring board, and match the story: the duchess's niece is always a Dame. If all 12 beds are taken they wait, unpaid, until one is free. They come even if you owe wages |
| Gear | A thing with a name and one odd rule, for [the armoury](armoury.md#finds). It belongs to the house. There is only one of each, so another pays crowns. In a house saved before this, a find already on a knight still adds its 3 to one stat, and goes with them if they leave |
| Land | A plot by the village, cleared and yours. It pays nothing by itself: a family living on it pays [dues](land.md#dues-food-and-moods). Twelve plots at most |
| A patron | 50 crowns at the end of every season. Win the same patron again and their gift goes up by 50 |

## Names they earn

The house counts what each knight does, and enough of one thing earns a name. Lose to the Masked Stranger twice and
Pip becomes Pip the Baker's Apprentice. There are 39, in `src/knights/people/earned.ts`: 22 from competitions, 10 from
quests, 5 from a life in and out of the saddle, and 2 from [oaths](recruits.md#oaths-with-small-print) kept or broken.

- **You choose whether it sticks.** Yes replaces the byname they had. No means nobody brings that one up again.
- **It waits for you.** `nameOffers()` lists what to ask, one name at a time for each knight, rarest first, with the
  reason in words. `answerName()` gives the answer.
- **No two knights in one house go by the same name.** The other one can have it if the first leaves.
- **The New names screen** (`src/knights/ui/screens/names.ts`) has a button only while a name is waiting.
- **A name is only a name.** It changes no stat, wage or prize.

Bots played 100 houses for 6 seasons, riding, questing and saying yes to everything. A house was offered about 2 names in
its first season and 10 in its sixth, by when it has more knights. Every name came up in at least 13% of houses. The numbers in
`earned.ts` are drafts. Rerun it with `NAME_SURVEY=100 npx vite-node tests/knights/nameBots.ts`.

## The week, in order

| Step | What happens |
|---|---|
| `village` | Rent comes in from any land won in wars. Then the rest of the village's day, and the keep pays its 40 (`villageStep()`) |
| `training` | Everyone at home and free learns, less what the yards have taught them already |
| `healing` | Whoever is due out of the infirmary next week is told so |
| `wages` | What is owed first, then this week's |
| `competitions` | Empty. For any not ridden during the week |
| `quests` | Knights come home, paid or hurt (`questsStep()`) |
| `season` | In week 12: patrons send their gifts, and [contracts](contracts.md) run out. Every week: quarrels wear off, somebody may take a pie ([bonds.md](bonds.md)), and anyone waiting for a bed moves in if there is one. In week 12 everybody is [a year older](#getting-older) |

Then the week is summed up, with a reason for every crown and every point of renown, and the next one begins.
A system joins in by handing `endWeek()` a step with one of those names. The house never needs to know about it.

## Does the money work?

Bots played 100 houses for 6 seasons, in the real competitions, hiring off the real board. Each began with a
keep, a barracks, a field and a pell yard, and built more when it had four weeks of wages to spare. The middle house of each hundred:

| A house that | Weeks in debt | Knights after 1 / 3 / 6 seasons | Weeks of wages put by, after 1 / 3 / 6 |
|---|---|---|---|
| hires only what its earnings will carry | 0% | 10 / 12 / 12 | 4 / 10 / 15 |
| hires and builds anything it can afford that day | 15% | 10 / 12 / 12 | 0 / 8 / 13 |
| hires carefully, and answers quests | 0% | 9 / 12 / 12 | 4 / 9 / 16 |
| never hires | 0% | 4 / 4 / 4 | 6 / 23 / 45 |

- **The village helps, but you still have to ride.** Four knights in a small town earn about 26 crowns a week, and the
  keep adds 40, against 86 of wages. A house that never rides or builds is in debt within two seasons.
- **From the fourth season there is too much money.** A full town adds roughly 100 crowns a week, and once it is built there is
  nothing left to buy. Before the village paid, the careful house had 10 weeks of wages put by after six seasons, not 15.
- **Quests don't make a house richer.** One that answers them ends up with about the same crowns, probably because a knight away
  isn't working in the village. It gets fields, patrons, finds and new knights for its trouble.
- **"One good tourney run pays a full house for a month"** is true of winning the Grand Tourney (1,000
  crowns, against about 260 a week). Winning a Quarter-Day (420) pays for less than two weeks.
- **A house that never hires gets rich** with nothing to spend it on. [Rooms in the keep](keep.md) help for a few seasons; gear and horses should do the rest.
- **These bots don't play the whole game.** For ten seasons with everything joined up, see [balance.md](balance.md).

Rerun it with `HOUSE_SURVEY=100 npx vite-node tests/knights/houseBots.ts`.

## For the other pieces

- **Screens (A6):** keep one game object with a `house` on it, plus whatever else there is. Use `send()` before
  a competition so nobody is in two places, `spend()` for the fee, `applyResult()` when it is over, and `endWeek()`
  for the button. `house.lastWeek` is the summary, and [`overheard()`](supper.md) is the joke under it.
- **Light duties:** `infirmary()` lists each hurt knight, their weeks left, their job and who they could coach. `askDuty()` in
  `src/knights/game/` sets the job, or clears it with `null`.
- **Village:** `src/knights/house/villaging.ts`. Keep a `village` beside the `house`, made by `openTown()`. Draw
  `villageOf(game)`. Call `passTime()` every frame until it says the week is `over`, use `buildAt()`, `moveBuilding()` and
  `takeDown()` to build, and hand `villageStep()` to `endWeek()`. `checkTown()` checks a saved one.
- **Quests:** `sendOnQuest()` and `questsStep()` connect them. Everything won comes to the house: `house.land`,
  `house.patrons`, `house.waiting`, and the armoury. `finds` on a knight are only from older saves. The quests' own purse is only for the lab. A quest that pays a
  knight needs a `joins` in `content.ts`, saying who turns up.
- **Names:** the New names screen asks. Show `knownAs()` ("Torra the Unbudged") wherever there is room, or `byname` under the title.
- **Later:** a horse's stats go on the knight's `mount`. A change of class only has to change `order`.
- **Training from anywhere else:** multiply it by `trainingRate()`, so that traits and [loyalty](loyalty.md) count there too.

## Open, for Leon

- Is a village that pays about a quarter of a full house's wages right? The prices of work are in `src/knights/village/tuning.ts`.
- Is "nobody trains, nobody joins and a little renown goes until they are paid" the right price for missing wages?
- Should riding take the place of that week's training? Now it does.
- Is each prize worth the right amount? Quests leave a house with about the same crowns as staying home, so prizes could pay more.
