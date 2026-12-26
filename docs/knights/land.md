# Land and villagers

The land round the village, who holds it, and the people who live on it. All seven pieces of the first version are
built. Every number and name is Draft.

| Piece | Issue | State |
|---|---|---|
| 1. The bigger map | #182 | Built |
| 2. Plots | #183 | Built |
| 3. Families at home | #184 | Built |
| 4. Food, dues and moods | #185 | Built |
| 5. Families at court | #186 | Built |
| 6. What they bring | #187 | Built |
| 7. Balance | #188 | Measured and tuned. One target is missed: see [Done when](#the-rest-of-the-first-version) |

## The map

The map is 38 tiles by 32 (`VILLAGE_W`, `VILLAGE_H` in `src/art/knights/village/layout.ts`). The town is the
18 by 16 in the middle, from tile (10, 7): `TOWN`. Round it are lanes, woods, a river and a bridge.
The game opens on the town as it always has. Drag to look round, pinch to zoom.

| Character | What it is | Built on | Knights walk it |
|---|---|---|---|
| `.` | The town's grass | yes | only on footpaths |
| `=` `#` | The town's roads | no | yes |
| `,` | Open country | no | no |
| `-` | A lane | no | no |
| `~` `+` | The river, and the bridge | no | no |

- Give anything in the town its place counted from the town's corner, and put it through `inTown`. Only the
  country uses whole-map tiles.
- `onLand` and `isRoad` in `src/knights/village/land.ts` mean the town's own ground. That keeps every walk,
  footpath and day's earnings the same as on the old map, and stops a bigger map making the rules slower.
- The old horses stand in the strip between the town's west side and the lane, so nothing else goes there.
- Processions use the south road from the edge of the map. On a screen that can't see that far they start at
  the town's end of it, so they take as long as they did.

## Plots

Twelve, four each of good soil, grazing and timber. A plot's ground never changes. You start with three: Hobb's Acre,
Damp Meadow and Crooked Wood. The others are wild until a quest wins them, in the order in `LAND.order`.

- A cleared plot has pennants in its owner's colours at the corners, and furrows, rails, or stumps and logs. A wild
  one is scrub. Tap either for its name, its ground and whose it is.
