# The village through the year

Built 23 December 2026, from idea 16 ("A year in Brackenford"). **Draft:** Leon has not reviewed the
look yet. The season is the [competition calendar's](competitions.md) twelve weeks.

| Weeks | Look | What changes |
|---|---|---|
| 1 to 3 | Blossom | Fresh grass, pink and white trees, green shoots, petals on the roofs |
| 4 to 6 | High summer | The village as first drawn, wheat standing |
| 7 to 9 | Harvest | Gold grass, red and orange trees, cut fields with sheaves, leaves on the roofs |
| 10 to 12 | Snow | White ground and roofs, bare oaks, bare fields, a frozen fountain |

- **Bunting** goes up in the house's colours: the square in week 10, the main street in week 11,
  everywhere in week 12 for the Grand Tourney. It only hangs over roads, so it never blocks building.
- **Dusk** falls near the end of each village day, and sooner as the year goes on. Windows, lamps, the
  forge and the chapel's glass stay lit.

## Using it

Nothing is saved: it is all worked out from the week.

- `VillageStage.setWeek(week)` takes the week of the season, 1 to 12.
- `VillageStage.setTime(part)` takes how much of the day has gone, 0 to 1. Pass `dayPart(village)`, or
  a fixed 0.4 for a village that never gets dark.
- Without either call the village is high summer at midday.

The colours, weeks and sunset times are in `src/art/knights/village/seasons.ts`. To look at any week,
open `#knightslab?view=village&town=full&week=12&hour=night` (`hour` is `clock`, `day`, `dusk` or
`night`), or press **Lab** in the village tab.

## Work in the open yards

At the archery butts each visitor draws, looses and hits the straw in their lane. The extra archer shares the
middle target. At the smithy the visitors lift their hammers in turn over the same hot iron. Each stable hand
offers a carrot at a different half-door. Two knights in the ring trade a strike and a block. A lone knight
or a third visitor works on their guard instead.

These actions run on village time. Pause holds the pose, 3× speeds up the whole visit and reduced motion
holds a single working pose without flying arrows or sparks. Walking, sleep and a procession take priority.
The rules still decide the visit, its duration and any gains. The pictures add nothing to the save.

Try `#knightslab?view=village&town=full&folk=hired&week=5&hour=day&seed=4` for two stable hands and
two smiths in the first few seconds. Use seed 6 for a pair in the ring or seed 3 for a busy archery range.
