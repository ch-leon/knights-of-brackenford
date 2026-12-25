# Rooms in the keep

The keep has four empty rooms and ten things to put in them. Tap the keep in the village, then **Rooms**.
Rules: `src/knights/keep/`. Numbers: `tuning.ts` there. Words: `content.ts`. Pictures: `src/art/knights/village/rooms.ts`.
Screen: `src/knights/ui/screens/keep.ts`. Everything here is a **draft** that Leon has not agreed yet.

**Why:** a finished town left a house with nothing to buy from about season four. A room is a lasting choice of what
to spend on. Each one changes a rule, and only four fit, so two houses play differently.

| Room | Price as your first | The rule it changes |
|---|---|---|
| Great hall | 275 | In a week you win something, every knight learns a point's worth, the hurt and the away too |
| Map room | 450 | Knights back from a competition unhurt are free again that week, to ride again or train |
| Guest wing | 350 | You hold a third Quarter-Day, in week 6 of each season |
| Cheese dungeon | 200 | Once a season, a week's wages are paid in cheese: the first you can't pay, or else the last. Not paying still costs renown |
| Bath house | 175 | Nobody hurt misses more than one week |
| Trophy room | 200 | Your first win of each kind of competition, from now on, pays three times the renown |
| Library | 350 | At a season's end, any stat at its limit can grow 3 further |
| Dressing-up room | 225 | Any knight can enter any competition, whatever their class or rating |
| Printing room | 225 | Lose, and you still get the winner's renown |
| Pages' loft | 200 | A beginner moves in each season for no fee, if there is a bed |

- **Each room costs more than the last:** 1 times its price, then 2.5, 4, 5.5 and so on, counting every room ever built.
- **Every price was halved when the armoury arrived.** Horses and gear come out of the same purse, and at the old prices a sensible house built
  about half a room in ten seasons. See [balance.md](balance.md#after-the-armoury).
- **Pulling one down gives nothing back,** and doesn't make the next one cheaper.
- **A room works from the moment it is bought.** A guest wing built after week 6 waits for next season.
- **The renown a competition still asks for** is not waived by the dressing-up room. Beards only go so far.

## Outside the keep

The [open yards](village-year.md#work-in-the-open-yards) show visitors working as soon as the house has the
building and a knight goes there. They cost no room slot. A knight sent away or asleep leaves their partner
practising alone. Training and pay still come from finishing the visit.

## Does it use up the money?

**Measured at the old prices, before there was an armoury.** For today's, see [balance.md](balance.md#after-the-armoury).

Bots played 60 houses for 8 seasons. They built rooms once the town was finished, keeping four weeks of wages.
The middle house, in weeks of wages put by after each season:

| A house that | 3 | 4 | 5 | 6 | 8 |
|---|---|---|---|---|---|
| hires sensibly, no rooms | 10 | 14 | 15 | 15 | 15 |
| the same, with map room, guest wing, great hall, library | 6 | 6 | 6 | 7 | 8 |
| the same, with dressing-up, baths, trophies, printing | 5 | 7 | 5 | 6 | 7 |
| never hires, no rooms | 23 | 32 | 37 | 44 | 60 |
| never hires, with the first four rooms | 9 | 12 | 15 | 24 | 42 |

- **It works for a house that hires,** all the way to season eight. The fourth room arrives in about season six.
- **A house that never hires still gets rich,** only later. Rooms are not enough for it on their own.
- **Almost nobody went into debt** in any of them.
- What each room is worth in the whole game is in [balance.md](balance.md).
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
