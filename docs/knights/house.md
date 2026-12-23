# The house

The rules that hold the game together: your knights, your purse, and the weeks going by. This is step A1
of the [cut-over plan](cutover-plan.md). The numbers are drafts. There is no screen yet, and nothing is saved yet.

- Rules: `src/knights/house/`. Every number is in `tuning.ts`, every word in `words.ts`.
- Tests: `tests/knights/house.test.ts`. The bots that check the money are in `houseBots.ts` beside it.

## The rules

**A new house** has Torra, Cael, Pip and Aldous, and 400 crowns, which is four weeks of their wages and a
bit over. The most it can hold is 12 knights.

**A knight does one thing a week:** ride, go on a quest, mend, or train. Training is what happens when they
have nothing else on. It gives two points a week. Riding teaches about as much, but only if you win: one
point for each joust ridden, one more for winning it, and half a point for putting the other rider on the ground.
The stats a class needs come up most, and nothing goes past the knight's ceiling.

**Being hurt** works one way, whatever did it. A knight hurt for two weeks misses the next two whole weeks.
A second knock never makes it shorter. Nobody dies.

**Wages** go out every week, to the hurt and the away too. At the end of a season, a knight who has got
better asks for more: about a third of the gap between what they earn and what a stranger as good would ask. So bringing on
your own is cheaper than hiring.

**If you can't pay,** the wages are owed. Until they are paid nobody trains, nobody new will join, and the
house loses 2 renown a week. Nobody leaves, and hurt knights still mend. Three things stop it becoming a trap:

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
about riding and fighting are still only words.

**A season** is 12 weeks. A competition's result can be paid in any week, as many as you like, and each one only once.

## The week, in order

| Step | What happens |
|---|---|
| `village` | Empty. For the village's takings |
| `training` | Everyone at home and free learns |
| `healing` | Whoever is due out of the infirmary next week is told so |
| `wages` | What is owed first, then this week's |
| `competitions` | Empty. For any not ridden during the week |
| `quests` | Knights come home, paid or hurt (`questsStep()`) |
| `season` | Quarrels wear off, and somebody may take a pie ([bonds.md](bonds.md)). In week 12 only, wages are looked at again |

Then the week is summed up, with a reason for every crown and every point of renown, and the next one begins.
A system joins in by handing `endWeek()` a step with one of those names. The house never needs to know about it.

## Does the money work?

Bots played 100 houses for 6 seasons, in the real competitions, hiring off the real board. The village paid them
only the 40 crowns a week its keep hands over. The middle house of each hundred:

| A house that | Weeks in debt | Knights after 1 / 3 / 6 seasons | Weeks of wages put by, after 1 / 3 / 6 |
|---|---|---|---|
| hires only what its earnings will carry | 1% | 10 / 12 / 12 | 3 / 11 / 9 |
| hires anyone it can afford that day | 21% | 11 / 12 / 12 | 0 / 7 / 6 |
| never hires | 0% | 4 / 4 / 4 | 16 / 38 / 58 |

- **The 40 crowns matter.** Without them, the careful house is in debt 9% of the time over 8 seasons, and more
  than three in four are at some point.
- **"One good tourney run pays a full house for a month"** is true of winning the Grand Tourney (1,000
  crowns, against about 260 a week). Winning a Quarter-Day (420) pays for less than two weeks.
- **A house that never hires gets rich** with nothing to spend it on. Buildings, gear and horses should fix that.
- **After about eight seasons a full house's wages catch up with its earnings,** because nobody ages and the prizes don't
  grow.

Rerun it with `HOUSE_SURVEY=100 npx vite-node tests/knights/houseBots.ts`.

## For the other pieces

- **Screens (A6):** keep one game object with a `house` on it, plus whatever else there is. Use `send()` before
  a competition so nobody is in two places, `spend()` for the fee, `applyResult()` when it is over, and `endWeek()`
  for the button. `house.lastWeek` is the summary.
- **Village:** it keeps a purse and stats of its own. In the main game those have to be the house's: use
  `change()` for crowns and `giveStat()` for training. A visit gives a whole point every few seconds, which is far more
  than a week's training here, so that needs slowing down.
- **Quests:** `sendOnQuest()` and `questsStep()` connect them. Crowns, renown and hurts come to the house. Gear, land
  and patrons stay on the quests' own list until something uses them.
- **Later:** a horse's stats go on the knight's `mount`. A change of class only has to change `order`.
- **Training from anywhere else:** multiply it by `trainingRate()`, so that traits count there too.

## Open, for Leon

- Is "nobody trains, nobody joins and a little renown goes until they are paid" the right price for missing wages?
- Should riding take the place of that week's training? Now it does.
