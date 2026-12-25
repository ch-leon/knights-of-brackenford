# The morning court

After the week's paper, up to three people come to see you, one at a time. Piece 5 of Release 1
([#141](https://github.com/ch-leon/knights-of-brackenford/issues/141), [spec](release-1/memory-and-court.md)). Everything here is **Draft**:
the numbers are first guesses in `src/knights/court/tuning.ts`.

| Where | What |
|---|---|
| `src/knights/court/` | The numbers, who comes from the village, and what each matter is called |
| `src/knights/game/court.ts` | Who comes, what an answer costs, and what happens if you never give one |
| `src/knights/game/matters/` | What people come about: what they say, and your answers |
| `src/knights/ui/screens/court.ts` | The screen |

## Who comes

It opens in week 8, and the keep's rooms wait until week 15 to make space for it.

1. **Anything that ends that week.** A knight who has just said this season is their last, a contract that is ending, or a family that has worked its season and wants land.
2. **Up to two knights with something on their mind,** the strongest first. How strong is mostly read from the [long memory](memory.md).
3. **One small matter from the village,** if there is room.

- Never more than three people, whoever you put off last week included.
- The same person stays away for three weeks, and nobody else brings the same matter up for a while either.
- In weeks 4 and 12 only something that ends gets in.

Over 40 bot houses of each kind and four seasons, a sensible house has nobody at court in 32% of weeks, one person in 19%, two in 26% and three in 23%.
Houses that never hire, or keep six, are 34% to 35% empty. Before families it was 31%, 23%, 29% and 17%. The spec asks for 25% to 40% empty.
To make room, `quiet` went from 8% to 18% of mornings, and `silly` from 80% to 70%.

## Answers

- **The button says the price and who will remember it.** It never says how they will take it.
- **It is saved before you see what happens,** so closing the game doesn't undo it. If it can't be saved, it hasn't happened.
- **Every answer costs something or is remembered.** Most knights' matters please one person at somebody else's expense.
- **You can put anybody off.** Knights wait until the end of next week and the village until the end of this one. The village's notice says who is waiting,
  and the page says what never answering does.

Three kinds of fact go in the long memory, and only the court writes them: `granted` (+1), `refused` (−1) and `unanswered` (−1). They count for twice as
much when it is about `enough`. Each moves [loyalty](loyalty.md): 2 points for a yes, 3 for a no or no answer.

## What people come about today

| Matter | Why they come |
|---|---|
| `lastSeason` | They have said this is their [last season](house.md#getting-older). They come on its first morning if they are at home, and go when it ends whatever you say |
| `contract` | Their [contract](contracts.md) ends this season. Each comes once while the talks are open. Sign them there for one season or two, or see their page for the rest |
| `follow` | Whoever they [looked up to](captain.md) has left, they aren't Loyal, and they would like to go too |
| `leftAtHome` | You left them out of a main event |
| `backPay` | A week of wages went unpaid. One knight speaks for everybody |
| `quarrel` | Two knights are Not Speaking, and each wants you to say they are right |
| `tiredLegs` | They are Tired or Spent |
| `plaque` | They won a main event |
| `enough` | You have said no, or nothing, twice. They read you the list, and putting it right costs more than it would have |
| `askWord` | They want your word on something: what they want most, or that they won't be sold or replaced ([promises](promises.md)) |
| `thanks` | You have said yes twice. They offer to do something for you |
| `sameHorse` | Two knights want the same [horse](armoury.md#knights-who-mind) for the next main event. Whoever you choose has your word until the season ends |
| `smithsTime` | Wat the smith has more broken things than time, and two knights are waiting |
| `horseOffer` | A neighbour wants to buy a horse that knows them |
| `oldHorse` | A horse that knows them is in its last season |
| `turnip`, `snoring`, `bellRope` | One of your knights has annoyed the village: pay, make them put it right, or stand by them |
| `askCottage` | One of yours in their last season would like a [cottage](land.md#what-they-bring) to stop at |
| `askHand` | A rival whose house has retired them is in Hobb's barley, and would teach for a roof |
| `askWork` | A [family](land.md#families) has come up the road and wants work until the season ends |
| `askShelter` | A family in trouble has come in the snow |
| `askPlot` | A family has worked a season for you, and wants a plot |
| `askLeave` | A family is furious, and means to go when the season ends. Not answering counts as being told |
| `barley`, `millstream`, `bees`, `oldSoldier`, `smoke`, `hammer`, `ropes`, `truth` | Two [families](land.md#wants-and-quarrels) who can't stand each other have fallen out. Whoever loses may be back, seasons later |
| `seedlings`, `tam`, `mare` and fourteen more | What each family wants from you |
| `comeHome` | You sent a family away, and their friends want them back |
| `portrait`, `wedding`, `gooseBed` | Something small that only one of them can have |

`enough` and `thanks` are how your answers come back to you.

## Adding somebody

1. **A name** in `MATTER_NAMES` in `src/knights/court/words.ts`. The memory keeps the id, so it can never change.
2. **A `Matter`** in a file in `src/knights/game/matters/`. `gooseBed` in `village.ts` is a short one to copy.
3. **A line** in `matters/index.ts`.

`callers(game)` gives whoever could come this morning, and the court picks. `scene(game, visit)` gives what they say and two or three answers. It is
worked out again every time it is looked at, and never saved.

| On an answer | What the court does with it |
|---|---|
| `crowns`, `renown` | Shows and moves them. An answer you can't afford is locked, with the reason |
| `away` | Those knights can't ride or train this week. Locked if one of them is out |
| `marks` | Says who will remember it, and writes the facts. `sided(winner, loser)` is one person getting their way over another |
| `promise` | You give whoever came your word on it. Locked, with the reason, if you can't |
| `leaves` | That knight goes for good. Shows what it costs with whoever looks up to them |
| `also(game)` | Anything else. Say what in `more`, because the court can't tell |

- **`stands(game, visit)`** is for something that can be settled while they wait: if it says no, they go home.
- **`ends: true`** on a caller gets them in whatever the week, for something that runs out as the week ends.
- **`pull`** is how strongly they feel: use `strength()` of the facts behind it, so that everybody is on one scale.
- **`doneTo()`** gives what has been done to a knight since they last came about this, so nobody comes twice about one thing.
- **A new face from the village** is a row in `VILLAGERS`, and their looks are in `src/knights/ui/villagers.ts`. A family's id works too, and needs neither.

`tests/knights/court.test.ts` checks every matter in the list: that each answer costs something or is remembered, that one can be given with an empty
purse, that it does what the button says, and that it fits a phone.
