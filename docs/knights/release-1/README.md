# Release 1 specs: The One Who Left

**Draft**, 24 December 2026. Leon chose these two systems as the first to spec and asked for them to become issues. The
detail and every number are Claude's first drafts.

After this release a player can say: **"I broke a promise to Cael, and he beat me in the final in their colours."** Your knights want things, age and leave. The seven rival houses hire, sell and change. Every number here is a first draft for the bots to correct.

- [The long memory and the morning court](memory-and-court.md): the two pieces everything else talks through
- [Your knights](your-knights.md): loyalty, ambition, promises, contracts, tired legs, age, captain
- [The seven houses](seven-houses.md): rivals who hire, sell, poach and change
- [Build order](build-order.md): sixteen pieces in five waves, with their issues

## How it plays out in a first season

Nothing here is scripted. Cael simply starts with a one-season contract and wants to win the Grand Tourney.

| Week | What you see |
| --- | --- |
| 3 | Your knights now show how loyal and how tired they are, and what each one wants |
| 6 | Hiring opens. You sign a brilliant archer, and Cael is an archer |
| 8 | The first morning court. Cael asks you to promise him the Grand |
| 10 | Lady Strake offers good money for him. You have wages to pay |
| 12 | The Grand Tourney. Only one of yours has earned a place, and it isn't Cael |
| 13 | His contract is up. He tells you why he is leaving, and what you did |
| 15 | He rides against you in Lady Strake's colours, and he knows which call you always make |

Keep the promise instead and you may lose the Grand, but Cael signs for three more seasons and Pip starts copying him. Both are good stories.

## Why these two systems fix the balance

The bots ran again, 16 houses for ten seasons, on `ad234b10`, to see where the game goes soft:

- **You outgrow everybody.** A sensible house goes from 52 to 71 overall. The rival riders go from 52 to 60, because they only gain a little each year and never change.
- **The best knight rides every week.** The busiest rides about 12 times a season, against about 5 for the average one. Nothing makes you rest them.

Ageing stops a house growing for ever, tiredness makes you use the squad, and rivals who buy and sell keep up.

## How we will know it worked

| Bots playing ten seasons (the targets need 128 houses) | Today | Target |
| --- | --- | --- |
| First places in season ten, playing sensibly | 58% | 35% to 45% |
| Grand Tourneys won by a house that ignores the new systems | As many as a sensible one | At most half as many |
| Weeks of wages saved by a house that never hires | 16 | No more than a sensible house |
| Knights a sensible house loses against its will | 0 | 2 to 5 in ten seasons |
| Houses that meet a former knight in the saddle by the end of season three | 0% | At least 60% |
| Ways to run a house that win about as often: raise pages, buy stars, keep six veterans | Not measured | All three within a fifth of each other |

Then the test that matters: five people play two seasons, and we ask each of them to name a knight and say what happened to them.

## Choices the rest follows from

Made by Claude, open for Leon to change.

1. **A knight can leave for nothing** when their contract ends, even one of your first four. You always get at least four weeks' warning.
2. **A season is a year of age.** Aldous, who is 45, will retire during most careers. Pip, 17, will reach his best around season ten.
3. **Every opinion can be tapped to see why.** No hidden moods. Players forgive losing a knight if they can see what they did.
4. **Nobody dies in this release.** Leon chose rare deaths in wars, plots and dungeons, and those come later.
5. **Rooms in the keep and lodgers arrive later,** in season two, to make space for the story above.

## Not in this release

Loans and swaps, scouting, the season table, a purpose for renown, officers beyond one coach, spies, war and dungeons. The specs leave a place for each.
