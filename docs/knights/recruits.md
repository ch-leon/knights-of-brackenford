# Knights for hire

How new knights are made, and where to change them. Lab: `/#recruitlab`. In the house game
the board is `src/knights/game/hiring.ts` and its screen is `src/knights/ui/screens/hiring.ts`.

| To change | Edit |
|---|---|
| Any number: class shapes, ages, fees, wages, board mix | `src/knights/people/tuning.ts` |
| Names, bynames, horses, villages | `src/knights/people/names.ts` |
| Traits and what they say | `src/knights/people/traits.ts` |
| What a contest trait does in a joust | `src/knights/people/joustTraits.ts` |
| One-line backgrounds | `src/knights/people/backgrounds.ts` |
| What each class tends to wear | `src/knights/people/looks.ts` |
| How a rival's mood shows: bandages, steam, rosettes | `src/art/knights/people/temper.ts` (when: `src/knights/rivals/temper.ts`) |
| Which traits you can see, and what gives each away | `src/art/knights/people/telltales.ts` (small pixels in `telltalesSmall.ts`, paintings in `telltalesLarge.ts`) |
| How faces, hair and hats are drawn | `src/art/knights/people/` (`head.ts` for sprites, `back.ts` for the same heads from behind, `portrait.ts` and `hats.ts` for portraits) |

## In the house game

- **Five people at the gate, from week 6.** Open it from the barracks, or from Your knights. Some leave each week and
  others turn up, so a place you hire from stays empty until next week.
- **It costs a fee now and a wage every week.** The screen says what the wage bill becomes and how many weeks of it are
  left in the purse, before you choose. The house refuses if the purse is short, wages are owed or all 12 beds are taken.
- **Nobody at the gate shares a name with anybody you have.** `openBoard` and `nextWeek` take the people the house knows.
- **Knights a quest promised** are listed under the board while they wait for a bed. They have no fee, and move in at the end of
  the week if there is one. The screen warns you before you hire into the bed they were promised.
- **Sending a knight away** is on Your knights. It says what it saves, and why not if they are hurt or busy.

## How it works

- `makeRecruit(seed, { tier, order })` always gives the same knight for the same inputs. Each part
  (stats, name, look and so on) has its own dice, so adding a trait does not change anyone's face.
- `openBoard(seed)` and `nextWeek(board)` run the hiring board. `makeHousehold(rng, 12)` fills a house
  with twelve people you could not mix up.
- A recruit has the same `look` and `mount` as the eight named knights, plus a `face`.
  `figureFrame()` draws them on foot or mounted and `portraitArt()` paints the portrait.
- `knightFrame`, `isoKnightFrame`, `fallFrame` and `isoFallFrame` take a named knight's id or any
  figure, so a hired knight or a rival jousts, falls and walks the village as themselves. Cache their
  pictures by `spriteKey` or `isoKey`, which go by what is drawn, not by id.
- To see a town full of them, open `/#knightslab?view=village&folk=hired`. The joust's own screen
  still asks for one of the eight until it moves into the game (step A5).
- The eight named knights are untouched, and their names are kept out of the lists by a test.

## Traits you can see

**Draft.** 27 of the 41 traits show as one small thing the knight carries: a chick for a Mother Hen, a goose keeping an eye on
someone Afraid of Geese, an arrow stuck in someone who Misses Barns.

- **Everywhere at once.** Anything drawn from a figure with `traits` shows them: portraits, the village, both joust views, falls,
  the melee, the odd contests and postcards. So keep `traits` when you copy a figure. Nothing is saved, so old saves have them too.
- **Rivals and people for hire too,** so you can read a rival before the lances drop. The Masked Stranger shows nothing.
- **Never on the head.** Hats, hair and moods have that. The first trait goes on the shoulder and the second at the belt; in a
  portrait, one on each shoulder. A smug rival's rosette takes the first shoulder, so only their first trait shows, on the other.
- **The trait list shows the same picture** beside each trait, which is how a player learns them.
- **The other 14 have nothing** because they are about how somebody rides or feels: `cool-head`, `fast-starter`, `poor-loser` and so on.
- **To add one:** a line in `telltales.ts`, at most 12 by 12 pixels in `telltalesSmall.ts` and a painting about 22 pixels across in
  `telltalesLarge.ts`. See them all at `/#recruitlab?view=gallery`.

## Traits you can watch

**Draft.** Six traits change what a knight does about the village. It is for show: the rules never ask, so nobody trains, earns
or arrives any differently, and nothing is saved.

| Trait | What you see |
|---|---|
| Afraid of Geese | A "!", then a long way round any goose. If you haven't won the goose, one waits at the crossroads |
| Carrot Pockets | Their horse follows them about, and waits outside |
| Mother Hen | Three chicks in a line behind them |
| Heavy Sleeper | Asleep on their feet for the first half of a visit to a yard. In the lists, asleep in the saddle |
| Always Whistling | Notes |
| Holds the Map Upside Down | On a long walk, sets off the wrong way, stops with a "?", then runs to catch up |

- **See them all** at `/#knightslab?view=village&town=full&folk=quirks`.
- **The code** is `src/labs/knights/villageHabits.ts`: `walk` bends where somebody is drawn, `followers` is who trails after them,
  and `marks` is the signs over their heads. The pictures are in `villageCritters.ts`.
- **Another goose** only needs `goose: true` on its critter for people to be afraid of it.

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
