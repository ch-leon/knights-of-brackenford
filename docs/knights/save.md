# The house save

Step A3 of the [cut-over plan](cutover-plan.md). Code: `src/knights/save/`. Tests:
`tests/knights/save.test.ts`. No screen uses it yet; A6 connects it.

## What it promises

- **Three slots,** saved automatically. A new house only ever goes in an empty slot.
- **Two saves per slot.** Each save replaces the older of the two, so a write that fails or is
  cut short leaves the last good one. If the latest is damaged, the one before opens and
  `recovered` is true. If both are damaged, nothing opens and nothing is changed.
- **A save from a newer game is refused,** and left as it is.
- **One tab at a time.** A second tab can look at a house but not open or delete it.
- **Rugby saves are never touched.** Every key starts `brackenford-save-`.
- **Nothing throws** for bad saves or bad storage. Each call returns `ok`, or a `reason` and a
  `message` to show the player.

## How to use it

```ts
const saves = new HouseSaves({ checks: { house: checkHouse, competitions: checkCompetitions } });

saves.list();                                       // three slots, for the title screen
const opened = await saves.open(1);                 // or: await saves.start(1, { summary, sections })
if (!opened.ok) return show(opened.message);

const auto = startAutosave(opened.house, collect, (problem) => show(problem.message));
auto.changed();                                     // something changed: saved once, right after this tap
if (!auto.now().ok) return;                         // before each joust pass: saved when this returns
```

`collect` returns `{ summary, sections }`. The agreed section names are `house`,
`competitions`, `quests`, `village` and `hiring`.

**Rules for a system's section:**

- Plain data only: text, finite numbers, true/false, null, lists and simple objects. Anything
  else (NaN, a Map, a Date) is refused, because it would not come back the same.
- Its check returns what is wrong, or `null`. It runs on every load and every save. Keep it quick.
- A section missing from an older save is not damage. Start that system fresh.
- A section nobody recognises is kept, and so is one you leave out of a save.

**Rules for a competition:** save the player's call before its pass plays, and save the prize and
"already paid" together in one save. All sections in a save land together or not at all.

## Changing the format

Raise `SAVE_VERSION` in `upgrades.ts` and add one step there. There are two so far, for the bigger map and for
plots of land ([land.md](land.md#saves)). A system can add new fields without a new version if its check allows them to be missing.

## Limits

- **A phone that dies suddenly can lose the last few seconds.** The browser takes a moment to put
  a save on disk. Killing Chromium 1 second after a save lost that save; after 6 seconds it was
  kept. The earlier save opened cleanly each time. Closing the browser normally lost nothing. The
  rugby game has the same limit.
- **iPhone:** both saves in each slot are also copied to the phone's own files, by the rugby
  game's backup (`src/core/storage/nativeMirror.ts`). Android has no such copy.
- Only the fields in the slot summary show before a house is opened.
