# Promises

**Draft.** Piece 8 of Release 1 ([#144](https://github.com/ch-leon/knights-of-brackenford/issues/144), [spec](release-1/your-knights.md#promises)).
Something you say now and pay for later. Every number is a first guess.

- What each promise is, its numbers and its words: `src/knights/promises/`.
- Giving, keeping and breaking one: `src/knights/game/promises.ts`. It is kept on the knight (`promise`), so it is saved with them.
- Who asks for one at court: `src/knights/game/matters/promises.ts`.
- Tests: `tests/knights/promises.test.ts`.

## The six

| You say | Kept when | Counts double for a knight who wants |
|---|---|---|
| "You'll ride in the Grand" | They ride in it this season | Glory |
| "There's a raise coming" | You give it, on Your knights, in the season's last 4 weeks. A tenth more, for good | Money |
| "Nobody will take your place" | You hire nobody better of their class before the season ends | |
| "I won't sell you" | You don't sell them or send them away before their contract ends, or the end of next season if they have none | |
| "You'll be captain" | You make them [captain](captain.md) by the end of next season | The captaincy |
| "I'll find you a pupil" | They teach a page by the end of next season. **Off until there are pages (#148)** | A pupil |

- **One to each knight, four in the house.** An oath counts as that knight's one, but not towards the four.
- **With fewer than 4 weeks left,** a promise about the season is about the next one.
- **You can make one** when a knight asks for it at the [morning court](court.md), on the day somebody joins you, or in a contract talk (#44).
- **Quests that bring somebody home** don't break "Nobody will take your place". Only hiring does.

## What it does to loyalty

| | Points | About what they want most |
|---|---:|---:|
| You give your word | +4 | +8 |
| You keep it | +12 | +24 |
| You break it | −20 | −40 |
| They were hurt, so you couldn't put them in the Grand Tourney | −5 | −10 |
| They were at home and saw you break somebody else's | −3 | −3 |

**For a season, a knight who saw you break one gets nothing from a new one when you make it.** They still gain if you keep it. In a contract talk it is worth half as much.

## You are always told first

| What would break it | Where it says so |
|---|---|
| Finishing the week | A line in the village's notice, a dot on Knights, their page, and Next week asks for a second tap |
| Entering the Grand Tourney without them, or something else that week | The entry page |
| A quest that would still be going | The quest board, before you send them |
| Hiring somebody better | The hiring page |
| Selling them or sending them away | The button that does it |

`aboutToBreak(game)` and the end of the week ask the same function, so they can't disagree. The bots count any promise that breaks without it
saying so first, and there have been none.

## Adding to it

- **Something that keeps one,** such as `makeCaptain`: call `keepWord(game, knightId, 'captain')`. It does nothing if they weren't promised it.
  A promise nothing can keep yet, such as the pupil, stays off with `ready` in `KINDS`.
- **Offering one somewhere new:** `promisesFor(game, id)` says what they would take, `promiseTerms` says it in words, and `givePromise` gives it.
  In an answer at court, set `promise` and the court does the rest.
- **A price:** `promiseWorth(game, id, promise)` is the share of the wage they ask for that it can stand in for.
- **Sales** have to go through `answerPost` or `sendAway`, or "I won't sell you" won't notice.

## Open, for Leon

- Losing 3 points with everybody who saw is an addition. The spec says only that they see. Without it, selling somebody you promised to keep would cost nothing, because they have gone.
- Should a promise about what somebody wants most really cost 40 to break? It takes a Loyal knight to Restless in one go.
