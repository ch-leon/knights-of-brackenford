# Knights for hire

How new knights are made, and where to change them. Lab: `/#recruitlab`. Nothing here is saved or
connected to the main game yet.

| To change | Edit |
|---|---|
| Any number: class shapes, ages, fees, wages, board mix | `src/knights/people/tuning.ts` |
| Names, bynames, horses, villages | `src/knights/people/names.ts` |
| Traits and what they say | `src/knights/people/traits.ts` |
| One-line backgrounds | `src/knights/people/backgrounds.ts` |
| What each class tends to wear | `src/knights/people/looks.ts` |
| How faces, hair and hats are drawn | `src/art/knights/people/` (`head.ts` for sprites, `portrait.ts` and `hats.ts` for portraits) |

## How it works

- `makeRecruit(seed, { tier, order })` always gives the same knight for the same inputs. Each part
  (stats, name, look and so on) has its own dice, so adding a trait does not change anyone's face.
- `openBoard(seed)` and `nextWeek(board)` run the hiring board. `makeHousehold(rng, 12)` fills a house
  with twelve people you could not mix up.
- A recruit has the same `look` and `mount` as the eight named knights, plus a `face`.
  `figureFrame()` draws them on foot or mounted and `portraitArt()` paints the portrait.
- The eight named knights are untouched, and their names are kept out of the lists by a test.

## Still open (bible section 7)

The data works for either answer, so none of these are settled here.

- **All six stats or four:** every knight has all six. `keyStats(order)` gives the four that count
  most for a class. The lab shows all six and colours those four red.
- **Changing class:** `overallAs(stats, order)` rates anyone in any class, and room to grow is kept
  per stat.
- **Horses with stats:** a horse is only a coat and sometimes a name.

## Placeholders

- **Trait effects are words only**, apart from the two that change a wage. The tourney, quests and
  village have to read them.
- **Prices are in "crowns"**, a stand-in name. They are set against each other, not against an economy.