- You can hold twelve. Land won after that is paid in crowns: 72.
- A plot pays nothing by itself. A family living on it pays [dues](#dues-food-and-moods).
- Each rival house has five plots round its own village, kept as a number. Nothing uses them yet.

**What to call**

| To | Use |
|---|---|
| Move a plot to a new owner | `movePlot(house, { from, to, why, plot? })` in `src/knights/house/holdings.ts` |
| Read who holds what | `house.land`, with `plotsOf(land, 'you')`, `plotsHeld(land, rival)` and `nextPlot(land)` from `src/knights/land/` |
| Know a plot's ground or name | `groundOf(id)`, `PLOT_NAMES[id]` |
| Know where a plot is, or which one a tile is on | `PLOTS[id]` and `plotAt(gx, gy)` in `src/art/knights/village/plots.ts`, in whole-map tiles |
| Change what stands on a cleared plot | `plotDecor(id, lived)` in the same file |
| Add to what tapping a plot shows | the `plot` part of `fill()` in `src/knights/ui/screens/village.ts` |

- **`movePlot` is the only thing that changes an owner.** Quests use it now. Anything later that moves land uses it
  too, and adds its reason to `LandWhy` in `types.ts` and `WHY_WORDS` in `words.ts`.
- It gives back `ok: false` and the same house if the plot wasn't theirs to lose. Say what happened in your own words:
  it only writes in the diary when land comes to you.
- Leave `plot` out and it picks. You lose what you won last, first. Land from a rival is a plot of theirs beside your
  village if they have one, and otherwise one from their own, with your next wild plot cleared in its place.
- Keep who lives on a plot in your own section of the save, by plot id. Don't add it to `house.land`.
- Villagers walk the lanes, but the town's walking plan leaves lanes out on purpose. They have their own, in `daily.ts`.
  Leave `isRoad` alone, or every knight's week changes.

## Families

Seventeen families, one of them Hobb's. He is on his acre from the first day, and the rest come to the
[morning court](court.md).

1. **They ask for work.** At most two families a season, and the first is there as soon as the court has a place. Say
   yes and they sleep in the barn, west of Hobb's Acre, and work on his land.
2. **They ask for a plot** once the season ends. You choose between two that suit them, ask them to wait, or say no.
   Somebody who is waiting comes back only when there is land for them. You can also give land by tapping the plot.
3. **They build.** A frame goes up that week, and a cottage and a yard of their own the next.
4. **Turn them away** and they go to a rival, whom the button names. You hear about it four weeks later.

- The Reeds come in the snow, in trouble, and ask for land at once. It costs renown to say no.
- Who comes depends on which plots are free, what you have built, who lives here already and your renown. So two players
  with the same start meet different people.
- If a plot stops being yours, whoever lives there goes back to the barn as the week ends.
- **What each brings** is under [What they bring](#what-they-bring).

| Where | What |
|---|---|
| `src/knights/families/content.ts` | **Everything about each family:** words, faces, clothes, the ground they need, friends, door and yard. To change one, change it here |
| `src/knights/families/tuning.ts`, `words.ts` | The numbers, and what the game says about any of them |
| `src/knights/game/families.ts` | The rules, and their part of the save: `game.families` |
| `src/knights/game/matters/families.ts` | What they ask at court: work, shelter and land |
| `src/knights/families/affairs.ts` | **Everything families want or fall out over once they live here:** what they say, your answers, and what each leads to |
| `src/knights/game/matters/affairs.ts` | When each comes up, what it costs, and what is written down |
| `src/art/knights/village/homes.ts`, `villagers.ts` | Cottages, yards and the barn. People, animals and the cart |
| `src/knights/ui/daily.ts` | What they do all day. Only for show: it reads the game and never changes it |

**What to call**

| To | Use |
|---|---|
| Know who is here, and since when | `game.families.here`, or `settlerIn(game, id)` |
| Know where they live | `homeOf(game, id)`: null while they are in the barn. `familyOn(game, plot)` is the other way round |
| Find land for them | `plotsFor(game, id)`, then `settle(game, id, plot)` |
| Have a family leave | `turnAway(game, id, why)`. A new reason goes in `GoneWhy` in `types.ts`. It tells the friends and enemies they leave behind |
| Say who would mind if they went | `minds(game, id)`. Put it on any button that would do it |
| Please or upset a family | `putOnRecord(game, facts)` with the family's id in `to`. At court, `yes('tull')` and `no('tull')` do it |
| Have them come about something | A matter whose `who` is the family's id. The court shows their face |
| Draw the head of a family | `familyLook(id)` in `src/knights/ui/villagers.ts` |

- **The ids are in saves,** so they never change. A save from before there were families opens with Hobb in it.
- **On a plot with a family** the cottage has the back corner, two tiles by two, and the yard is one tile beside it.
  `HOMESTEADS` in `plots.ts` has the path to the door. Nothing else goes on those tiles.
- **They come out in the morning, work, run errands, visit friends, and go home at dusk.** A new kind of work is a `Trade` in
  `types.ts` and a line in `workAt`. With Reduce motion on, everybody is already standing where they were going.
- **Speed.** Twelve families took 3.5 thousandths of a second of script a frame at the usual zoom, against 2.6 before
  there were any, and 6.0 against 4.8 zoomed right out. The whole frame took as long as before, because pictures no longer
  carry empty space round them (`trimmed`). That was Chrome, slowed four times. No real phone has been timed.

## Wants and quarrels

Once families live here they come to court about each other, and about you. They share the one village place a week.

| What | How many | When |
|---|---|---|
| **A quarrel** between two who can't stand each other | 8, one for each pair | Both have been here four weeks |
| **Something they want** | 17, one each | Four weeks in, once they have a home |
| **What came of it** | 36 of those answers and silences lead to one of 23 later scenes | 10 to 20 weeks after you answered |
| **Asking for a friend back** | Once for each family you sent away | 14 weeks after they went |

- **Both sides remember whose side you took.** Paying for peace costs a share of a week's wages, so it never becomes small change.
- **The loser comes back.** Tell the Tulls that the dam is only one small pond, and one night it bursts. Say nothing, and it goes the way of whoever minds least.
- **Some quarrels can end with one of them gone.** The button says who takes them in, who will mind and who will be glad. It is always the last answer.
- **Nothing comes up twice.** `game.families.told` holds what was settled, when, and the chapter it leads to.
- **To add one:** an entry in `AFFAIRS`, and its name in `MATTER_NAMES`. Tests check that every chapter fits a phone, costs something and can be reached.
  A chapter's id is in saves, so it never changes.

A sensible house meets 4 of these in its first four seasons and 13 in ten, and 4 or 5 come back. Nobody is at court in 32% of weeks, as before.
That is 40 bot houses over four seasons and 8 over ten.

## Dues, food and moods

The Land page opens in week 8, with the court. The numbers are in `src/knights/estate/tuning.ts` and `src/knights/families/moods.ts`.

| Thing | How it works |
|---|---|
| **Dues** | Light 3, fair 5 or heavy 8 crowns a week from each family with a plot. One rate for everybody, changed once a season. They replace the rent. Hobb pays nothing, and neither does an empty plot or anybody furious |
| **Work in town** | A settled family runs the field, the mill or the market. A devoted one can run two, and makes more. Two thirds of what they make comes to you. Knights stop working there, and train |
| **Harvest** | Week 9. 11 sacks from a family on good soil, 2 from each grown pair of hands, 5 from each field in town. Happier families bring in more. One year in four is wet, and one in four is golden |
| **Winter** | Weeks 10 to 12. Everybody eats a sack a week, knights too. Grain costs 3 crowns a sack before the harvest, 4 after it and 6 in the snow |
| **Running out** | What is left is shared, and every family drops about a step. Once a winter |
| **Harvest supper** | Uses a sack a mouth, out of whatever the winter doesn't need. Every family remembers it |
| **Leaving** | A furious family says so at court, and that is the warning. They go at the end of a season, at least three weeks later, if they are still furious. Hobb never leaves |

**A mood is never saved.** `moodOf(game, id)` adds it up from how things stand and from the long memory, so the reasons under "Why?" always
come to exactly the number. Five words, 20 points each: furious, grumbling, content, settled, devoted.

**Each rate is the best one for somebody.** Crowns from dues and town work, less grain, with everybody housed from the start:

| House | Light | Fair | Heavy |
|---|---|---|---|
| Two families, a busy town, three seasons | **860** | 752 | 384 |
| Six families, a busy town, three seasons | 1536 | **1740** | 962 |
| Eleven families, a busy town, one season | 623 | 884 | **1073** |
| The same, three seasons | 2087 | **2684** | 638 |

So heavy dues are for one hard season. After that they cost more than they bring, and by season three they have cost about one family.
A test keeps it that way.

| To | Use |
|---|---|
| Know how a family feels, and why | `moodOf(game, id)`: `now`, `word` and `reasons` |
| Move a mood | `putOnRecord(game, facts)` with the family in `to`, and a row for that kind of fact in `MOOD_MOVES` |
| Show it | `moodOfThem` in `src/knights/ui/moods.ts` |
| Know what the store holds and what it needs | `larder(game)` |
| Know who is about to go | `leavesOn(game, id)`, or null |
| Know who runs a building | `game.village.runs` |

## What they bring

Each family does one thing crowns can't buy, and you can watch it happen. Nobody does it from the barn, in the week their roof goes up, or
while they are grumbling or furious. The trouble goes on however they feel. All numbers are Draft, in `src/knights/families/brings.ts`.

| Family | What they do | The trouble | Where you see it |
|---|---|---|---|
| Hobbs | 12 off the tiredness of your most tired knight at home, each week | | Over the cottage |
| Tulls | 6 more sacks at harvest | | The week's news |
| Bess Harrow | A foal in week 3, yours when the season ends if a stall is free. It leaves with her | | The foal in her yard, then your stable |
| Vanes | A point a week or so for one knight. You choose who | | Their card |
| Reeds | Cael's loyalty goes up 5 at the season's end | It goes down 8 if they are unhappy | Cael's "Why?" |
| Marta Pike | Mends one thing a week for a quarter less, the same day. No finds | | The mend button |
| Sallows | 8 sacks for their wool in week 8. A harvest supper takes half the grain | | News, and the Land page |
| Jory Finch | What the best rider at a joust is really bringing, and that house's habit | | The entry page and Get ready |
| Coles | 4 to every other family's mood, a season after they settle. Not while heavy dues are felt | | Every "Why?" |
| Larches | 10% off anything built in the village | | The Build list |
| Widow Crabb | The two plots beside hers bring in a quarter more | Her bees tire one of your horses once a season | News, and her card names the neighbours |
| Brandts | Smithy upgrades a week sooner | Nobody beside them can be happier than Settled | The upgrade button |
| Wat Dunnock | 8 archery at the Popinjay and the Wooden Castle | | The entry page |
| Mossops | A feast costs a third less | One knight has a slow morning once a season | The feast page |
| Orla Quince | Anybody hurt is up a week sooner, once a season each | Send a Spent knight and it costs 1 renown | News, and a warning before you send them |
| Fennimores | 5 more renown from your own tourney | | The count afterwards |
| Rook twins | They and the two families beside them eat no grain in winter | 2 off your liege's favour each year | News, and the Land page |

- **Old knights.** One of yours who has said they are stopping, and is at least Content, may ask for a plot. It is kept until they retire. A rival
  you have met, whose house has retired them, may turn up in Hobb's barley within four weeks. Either trains one beginner a week: somebody under
  28, 60 overall or less, and not as good as their teacher. They pay no dues and eat a knight's share. Whoever the rival has unhorsed loses 4 loyalty.
- **The crowd.** Every family that is Settled or better stands at the front of your own tourney, in their own clothes, and is named.
- **Up to five things done last week** go up over the cottages when you are back in the village, with who did them. If the cottage is out of sight they stay at the edge of the view.

| To | Use |
|---|---|
| Know whether a family does its thing today | `helps(game, id)`. `whyNoHelp(game, id)` has the reason they don't |
| Add a trouble | Ask `livesHere(game, id)`, not `helps`: it doesn't stop when they are cross |
| Know who is beside whom | `nextTo(game, id)`, or `beside(plot)` in `src/knights/land/` |
| Charge the right price | `costOf(village, id)`, `spreadCost(game, spread)`, `mendPrice(game, thing)`, `improveWeeks(game, thing)`. Never the number in a tuning file |
| Know who has a cottage and isn't a family | `oldHands(game)`, and `handOn(game, plot)`. `freePlots` already leaves theirs out |
| Say that somebody did something | `did` in `src/knights/game/brings.ts`. With `pop` it goes up over their roof |
| Know what each is doing in played games | `npx vite-node tests/knights/bringsBots.ts` |

## Saves

A save keeps its own copy of the ground. `onThisLand` swaps in today's as a house opens, so new lanes and woods need no
upgrade. Moving the town, or making the map a different size, does. Both upgrades are in `src/knights/save/upgrades.ts`.

- **Version 2** is the bigger map. It moves every building, every knight and every step they have left to walk by (10, 7).
- **Version 3** has plots. The count of won fields in `house.land` becomes that many cleared plots, and any past the
  twelfth are paid for.

`tests/knights/oldMap.test.ts` and `land.test.ts` open a real version 1 save. They check that every building is in its
place and every field became a plot, and play six weeks beside the same village on the old map. Keep that save as it is.

## The rest of the first version

**A family has** a reason they came, a kind of ground they need, one thing they want from you, one thing they bring that
crowns can't buy, one family they are friends with and one they can't stand. No game shows all of them.

- Families share the one village place at court each week, and go in the long memory as knights do.
- Nobody dies and nobody rises up in the first version. They only leave.

**Done when**

- Twelve families walk about smoothly on a real phone.
- A full, happy village wins 5 to 10 more events in a hundred than an ignored one, and a sensible house still takes 35%
  to 45% of first places in season ten. **Half met:** 43% of first places since [seasons got harder](balance.md#half-a-point-harder-each-season),
  but only about 4 more events. [Why](balance.md#after-balancing-the-land).
- Income over ten seasons stays within 10% of what it was before families. **Met:** 4% more, then 7% less once seasons got harder.
- Light, fair and heavy dues each suit some kind of house, and heavy loses at least one family by season three.
- Nobody is at court in 25% to 40% of weeks, as now.
- Two players with the same start have different families by season three.

## Later

Not to be started until the first version has been played: claims on land (#189), children and hard winters (#190), houses
that fall (#191), raids and uprisings (#192), and losing your own house (#193).
