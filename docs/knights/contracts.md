# Contracts

**Draft.** Piece 9 of Release 1 ([#44](https://github.com/ch-leon/knights-of-brackenford/issues/44), [spec](release-1/your-knights.md)).
Every knight is yours for one to three seasons. Then they sign again, or they walk out of the gate. Every number is a first guess.

- Numbers, sums and words: `src/knights/contracts/`. The contract is kept on the knight (`contract`).
- Talking, signing and leaving: `src/knights/game/contracts.ts`. Saved there: whoever has left and is still looking for a house.
- On screen: Your knights says when each one ends. **Talk about a new one** opens the contract page. Hiring asks how long.
- Tests: `tests/knights/contracts.test.ts`.

## How it goes

| When | What happens |
|---|---|
| Somebody joins | You choose one, two or three seasons. One takes 15% off the fee and three adds 20%. This season counts as the first, unless it is week 7 or later |
| Week 8 of the last season | Talks open. The village's notice, their page and the [morning court](court.md) all say so |
| Week 12 ends | Anybody with nothing signed walks out, for nothing |
| The three weeks after | They find a rival house, and ride for it from then on |

- **Your first four:** Cael one season, Torra and Aldous two, Pip three.
- **At most two walk out in one season,** the least loyal first. The rest stay one more at what they were asking, and hold it against you (−6).
- **Somebody hurt or on a quest** finishes that, and then goes.
- **Somebody retiring** stays until they do, and signs nothing.
- **If nobody at all is left,** two volunteers come up from the village for a season.
- **A house saved before this** gets one to three seasons, spread evenly.

## What they ask

What anybody as good would ask a stranger, and then:

| What | Changes the wage by |
|---|---|
| Devoted | −10%, and never brings up other houses |
| Loyal | Nothing: a fair wage |
| Content | Up to +30%, by how many of the seven houses would have them |
| Restless | +25%, and up to +30% the same way |
| Leaving | They won't sign. Win back some loyalty before the season ends |
| No release price | +10% |
| [Your word](promises.md) on something | −10%, or −15% when it is about what they want most. Half that from somebody who has seen you break one |

Signing costs 1, 2.5 or 4 weeks of the new wage, for one, two or three seasons. From 45 they sign for one season at a time. Nobody signs with a house that owes wages.

**A wage only changes with a new contract.** The raise at each season's end has gone. So a long contract is cheap with somebody who is
still learning, and they mind: anybody worth 1.4 times their wage as a season ends takes 5 off their loyalty, and 10 if money is what they want most.
Their page says so all season. This is Claude's addition, because the spec found loyalty too easy to keep.

## The release price

Twenty weeks of the wage. As the talks open in week 8, one house a season may meet one: 8% for each house that would have that knight, 50% at most,
half that for somebody Loyal, never for somebody Devoted. The contract then ends with the season, so you have five weeks to talk them round
with a new one. If you don't, that house pays and has them.

## For other systems

| Call | What it gives |
|---|---|
| `contractsEnding(game)` | Everybody who will talk now, best first |
| `askOf(game, k)`, `termsFor(game, k, seasons, withRelease, promise?)` | What they want, and what it comes to |
| `signAgain(game, id, seasons, withRelease, promise?)` | Signs them, and gives your word if you add a promise |
| `goingAnyway(game)` | Everybody no neighbour should bid for: retiring, packed, or already paid for |
| `freeKnights(game)` | Whoever has walked out and has no house yet |

## Open, for Leon

- Is losing two or three knights in ten seasons, against your will, the right amount?
- Should a knight on too little mind it, or is a cheap long contract your reward for planning?
- A promise made in week 8 can be over by week 12, but the smaller wage lasts as long as the contract. Is that too good a deal?
- A house that meets a release price it can't quite afford pays all it has, and you still get the full price. Should it have to have the money?
- Should you be able to haggle? Now it is their price, a shorter contract, or nothing.
