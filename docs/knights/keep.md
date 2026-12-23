# Rooms in the keep

The keep has four empty rooms and ten things to put in them. Tap the keep in the village, then **Rooms**.
Rules: `src/knights/keep/`. Numbers: `tuning.ts` there. Words: `content.ts`. Pictures: `src/art/knights/village/rooms.ts`.
Screen: `src/knights/ui/screens/keep.ts`. Everything here is a **draft** that Leon has not agreed yet.

**Why:** a finished town left a house with nothing to buy from about season four. A room is a lasting choice of what
to spend on. Each one changes a rule, and only four fit, so two houses play differently.

| Room | Price as your first | The rule it changes |
|---|---|---|
| Great hall | 550 | In a week you win something, every knight learns a point's worth, the hurt and the away too |
| Map room | 600 | Knights back from a competition unhurt are free again that week, to ride again or train |
| Guest wing | 600 | You hold a third Quarter-Day, in week 6 of each season |
| Cheese dungeon | 400 | Once a season, wages you can't pay are paid in cheese. You still lose the renown |
| Bath house | 450 | Nobody hurt misses more than one week |
| Trophy room | 400 | Your first win of each kind of competition, from now on, pays three times the renown |
| Library | 550 | At a season's end, any stat at its limit can grow 3 further |
| Dressing-up room | 450 | Any knight can enter any competition, whatever their class or rating |
| Printing room | 450 | Lose, and you still get the winner's renown |
| Pages' loft | 400 | A beginner moves in each season for no fee, if there is a bed |

- **Each room costs more than the last:** 1 times its price, then 2.5, 4, 5.5 and so on, counting every room ever built.
- **Pulling one down gives nothing back,** and doesn't make the next one cheaper.
- **A room works from the moment it is bought.** A guest wing built after week 6 waits for next season.
- **The renown a competition still asks for** is not waived by the dressing-up room. Beards only go so far.

## Does it use up the money?

Bots played 60 houses for 8 seasons. They built rooms once the town was finished, keeping four weeks of wages.
The middle house, in weeks of wages put by after each season:

| A house that | 3 | 4 | 5 | 6 | 8 |
|---|---|---|---|---|---|
| hires sensibly, no rooms | 13 | 18 | 20 | 21 | 24 |
| the same, with map room, guest wing, great hall, library | 7 | 8 | 9 | 11 | 15 |
| the same, with dressing-up, baths, trophies, printing | 6 | 7 | 7 | 8 | 14 |
| never hires, no rooms | 28 | 36 | 46 | 52 | 66 |
| never hires, with the first four rooms | 13 | 15 | 22 | 37 | 55 |

- **It works for seasons three to six,** with the fourth room arriving in about season five. After that money builds up again.
- **A house that never hires still gets rich,** only later. Rooms are not enough for it on their own.
- **Nobody went into debt** in any of them.
- Rerun it with `HOUSE_SURVEY=60 HOUSE_SEASONS=8 npx vite-node tests/knights/houseBots.ts`.

## How it joins

`src/knights/game/keep.ts` is the system. Most rooms work in `keepSteps()` as the week ends. While the week goes on,
`competitions.ts` asks `homeEarly()` for the map room, and tells the entry desk when knights are `disguised`.
The keep comes before the competitions in `SYSTEMS`, so its morning comes after the new season's calendar is made.

## Later

- **A map room for quests,** and more than 12 beds, once those have screens in the game.
- **Something for season seven on.** Raising `dearer` only delays the same thing.

## Open, for Leon

- Is four the right number of rooms, and should knocking one down give anything back?
- The printing room is a joke that pays well in renown. Is it too kind?
