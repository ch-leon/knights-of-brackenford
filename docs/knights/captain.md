# The captain, and who looks up to whom

**Draft.** Piece 11 of Release 1 ([#146](https://github.com/ch-leon/knights-of-brackenford/issues/146), [spec](release-1/your-knights.md)).
What happens to one knight reaches the others, so letting one go can cost you more than one. Every number is a first guess.

- Rules: `src/knights/captain/`. Numbers are in `tuning.ts`, words in `words.ts`. Both are kept on the knight (`captain`, `hero`).
- Choosing a captain, and what anything would cost: `src/knights/game/captain.ts`. What they feel: `putOnRecord` in `src/knights/game/memory.ts`.
- On screen: Your knights, the Post page when a neighbour wants to buy somebody, and the [morning court](court.md).
- Tests: `tests/knights/captain.test.ts`.

## The captain

- **You choose one,** on Your knights. The first costs nothing, and there is no captain until you choose.
- **Everybody feels a tenth** of whatever moves the captain's [loyalty](loyalty.md), good or bad.
- **Changing captain costs the old one 15.** The page says so, and who else would feel it, before you do it.
- **A knight who wants the captaincy** gets their wish as the week ends, and 15 loyalty.
- If the captain leaves, nobody is captain until you choose again.

## Who looks up to whom

Each knight looks up to one other at most, and feels **a third** of whatever moves that knight's loyalty. They choose for themselves, in this order:

1. **Whoever taught them.** Teaching somebody at court makes them look up to their teacher at once, whoever it was before. Pip and Bram were
   taught by Torra before the game began.
2. **A friend** who is rated better than they are.
3. **The best of their class** in the house, if that is at least 5 better overall than they are.

- They have to have lived together for three weeks first, unless one taught the other at court.
- **Never somebody they are Not Speaking to.** It stops the moment they quarrel, and ends as that week does.
- Otherwise they keep the hero they have, even once they are better.
- Small things add up: three yeses to a hero are worth two points to whoever looks up to them, not nothing.
- **It goes one step.** What you feel for somebody else isn't passed on. Losing your own hero is, because that happened to you.

## When somebody leaves

- **Whoever looked up to them loses 10,** and a third of that reaches whoever looks up to *them*.
- **Letting somebody follow** sends them off to find another house, like anybody whose [contract](contracts.md) has run out.
- **You are told first,** by name and by number. `ifTheyWent()`, `ifSold()` and `ifCaptain()` do the thing to a copy of the game and compare, so the
  warning can't differ from what happens.
- **Anybody who isn't Loyal afterwards may come to court** and ask to follow. Pay them to stay, let them go, or say no.
- **They look up to nobody for six weeks.**
- **Retiring costs nobody any loyalty.** It isn't your doing, and you can't prevent it.

In six bot houses, after six seasons, between six and eight of twelve knights looked up to somebody, and the most admired had two to four admirers.

## Joining it up

- **Another way to leave:** write its fact with `putOnRecord(gameWithoutThem, [fact], gameWithThem)`, as `sendAway()` does. The rest follows.
- **Teaching:** `taughtBy(knights, pupil, teacher, turn)`. Pages (#148) should use it.
- **Reading it:** `captainOf()`, `heroOf()` and `admirersOf()`. Don't read `hero` off the knight, because they may be Not Speaking.
- **An answer at court that sends somebody away:** set `leaves`.

## Open, for Leon

- Should the captain do anything else, such as speak for everybody at court?
- Should a knight who wants the captaincy mind when you choose somebody else?
- Should losing the captain cost the whole house something? Today only whoever looked up to them feels it.
