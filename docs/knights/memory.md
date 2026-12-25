# The long memory

One record of who did what to whom, which every system can read. It is piece 2 of Release 1
([#138](https://github.com/ch-leon/knights-of-brackenford/issues/138)). Rules: `src/knights/memory/`. What the house game
writes: `src/knights/game/memory.ts`. The answer to "Why?" on Your knights comes from it ([loyalty](loyalty.md)), and so do most of the people at the [morning court](court.md).

## What one fact holds

| Field | What it is |
|---|---|
| `turn` | The week, counted from the start of the game |
| `what` | The kind of fact |
| `by`, `to` | Who did it, and who it was done to: people, and the house they belonged to **on the day** |
| `other` | Anybody else in it: who went instead, or who did the buying |
| `about` | The id of what it was about, such as a competition |
| `weight` | How much it mattered, from −3 to 3 |
| `knows` | Everybody who knows, if it is a secret. Left out, the whole land knows |

- **Facts, never feelings.** "Left out of the Grand" goes in. "Is angry" is worked out by whoever reads it.
- **A side with nobody named is the house itself.** For your house, that is you.
- **One thing that happened to twelve knights is one fact** with twelve people in it, not twelve facts.
- **A family goes in by its own id,** as a knight does: `ours(game, 'tull')`. Being given land is a `granted` that weighs 3.
- **Ids are for life and hold no house.** A rider who moves keeps old facts under the old house, and the memory keeps
  its own list of names, so it can still name somebody who has gone.
- **Never write about `stranger` or a `wanderer-…`.** Those ids are used again for different people.

## Fading

Ordinary memories count for half as much after each season, a little less every week. Scars always count in full. At most
400 ordinary memories are kept, and the faintest and oldest go first. Scars are never dropped.

## What is written today

First guesses, all in `tuning.ts`, for the bots to correct once something reads them.

| Kind | When | Weight |
|---|---|---:|
| `won` | One of yours wins a Quarter-Day / the Grand Tourney | 2 / 3 |
| `lost` | They rode in it and didn't win | −1 |
| `leftOut` | They are among your best three for it, could have ridden, and sat at home with nothing on | −1 / −2 |
| `unpaid` | A week ended with wages owing | −2 |
| `spent` | You sent them to a competition or on a quest while Spent | −2 |
| `served` | They were here for all of a season | 1 |
| `promised` | You gave them your word ([promises](promises.md)) | 1 |
| `kept` | You kept it, or an [oath](recruits.md#oaths-with-small-print). `about` says which promise, and an oath has none | 2 |
| `broke` (scar) | You broke it | −3 |
| `couldnt` | They were hurt, so you couldn't keep it | −1 |
| `saw` | They were at home and saw you break a promise to somebody else, who is in `other` | −1 |
| `wish` (scar) | They got what they wanted most | 3 |
| `letGo` | You sent them away | −2 |
| `granted` | You said yes to them at the [morning court](court.md) | 1 |
| `refused` | You said no | −1 |
| `unanswered` | You never answered | −1 |
| `ranOut` (scar) | Their [contract](contracts.md) ran out and they left | −2 |
| `noContract` | It ran out, and they stayed a season more | −2 |
| `underpaid` | A season ended, and they are worth 1.4 times their wage | −1 |
| `felt` | Something moved their captain, or whoever they [look up to](captain.md). It carries its own `points` | 1 or −1 |
| `heroLeft` | Whoever they looked up to left the house | −2 |
| `stoodDown` (scar) | You made somebody else captain instead of them | −3 |
| `followed` | They left to follow somebody, because you let them | −2 |
| `horseDied` (scar) | A [horse](armoury.md#horses-as-animals) they knew died under one of your riders. `about` is its name | −2 |
| `horseRisked` (scar) | The same, and you had sent it out Tired or old | −3 |
| `horseGiven` | You sent somebody else, in `other`, out on a [horse they know](armoury.md#knights-who-mind) or were promised. `about` is its name | −1 |
| `horseSold` (scar) | You sold a horse they know. `about` is its name | −3 |
| `worseGear` | They went to a competition in much worse than a rival of theirs, in `other` | −1 |
| `rivalHorse` (scar) | A rival's horse died against your rider, and their house remembers | −3 |
| `friendGone` | A [family](land.md#families) you turned away was liked by one that lives here, who is in `to`. The one that went is in `other` | −3, or −1 if they never got past the gate |
| `foeGone` | The same, and they couldn't stand them | 3 or 1 |
| `sold` (scar) | You sold them to a neighbour who wrote | −3 |

- **Being left out counts when you sent nobody,** unless the house couldn't have entered. A knight who was hurt, away, Tired,
  Spent, riding in something else or without a place in the Grand Tourney wasn't left out.
- **A tourney held at your own place** is never a main event.
- **Not here yet:** "a final won together", the spec's other scar. Every main event is won by one rider, so there is none to remember.

## Asking it

```ts
reasons(game.memory, { person: 'cael' }, { house: game.house.colours }, turnOf(game.house)); // up to three facts
why(game.memory, 'cael', { house: game.house.colours }, turnOf(game.house), game.house.colours); // the same, in words
// "You left Cael out of the Grand Tourney and sent Bram. Season 1, week 12."
```

`reasons` gives the strongest first, and only what the one being asked knows about. For a sum of your own, take `involving()`
and `strength()`.

## Adding a kind of fact

1. Its name in `types.ts`, whether it is a scar and its weight in `tuning.ts`, and its line in `words.ts`.
2. One place that writes it, with `putOnRecord(game, facts)`. Nobody else writes that kind.
3. If it should please or hurt a knight, a row in `src/knights/loyalty/tuning.ts`. Nothing else moves [loyalty](loyalty.md).

A kind this version has never heard of is kept in the save and not shown. Screens send knights away with `sendAway()` and answer
letters with `answerPost()`, so that both are remembered.

Feuds, friendships, deeds and letters stay where they are. The memory doesn't copy them.
