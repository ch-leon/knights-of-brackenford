# Loyalty and ambition

**Draft.** Piece 6 of Release 1 ([#142](https://github.com/ch-leon/knights-of-brackenford/issues/142), [spec](release-1/your-knights.md)).
How loyal each of your knights is, why, and the one thing they want most. Every number is a first guess.

- Rules: `src/knights/loyalty/`. Numbers are in `tuning.ts`, words in `words.ts`. It is kept on the knight (`loyalty`).
- What the house game writes down about it: `src/knights/game/memory.ts`.
- On screen: Your knights. Tap the word to see why.
- Tests: `tests/knights/loyalty.test.ts`.

## One rule: no change without a reason

**Loyalty only moves when a fact goes into the [long memory](memory.md).** `putOnRecord(game, facts)` writes the fact and moves
everybody in it, from one table (`MOVES`). So there is nothing to keep in step, and "Why?" can always answer. It shows the three
reasons that moved it most, with their points, and a button shows the rest. A test plays whole careers and adds the lines up to the number.

A memory fades, but what it did to their loyalty doesn't. The faintest are forgotten after many seasons, once there are 400.

## The five words

| Word | From | What it does today |
|---|---:|---|
| Devoted | 80 | Signs again for 10% less |
| Loyal | 60 | Signs again at a fair wage |
| Content | 40 | Wants more if other houses would have them |
| Restless | 20 | Trains a quarter slower. Wants 25% more to sign again |
| Leaving | 0 | Trains a quarter slower, and won't sign again |

- **They start at** 60 for your first four, 50 for anybody hired, and 55 for everybody in a house saved before this.
- **The week somebody turns Restless or Leaving,** the week's news says so.
- **Signing again and walking out** are in [contracts.md](contracts.md).

## What moves it

| What happened | Points | Counts double for a knight who wants |
|---|---:|---|
| Rode in the Grand Tourney, win or lose | +5 | Glory |
| Left out of the Grand Tourney | −6 | Glory, a name |
| Left out of a Quarter-Day | −6 | A name |
| A week of unpaid wages | −5 | Money |
| Sent out Spent, to a competition or on a quest | −5 | |
| A whole season served | +2 | Good company |
| You promised them something | +4 | Whatever it was about |
| You kept a [promise](promises.md), or an oath all season | +12 | Whatever the promise was about |
| You broke it | −20 | Whatever the promise was about |
| They were hurt, so you couldn't keep it | −5 | Whatever the promise was about |
| They saw you break one to somebody else | −3 | |
| Got what they wanted most | +15 | |
| Worth 1.4 times what you pay them, as a season ends | −5 | Money |
| You let their contract run out, and they had to stay a season more | −6 | |
| You made somebody else captain instead of them | −15 | |
| A [horse](armoury.md#horses-as-animals) they knew died | −6, or −12 if you sent it out Tired or old | |
| A horse they know, or were promised, went out under [somebody else](armoury.md#knights-who-mind) who isn't a friend | −3 | |
| You sold a horse they know | −8 | |
| Sent out in much worse than a rival at the same event | −2 | |
| Whoever they [look up to](captain.md) left the house | −10 | |
| Something moved whoever they look up to | A third of it | |
| Something moved your captain | A tenth of it, to everybody | |
| You said yes to them at the [morning court](court.md) | +2, or +4 for putting something right | |
| You said no, or never answered | −3, or −6 once they have had enough | |

- **The entry page and the quest board warn you** before you send somebody Spent.
- **Left out** means fit, at home, rested, and among your best three for it.
- **Oaths count as promises,** as the spec has them. A knight whose oath is broken still sulks for three weeks as well: sulking
  stops their training altogether, and being Restless slows it for as long as it lasts.
- **Friends and rivals** move nobody's loyalty by themselves. A friend matters to a knight who wants good company.
- **Not here yet:** bids turned down (#147).

## What they want most

One thing each, from the day they join. Traits, class and age lean on which (`LEANINGS`). The eight named knights start with a set one: Cael wants the Grand Tourney.

| Ambition | They get it when |
|---|---|
| Glory | They win the Grand Tourney with you |
| Money | They are paid more than anybody else in the house |
| A name | They go by a name they earned here |
| Good company | They ride at a competition, or go on a quest, with a friend |
| The captaincy | They are your [captain](captain.md) as a week ends |
| A pupil | Not given to anybody yet. Turn on `ready` when pages (#148) are in |

When they get it, the news says so, and they want something else. They want something new while there is anything new, and never something they have already.

## Adding to it

- **Something new that pleases or hurts a knight:** add the fact ([memory](memory.md#adding-a-kind-of-fact)) and its row in `MOVES`. Never change `loyalty.now` yourself.
- **Reading it:** `loyaltyWord(k.loyalty.now)`, `k.loyalty.wants`, and `whyLoyal(game, k)` for the reasons in words.

## Still too easy to keep

A season served used to be worth 4, and is worth 2 since [contracts](contracts.md). A house that ignores its knights is now half Restless, but a
careful one is still nearly all Loyal ([figures](balance.md#after-contracts)). [Promises](promises.md) push the other way only on a house that breaks them ([figures](balance.md#after-promises)).

## Open, for Leon

- An oath is a joke, and breaking one costs as much as a real promise. Too much?
- Should you see what a stranger wants before you hire them? Now you find out the day they join.
- Should a knight be able to want the same thing twice, once they have had everything?
