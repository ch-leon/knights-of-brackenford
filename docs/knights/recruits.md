# Knights for hire

How new knights are made, and where to change them. Lab: `/#recruitlab`. Nothing here is saved or
connected to the main game yet.

| To change | Edit |
|---|---|
| Any number: class shapes, ages, fees, wages, board mix | `src/knights/people/tuning.ts` |
| Names, bynames, horses, villages | `src/knights/people/names.ts` |
| Traits and what they say | `src/knights/people/traits.ts` |
| What a contest trait does in a joust | `src/knights/people/joustTraits.ts` |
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

## Decided by Leon, 23 December 2026

These answer three of the open questions in section 7 of the [bible](bible.md).

- **All six stats are shown.** `keyStats(order)` gives the four that count most for a class, and the
  lab colours those red.
- **A knight can change class, at a price:** either crowns, or a special item you buy. Which of the
  two is still open, and it is not built. `overallAs(stats, order)` already rates anyone in any class,
  and room to grow is kept per stat.
- **Horses have stats.** Not built: a horse is still only a coat and sometimes a name. Which stats,
  and what they do, is still open.
- **"Crowns" stays for now** as the stand-in name for money.

## Placeholders

- **Some traits are still only words:** the ones about the melee, archery, mood and gear. Fifteen work in the
  joust ([how](competitions.md#traits-in-the-joust)). The ones about training, mending, quests, renown and
  wages work at home, and their numbers are in `src/knights/people/habits.ts`.
- **Prices and how often a star turns up are first guesses.** Prices are set against each other, not against an economy.
- **The isometric joust does not know hired faces yet.** `src/art/knights/iso/` draws a recruit without
  errors, but with their class's stock head: the front view skips `look.face`, and the back view has
  only the eight's heads. Recruits need heads seen from behind before they can ride there.
