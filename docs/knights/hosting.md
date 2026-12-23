# A tourney of your own

From its second season, your house can hold its own tourney once a season. You pick the event, the twist, the prize, the price of getting in
and something to look at. Tap the keep in the village, then **Host a tourney**. Every name, line and number here is a
**draft** that Leon has not agreed yet.

- Rules: `src/knights/hosting/`. Numbers: `tuning.ts` there. Words: `content.ts`.
- In the house game: `src/knights/game/hosting.ts`. Screen: `src/knights/ui/screens/hosting.ts`.
- The picture: `src/art/knights/village/showground.ts`.
- Tests: `tests/knights/hosting.test.ts`. The survey below: `HOSTING_SURVEY=60 npx vite-node tests/knights/hostingBots.ts`.

**Why:** late seasons leave a house with money and nothing to do with it. A big prize costs far more than the gate
brings in, and pays in renown.

## How it goes

1. **Send the invitations.** The house needs 20 renown and the whole cost up front. The day is next week, or the week
   after if next week has a main event (4, 8 or 12).
2. **It goes on the calendar** beside that week's other competitions. One of your own knights can enter, free.
3. **Count the takings.** The crowd pays, the attraction goes well or badly, and the day gets one to five stars. If you
   sent nobody, it is held without you when the week ends.

## The choices

| Choice | What it does |
|---|---|
| Event | A knockout, all ride all, hold the bridge, pies, dragons, poetry, hats or the parrot. Each borrows a competition's rules |
| Twist | Seven a host could be behind, for the three jousts only. Nobody can order fog |
| Prize | 100, 300, 700 or 1,500 crowns. A better one draws better riders, a bigger crowd and more renown |
| Getting in | Free (most people, one more star), 1 crown, or 2 crowns (fewer people, one less star) |
| To look at | Nothing, pie stall, minstrels, a judging bear or a real dragon. The chance of it going wrong is shown first |

- **Your tourney has a name of its own,** from 0 to 5. After each one it moves one step towards that day's stars. A
  better name brings a bigger crowd. 700 crowns needs a name of 1, and 1,500 needs 3, or nobody believes you'll pay.
- **What your own knight wins stays in the house,** so a good knight makes a cheap tourney.
- **It doesn't count elsewhere:** no points in the race to the Grand Tourney, no earned names, and no keep rooms. You
  could otherwise buy them all.

## Does it use up the money?

Sixty of each, with the house's best knight riding in it. Crowns after everything, own winnings included, then renown:

| House | 100 crowns, 1 to get in, pies | 300, 1 to get in, pies | 700, 1 to get in, nothing | 1,500, 1 to get in, nothing | 1,500, free, dragon |
|---|---|---|---|---|---|
| New: 40 renown, name 0 | −45, 5 | −210, 10 | not yet | not yet | not yet |
| Settled: 150 renown, name 1 | +5, 6 | −132, 13 | −490, 21 | not yet | not yet |
| Known: 350 renown, name 3 | +127, 10 | +52, 18 | −305, 28 | −985, 40 | −1,543, 64 |
| Famous: 600 renown, name 5 | +266, 14 | +260, 24 | −68, 37 | −676, 51 | −1,449, 88 |

- **The big ones use it up.** They cost a rich house up to about 1,500 crowns a season.
- **A small one makes a famous house money,** at most about 260 crowns a season, but earns few stars, so the name falls
  if you keep doing it.
- **Nobody has to hold one,** so a house that only wants to save still gets rich.

## Adding to it

- **An event:** add a row to `EVENTS` in `content.ts`, named after the competition whose rules it borrows. One the game
  has no screen for isn't offered.
- **A twist:** add its id to `ARRANGED` in `content.ts`.
- **An attraction:** add its words to `EXTRA_TEXT`, its numbers to `EXTRAS` in `tuning.ts`, and draw it in `showground.ts`.
- **Reading an offer:** a tourney of your own is an `Offer` with `hosted` set. Take its prizes, fee and entry rules from
  `numbersOf(offer)`, and its name from `textOf(offer)`, both in `src/knights/tourney/offer.ts`. The tables in
  `tuning.ts` and `content.ts` describe the competition it borrows from, so they are wrong for it.

## Open, for Leon

- Is the second season the right time for it? It takes week 13 in the game's one new thing a week.
- Should a famous house be able to make money from a small tourney, or should every one cost something?
- Is one knight of your own the right limit? With three, a famous house made about 500 crowns a time.
- Should winning your own tourney count towards the Grand Tourney after all?
