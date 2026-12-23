# Balance over ten seasons

Bots play the whole house game, everything joined up: hiring, wages, the village, rooms, lodgers, quests, the liege, a
feast and a tourney of their own each season, and real jousts with a call each pass. Ten kinds of player, 32 houses each, ten seasons.
The bots are in `tests/knights/gameBots.ts`, and `gameBots.test.ts` checks a few houses on every pull request. Rerun the tables with
`GAME_SURVEY=32 GAME_SEASONS=10 npx vite-node tests/knights/gameBots.ts`, adding `GAME_PLANS=family,plain` to pick some.

## Where it stands

The middle house of each 32. "Weeks" is weeks of wages put by.

| A house that | Weeks, after 1 / 3 / 5 / 10 seasons | Weeks in debt | First places, season 1 / 10 | Won the Grand in season 10 |
|---|---|---|---|---|
| plays sensibly, and reads the rival | 4 / 5 / 6 / 5 | 0% | 34% / 58% | 34% |
| the same, but leaves the calls to the knights | 4 / 4 / 5 / 6 | 0.8% | 29% / 52% | 34% |
| never hires | 6 / 8 / 13 / 16 | 0% | 32% / 56% | 47% |
| wants only six knights | 4 / 6 / 6 / 6 | 0% | 34% / 58% | 47% |
| skips quests | 3 / 5 / 5 / 4 | 1.9% | 34% / 58% | 56% |
| hardly rides | 4 / 4 / 5 / 6 | 0.1% | 47% / 56% | 31% |
| spends everything at once | 1 / 2 / 2 / 2 | 21.8% | 34% / 59% | 41% |
| holds only cheap tourneys | 4 / 4 / 6 / 5 | 0% | 34% / 57% | 44% |
| never holds a feast or a tourney | 4 / 5 / 6 / 6 | 0% | 34% / 58% | 53% |
| ignores quests, rooms, lodgers, the liege and both of those | 3 / 6 / 8 / 7 | 0.6% | 35% / 55% | 56% |

- **Feasts and tourneys of your own use up a small rich house's money.** Without them, a house that never hires had 27 weeks of
  wages put by after ten seasons, not 16. They cost a sensible house about one week, and bring it 300 renown.
- **Nobody gets rich from holding cheap tourneys.** That house ends no better off than the one holding the best it can afford.

- **A poor start recovers.** Houses that began broke and in debt, with weak knights, or with three of four hurt, owed wages for
  four weeks on average at worst, and were still building ten knights or more by season three.
- **Reading the rival is worth it:** 70% of jousts won, against 65% for knights left to themselves.
- **No class is always or never worth hiring.** Archers joust worst for the same wage, since no jousting number reads their archery.

## What each room is worth

Given free from the first week, then compared with the same 32 houses without it, after eight seasons. Measured before feasts and tourneys of your own.

| Room | Crowns earned | Anything else |
|---|---|---|
| Map room | +9,200 | +220 renown |
| Guest wing | +5,200 | +240 renown |
| Cheese dungeon | +5,000 | Nothing at all before it also paid the last week |
| Dressing-up room | +2,600 | +170 renown |
| Great hall | +2,600 | |
| Library | +1,800 | Knights nearly 10 better overall, and dearer to pay |
| Bath house | +1,500 | |
| Printing room | +800, within the noise | +1,140 renown |
| Pages' loft | +400, within the noise | |
| Trophy room | +300, within the noise | +640 renown |

The noise is about 1,200 either way.

## Still out of line

Each of these needs a choice, not a correction.

- **A house that never hires is still the richest.** Four knights enter 33 competitions a season, up to twelve enter 39, and four cost far less.
- **Winning gets easier every season.** Knights grow and the competitions don't. Raising every level by 2 a season (15 at most) holds
  first places at about 40%, but then the house that ignores half the game goes broke by season ten.
- **Renown stops mattering.** Nothing asks for more than 40, and a house has about 130 after one season.
- **Lodgers hardly change the money.** All of them were within the noise except the dragon, and it only just.
- **Traits are gentle.** Given to all four starters, the strongest moved jousts won by about 4 in 100.
