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

Everything but a screen is pure: take a game, give back a new one. Add new fields so that an older save can miss
them, or raise `SAVE_VERSION` ([save.md](save.md)).

Anybody with something to ask the player comes to the [morning court](court.md), and needs no screen.
Anything a knight or a house should still hold against you next season goes in the [long memory](memory.md).

## Adding a screen

A screen is a file in `src/knights/ui/screens/` that exports `open(desk, about?)` and gives back `{ node, changed?, close? }`.
`settings.ts` is the smallest, `knights.ts` is a list with details. List it under your system's `screens`.

- **`place: 'home'`** gives it a button in the village's bottom left corner. There is room for about five at 844 wide.
  Use `when` to keep it away until it is needed.
- **Pick it a week** in `opening.ts`, and give it a `hello` ([one new thing a week](#one-new-thing-a-week)).
- **`at: 'keep'`** gives it a button when that building is tapped, which takes no room in the corner.
- **`post(game)`** instead gives an `inside` screen a row at the top of the Post page, for anyone who writes to you.
  `waiting(game)` puts a dot on a `home` button.
- **`notice(game)`** puts a button on the village's notice while something there is waiting for an answer. The
  [lodgers](lodgers.md) use it.
- **Build it from `screen()`, `button()` and `picker()`** in `src/knights/ui/`. One gold button at most, in the bottom right.
- **The desk** is everything round it. `desk.set(game)` saves by itself. Call `desk.saveNow()` before showing the outcome of
  a choice, and take the choice back if it says no. `desk.tell('line')` is the steward, once per house.
- **After sending knights off, or after a competition, just go `home()`.** The village sees it and plays the ride out or home ([homecoming.md](homecoming.md)).
- **The village is always underneath,** and stops while another screen is up.

## The Rivals page

`src/knights/ui/screens/rivals.ts` is the one page about the seven rival houses: riders, records, feuds and how
each house rides. It opens from the calendar and the keep once you have met a rival. `rivalBook(game)` holds the facts, and it opens at
the rival a Matter of Honour would be with, or the house you have met most. `desk.go('rivals', id)` opens it at a
house or a rider.

Anything else about rivals joins it as a `RivalPart` in `src/knights/ui/rivalParts.ts`, so nobody needs a second page:
how they look today, a line under a rider or a house, a page of its own beside the houses, or a button to another screen.
So far: hats won and lost (`rivalHats.ts`), moods (`rivalMoods.ts`), the race to the Grand Tourney (`rivalRace.ts`, opened by
`desk.go('rivals', 'race')`), and a button to the Masked Stranger's case once you have met them (`rivalStranger.ts`).

Everywhere else, `riderIn(game, competition, id)` gives back anyone at a competition ready to draw: in the hat they won,
and wearing their mood. The joust, the board, the dare and the other sports all draw what it returns. The entry screen lists who else is going with
`othersAt(game, offer, ids)`, which is always who really turns up. Every knight you send takes one of their places.

## Playing it

Open `#house`. Three slots, each with its own save. The file for each screen loads when it is first opened, and none of
it is in the football game's first load.

- **The first day unfolds:** Build comes first, on a sparring ring already in its best place. The notice and Next week
  come after it, or after 20 seconds. After that, [one new thing a week](#one-new-thing-a-week).
- **A minute in the village at 1× is one week.** At the end of it everyone waits for you to press Next week.
- **Closing the game anywhere is safe,** in the middle of a joust or any other contest included: each call is saved
  before it is shown.
- **If the phone won't save, the house stays open** and says why. Try again, or close without saving and go back to the
  last good save.
  The message has a strip along the foot, and every page and contest ends above it, so it never covers Settings or Back.
  On the shortest phones the contests drop a line or two to fit: whose turn it is in the Popinjay, and each move's hint in the odd ones.
- **On an iPhone:** `npm run e2e:webkit -- --house-only` plays the first day in Safari's engine: finger sizes, the notch,
  sound on the first tap, three reloads in the middle of a joust, and Back. A pull request that only changes Knights code
  doesn't run it, so run it yourself after changing `boot.ts`, `shell.ts` or the styles.
- **Quests:** at most three knights can be out at once, so there is always a choice of riders. The
  Crier has a button to the ending when somebody comes home, or to a letter that wants an answer.
- **Postcards** of a win, a quest or the front page are made by a button on that page ([Postcards](postcards.md)).
- **Hiring** is reached from the barracks' panel or from Your knights ([Knights for hire](recruits.md)).
- **[A tourney of your own](hosting.md),** once a season, is behind the keep from the second season.
- **[The Armoury](armoury.md#the-armoury-page)** is where horses and gear are bought, mended and made better.
- **A melee or a castle is one screen from the entry desk to the prize-giving.** Every beat is saved before it is shown, and coming
  back to one part way waits for you to press Play.

## One new thing a week

The weeks are first guesses. They live in `OPENS` in `src/knights/game/opening.ts`, except the last two, which are in the
liege's and the lodgers' own tuning files. A test keeps any two from landing in the same week.

| Week | New |
|---:|---|
| 1 | Building, and one competition: the goose |
| 2 | The calendar, a knockout, and a second joust beside it |
| 3 | Your knights, and competitions of every other kind |
| 4 | The first Quarter-Day, and the [armoury](armoury.md#the-armoury-page) to dress for it |
| 5 | Quests |
| 6 | Hiring |
| 7 | The Post. The horse dealer is on the notice too |
| 8 | The [morning court](court.md) |
| 9 | The liege's first decree |
| 10 | Lodgers, unless a quest brings one home sooner |
| 11 | [Feasts](feast.md) |
| 12 | The Grand Tourney |
| 13 | A tourney of your own: the first week of the second season |
| 14 | Strangers who want an oath ([small print](recruits.md#oaths-with-small-print)) |
| 15 | Rooms in the keep |

- **A new button has a dot until it is first opened.** Give a screen `hello: 'line'`, one of the steward's in `steward.ts`: he
  says it as the screen first opens, and the dot goes. Something new inside a building has a row on the village's notice instead.
- **The steward's line goes at the next tap or when the page changes,** and on a page it lies over the title bar.
- **The Crier has no button in the village.** It comes to you every week, and the calendar has a button to read it again.
- **A second house starts the same gentle way.** The storyboard wanted everything there from the start for that one. Not built.

## The banner

The pattern, badge and motto are the `banner` system. How to draw your knights under it is in [banner.md](banner.md).

## The rules this step added

- **Season 1 opens the same way for everybody:** Trial by Joust alone in week 1, the Pig Fair Tilt and one other joust in week 2
  ([first ten minutes](first-ten-minutes.md)).
- **A competition with no screen is never on the calendar.** `playable()` in `competitions.ts` decides. To add one that
  isn't a joust, put its sport in `ON_SCREEN` there and an opener in `OPENERS` in `src/knights/ui/screens/contest.ts`.
- **One competition at a time.** Finish one before you enter the next that week.
- **Between two jousts comes [the tent](competitions.md#the-tent-between-rounds),** with time for one job.
- **Walk out halfway and your knights finish without you** when the week ends.
- **The twist of the day** is named on the calendar from the season's first day, and explained on this week's cards and
  the entry page. The chances shown there already count it ([competitions](competitions.md)).
- **Riding tires knights,** and rivals too. The words are on the entry page and Your knights ([tired legs](competitions.md#tired-legs)).
- **The Grand Tourney is by invitation.** The first seven in the season's race ride, and a local hero
  ([competitions](competitions.md#the-race-to-the-grand-tourney)).
- **The season's calendar is saved** when the season starts, so an update can't change it halfway.

## Following one rider through a week

For [the art review](https://github.com/ch-leon/knights-of-brackenford/issues/220), start a new house
and repeat with an established one. Note the recruit's identity, colours and mount on the board.
Find the same knight in town, equip a different horse and check the entry, ride and return. Compare
the equipped horse with the entry record. The recruit's original horse stays on their profile data.

Record the purse before and after the prize, then reload and check the saved event and knight.
Replay, fast tapping, skipping a return, hiding the page or retrying a failed save must never settle
the same prize twice. Use disposable saves for these checks. See [phone comfort](phone-comfort.md)
for the motion and frame checks.
