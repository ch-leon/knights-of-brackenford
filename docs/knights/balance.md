# Balance over ten seasons

Bots play the whole house game, everything joined up: hiring, wages, the village, rooms, lodgers, quests, the liege, a
feast and a tourney of their own each season, and real jousts with a call each pass. Ten kinds of player, 32 houses each, ten seasons.
The bots are in `tests/knights/gameBots.ts`, and `gameBots.test.ts` checks a few houses on every pull request. Rerun the tables with
`GAME_SURVEY=32 GAME_SEASONS=10 npx vite-node tests/knights/gameBots.ts`, adding `GAME_PLANS=family,plain` to pick some.

## Before Release 1

The figures [Release 1](release-1/README.md) is judged on, measured on `ad234b10`, before any of it was built: 128 houses of
each kind, ten seasons. One command prints both tables, and always gives the same ones for the same code:

- `npx vite-node tests/knights/releaseBots.ts` plays 16 houses of each kind, in about a minute.
- `RELEASE_HOUSES=128 npx vite-node tests/knights/releaseBots.ts` plays the ones to write down, in about five.

| Figure | Before | Target |
|---|---|---|
| First places in season ten, playing sensibly | 58% | 35% to 45% |
| Grand Tourneys won in a career, ignoring everything / sensibly | 3.1 / 2.5 | At most half as many |
| Weeks of wages saved, never hiring / sensibly | 14 / 5 | No more than a sensible house |
| Knights a sensible house loses against its will | 0 | 2 to 5 |
| Houses that met a former knight in the saddle by the end of season three | 0% | At least 60% |
| Three ways to run a house: first places, whole career | Raise 52%, stars 52%, veterans 46%: 12% apart | Within 20% of each other |
| The same three: Grand Tourneys won in a career | Raise 3.0, stars 2.6, veterans 2.1: 30% apart | Within 20% of each other |
| Competitions a season, busiest knight / average knight, sensibly | 11.3 / 3.7 | Busiest 8 or fewer |

| A house that | Knights, season 10 | Overall, season 10 | First places, season 10 / career | Won the Grand, season 10 / times in a career | Weeks saved | Sent away | Rides, busiest / average |
|---|---|---|---|---|---|---|---|
| plays sensibly | 12.0 | 72 | 58% / 53% | 37% / 2.5 | 5 | 4.7 | 11.3 / 3.7 |
| ignores everything it can (`plain`) | 12.0 | 67 | 57% / 53% | 34% / 3.1 | 5 | 2.7 | 10.4 / 3.6 |
| never hires (`family`) | 8.6 | 71 | 55% / 46% | 30% / 1.9 | 14 | 0 | 10.7 / 5.7 |
| raises its own (`raise`): beginners, kept for good | 12.0 | 77 | 65% / 52% | 58% / 3.0 | 3 | 0 | 10.9 / 3.4 |
| buys stars (`stars`): eight at most, the weakest makes room | 8.1 | 77 | 59% / 52% | 40% / 2.6 | 7 | 4.8 | 10.8 / 5.5 |
| keeps six veterans (`veterans`): 28 or older when hired | 6.1 | 75 | 54% / 46% | 38% / 2.1 | 20 | 4.4 | 10.7 / 5.7 |

- **The three ways are nearly level on first places, but not on the Grand Tourney.** Six veterans win it least and end up the richest.
- **Raising beginners is the strongest by season ten,** because everybody learns and nobody fades. Ageing should cut into that.
- **"Never hires" doesn't mean four knights.** Quests bring some home, so that house has eight or nine by season ten.

How they are counted:

- **Lost against its will** is anybody who goes except when the bot sends them away. A system where the bot agrees to a knight
  leaving, such as selling, must say so in `play()`.
- **Met a former knight** is a joust between one of yours and somebody with the id of a knight who left.
- **Rides** are competitions entered, contests included. The average counts everybody in the house, even those who never rode.
- **Ignoring everything** is `plain`, which skips quests, rooms, lodgers, the liege, feasts and hosting. Leave each Release 1 system out of it too.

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
