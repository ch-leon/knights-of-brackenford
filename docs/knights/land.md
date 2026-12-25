# Land and villagers

The land round the village, who holds it, and the people who will live on it. Pieces 1 and 2 are built. The rest is the
agreed plan for the first version. Every number and name is Draft, for the bots to correct.

| Piece | Issue | State |
|---|---|---|
| 1. The bigger map | #182 | Built |
| 2. Plots | #183 | Built |
| 3. Families at home | #184 | Next |
| 4. Food, dues and moods | #185 | After 3 |
| 5. Families at court | #186 | After 3, beside 4 |
| 6. What they bring | #187 | After 4, 5 and #174 |
| 7. Balance | #188 | After 6 |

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
- You can hold twelve. Land won after that is paid in crowns: 72, a season's rent.
- Each plot you win pays 6 crowns a week. The three you began with pay none. Dues replace this in piece 4.
- Each rival house has five plots round its own village, kept as a number. Nothing uses them yet.

**What to call**

| To | Use |
|---|---|
| Move a plot to a new owner | `movePlot(house, { from, to, why, plot? })` in `src/knights/house/holdings.ts` |
| Read who holds what | `house.land`, with `plotsOf(land, 'you')`, `plotsHeld(land, rival)` and `nextPlot(land)` from `src/knights/land/` |
| Know a plot's ground or name | `groundOf(id)`, `PLOT_NAMES[id]` |
| Know where a plot is, or which one a tile is on | `PLOTS[id]` and `plotAt(gx, gy)` in `src/art/knights/village/plots.ts`, in whole-map tiles |
| Change what stands on a cleared plot | `plotDecor(id)` in the same file |
| Add to what tapping a plot shows | the `plot` part of `fill()` in `src/knights/ui/screens/village.ts` |

- **`movePlot` is the only thing that changes an owner.** Quests use it now. Anything later that moves land uses it
  too, and adds its reason to `LandWhy` in `types.ts` and `WHY_WORDS` in `words.ts`.
- It gives back `ok: false` and the same house if the plot wasn't theirs to lose. Say what happened in your own words:
  it only writes in the diary when land comes to you.
- Leave `plot` out and it picks. You lose what you won last, first. Land from a rival is a plot of theirs beside your
  village if they have one, and otherwise one from their own, with your next wild plot cleared in its place.
- Keep who lives on a plot in your own section of the save, by plot id. Don't add it to `house.land`.
- Villagers can walk the lanes, but the town's walking plan leaves lanes out on purpose. Make a second plan for them
  from `VILLAGE_ROADS`, and leave `isRoad` alone, or every knight's week changes.

## Saves

A save keeps its own copy of the ground. `onThisLand` swaps in today's as a house opens, so new lanes and woods need no
upgrade. Moving the town, or making the map a different size, does. Both upgrades are in `src/knights/save/upgrades.ts`.

- **Version 2** is the bigger map. It moves every building, every knight and every step they have left to walk by (10, 7).
- **Version 3** has plots. The count of won fields in `house.land` becomes that many cleared plots, and any past the
  twelfth are paid for.

`tests/knights/oldMap.test.ts` and `land.test.ts` open a real version 1 save. They check that every building is in its
place and every field became a plot, and play six weeks beside the same village on the old map. Keep that save as it is.

## The rest of the first version

**How a family settles.** They come to the morning court and ask for work, two families a season at most. They work until
the season ends, sleeping in the barn. Then they ask for a plot, unless they are unhappy, and you choose which or say no.
A family you turn away goes to a rival house, and you hear about it. A few come in trouble and ask for land at once.
Farmer Hobb is there from the first day.

**A family has** a reason they came, a kind of ground they need, one thing they want from you, one thing they bring that
crowns can't buy, one family they are friends with and one they can't stand. No game shows all of them.

| Thing | How it works |
|---|---|
| Work | Families run the fields, mill and market. Knights stop doing it and train instead. The village earns the same |
| Harvest | Week 9. Hands, soil and your answers at court decide its size |
| Winter | Weeks 10 to 12 eat the store. If it runs short, buy grain, or share it out and everybody's mood drops a step |
| Dues | Light 3, fair 6 or heavy 9 crowns a plot each week. One rate for everybody, set once a season. They replace the rent |
| Mood | Furious, grumbling, content, settled or devoted, with the reasons shown |
| Leaving | A furious family warns you at court. If nothing changes by the season's end they go to a rival |

- Drive a family out and their friends drop a step in mood, while their enemies rise one. The button says who will mind.
- An unhappy family brings nothing. Settled ones stand in the crowd at your home events.
- A knight who retires on good terms may ask for a plot, and trains one beginner a week. So may a rival rider nobody will sign.
- Families share the one village place at court each week, and go in the long memory as knights do.
- Nobody dies and nobody rises up in the first version. They only leave.
- Tap a cottage for the family's card. One new page, Land, holds the dues, the store and the list of families. It opens
  in week 8, with the court.

**Done when**

- Twelve families walk about smoothly on a real phone.
- A full, happy village wins 5 to 10 more events in a hundred than an ignored one, and a sensible house still takes 35%
  to 45% of first places in season ten.
- Income over ten seasons stays within 10% of what it was before families.
- Light, fair and heavy dues each suit some kind of house, and heavy loses at least one family by season three.
- Nobody is at court in 25% to 40% of weeks, as now.
- Two players with the same start have different families by season three.

## Later

Not to be started until the first version has been played: claims on land (#189), children and hard winters (#190), houses
that fall (#191), raids and uprisings (#192), and losing your own house (#193).
