# The house game: how the pieces join

Step A6 of the [cut-over plan](cutover-plan.md). Code: `src/knights/game/` (rules, no drawing) and
`src/knights/ui/` (screens).

A game is one plain object: the house, plus one field for each system that has joined.
[`systems.ts`](../../src/knights/game/systems.ts) is the only list of them.

## Adding a system

1. Write `src/knights/game/yours.ts` with a `System` in it. `crier.ts` is the shortest example.
2. Add its field to `Game` and its name to `SYSTEMS`, both in `systems.ts`. That is the only shared file you edit.

| Part of a `System` | What it is for |
|---|---|
| `id` | Its field on the game, and its section in the save |
| `fresh(house)` | A new house, and any house saved before your system existed |
| `check(value)` | What is wrong with a saved section, or `null`. Runs on every load and save |
| `steps` | Its share of the week, placed by `WEEK_ORDER` in `src/knights/house/week.ts` |
| `morning(game)` | Once the new week has begun. The last system in the list goes first |
| `screens` | Its screens. `home` ones get a button beside the village. Each file loads when first opened |

Everything is pure: take a game, give back a new one. Add new fields so that an older save can miss
them, or raise `SAVE_VERSION` ([save.md](save.md)).

## The rules this step added

- **Season 1 opens the same way for everybody:** Trial by Joust in week 1, the Pig Fair Tilt in week 2
  ([first ten minutes](first-ten-minutes.md)).
- **A competition with no screen is never on the calendar.** `playable()` in `competitions.ts` decides.
- **One competition at a time.** Finish one before you enter the next that week.
- **Walk out halfway and your knights finish without you** when the week ends.
- **The Grand Tourney is by invitation.** The first seven in the season's race ride, and a local hero
  ([competitions](competitions.md#the-race-to-the-grand-tourney)).
- **The season's calendar is saved** when the season starts, so an update can't change it halfway.
