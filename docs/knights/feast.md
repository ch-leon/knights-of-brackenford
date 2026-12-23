# A feast

Once a season your house can hold a feast. You choose the food, ask eight people, and decide who sits beside whom.
Tap the keep in the village, then **Hold a feast**. It opens in week 11. Every name, line and number here is a
**draft** that Leon has not agreed yet.

- Rules: `src/knights/feast/`. Numbers: `tuning.ts` there. Tastes and words: `content.ts`.
- In the house game: `src/knights/game/feast.ts`. Screen: `src/knights/ui/screens/feast.ts`.
- The table: `src/art/knights/village/feast.ts`.
- Tests: `tests/knights/feast.test.ts`. The survey below: `FEAST_SURVEY=30 npx vite-node tests/knights/feastBots.ts`.

**Why:** it is a small puzzle made of people you know, and something to spend late-season money on. A
tourney of your own is about the crowd and the purse. A feast is about who gets on with whom.

## The table

Eight chairs in a row. **People only notice whoever is right beside them.**

- **Everybody is one of five sorts:** loud, quiet, proper, hungry or odd. They like one sort and can't stand another.
  A knight's class decides, and a few traits change what sort they are. A neighbour's comes from their one strong opinion.
- **Each person beside you is worth one point,** up or down. A friend is one more, a rival one less, and somebody you are
  Not Speaking to is two less. Above nothing is a happy evening, and below is a cross one.
- **An empty chair is nobody,** so it keeps two people apart. It takes four guests to call it a feast.
- **Nothing is left to chance.** The mood under each chair is how that evening will go.

| Food | Crowns | Renown, if all eight are happy | Who else comes |
|---|---:|---:|---|
| Soup and bread | 60 | 6 | Your own, your lodgers, and neighbours who aren't in a feud with you |
| A proper roast | 220 | 16 | Neighbours in a feud with you too |
| The works | 600 | 36 | Your liege too |
| The works, and the pudding | 1,300 | 60 | The same, and everybody cross gets a point back |

## What comes of it

| Who | A happy evening | A cross one |
|---|---|---|
| A neighbour | They feel 1 or 2 better about you | 1 or 2 worse |
| Your liege | 4 or 8 favour | The same, lost |
| A lodger | Leaves 10 or 20 crowns under a plate | Breaks as much |
| Your knight | 5 or 10 experience | Nothing |

- **Renown** goes up by an eighth of the food's for each happy guest. Each cross one takes back half of that.
- **Two who are Not Speaking become friends** if a peacemaker sits between them: a Cleric, Lady Ottoline and her soup, or
  a knight who is Always Whistling, a Mother Hen, a Team Player or a Silver Tongue.
- **Two of yours who sit together, both happy, become friends.** Both cross, and they fall out. One pair of each at most,
  and only knights with no tie already.
- The story afterwards has a line for everybody who was happy or cross. The Crier hears about it too.

**Not that week:** if you owe wages, or hold a tourney of your own (any offer with `-hosted` in its id). A knight on a quest
is away. A hurt one is carried down, and one who rode that day is back by supper.

## Is it worth thinking about?

Thirty houses each. Careless is eight guests at random. Careful is up to 300 swaps, keeping any that are no worse.

| House | Food | Careless: happy, cross, renown | Careful: happy, cross, renown |
|---|---|---|---|
| New, four knights | Soup | 1.6, 2.0, 0.8 | 6.7, 0, 5.0 |
| New, four knights | The works | 1.5, 2.2, 3.5 | 7.1, 0, 32.4 |
| Eight knights, two lodgers | The works | 1.8, 2.3, 4.3 | 7.8, 0, 35.2 |
| Eight knights, two lodgers | The pudding | 1.8, 0.3, 12.6 | 7.6, 0, 57.4 |

## Adding to it

- **A guest:** give them a `GuestText` in `content.ts` and a row in `guestList()` in `src/knights/game/feast.ts`. What their
  evening is worth goes in `comesTo()` and `ringBell()` there. Patrons would join this way.
- **A line:** add it to its list. Lists are used in turn, a season at a time.

## Open, for Leon

- Is a neighbour's feeling allowed to move by who they sat beside? Until now only your answers to letters moved it.
- Should the moods stay visible while you lay the table, or be a surprise until the bell?
