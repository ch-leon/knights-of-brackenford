# The land round the village

What the map is, and what it means for a save. Numbers and place names are Draft.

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

## Saves

A save keeps its own copy of the ground. Version 2 is the bigger map: `UPGRADES[1]` in
`src/knights/save/upgrades.ts` moves every building, every knight and every step they have left to walk by (10, 7).
`onThisLand` then swaps in today's ground as a house opens, so new lanes and woods need no upgrade.
Moving the town, or making the map a different size, does need one.

`tests/knights/oldMap.test.ts` opens a real version 1 save, checks that every building is in its place, and
plays six weeks beside the same village on the old map. Keep it, and keep its save as it is.
