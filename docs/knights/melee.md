# The melee

Four against four on foot ([bible](bible.md), section 9). The names, numbers and jokes are drafts.
Play it at `#meleelab`, or in the [house game](house-game.md) when [The Great Muddy Melee](competitions.md) comes round.

- Rules: `src/knights/melee/`. Every number is in `tuning.ts` and every word in `words.ts`.
- Screen: `src/knights/melee/screen/`. The lab in `src/labs/knights/melee/` opens the same one.
- Tests: `tests/knights/melee.test.ts`, `meleeScreen.test.ts`, and `meleeCalendar.test.ts` for its place in the season.
  The bots that check the balance are in `meleeBots.ts` beside them.

## How it goes

1. **See who you are facing**, what sort of day everyone is having, and one true thing overheard about
   where they will stand.
2. **Place your four.** Any split is allowed, including the daft ones.

   | Post | What they do | Wants |
   |---|---|---|
   | The front | Meet them head on, then go for the banner | Strength, Melee, Defense |
   | The side | Sneak round to their banner | Speed |
   | The banner | Guard yours, and shoot blunt arrows while it is quiet | Archery, Defense |

3. **Watch, and shout twice.** It runs itself a beat at a time, about 11 beats and never more than 16.

   | Shout | What it does | The catch |
   |---|---|---|
   | Have at them! | Everyone hits harder for two beats | And gets hit harder |
   | Round the banner! | All back home with shields up | You give up the ground |
   | Get that banner! | All but your guards run for it | Nobody holds the front |
   | On your feet! | Gets a fallen knight up | Barely any fight left in them |

You win by pulling up their banner, which only moves while nobody is beside it, or by being the last side
standing. After 16 beats the judges want their supper: they look at the banners first, then at who has
more fight left. That stops four knights hiding round a pole from being a plan.

## Knights who bend the rules

- **Clerics** pick fallen friends up, twice at most.
- **Commanders** give you a third shout while they are on their feet.
- **Berserkers** hit harder, but after flooring somebody they go too far and run for the other banner,
  whatever you told them. "Round the banner!" fetches them back.

Piety is also fight in reserve: a floored knight may get back up alone, once.

## What the bots found

Thousands of melees a row, with four hired knights of different classes a side. The left side uses the
shape shown and the right places itself like a rival house. Shapes are front, side, banner.

| Shape | Wins | | Shape | Wins |
|---|---|---|---|---|
| 2-0-2 | 58% | | 1-1-2 | 45% |
| 3-0-1 | 58% | | 0-1-3 and 2-2-0 | 40% |
| 2-1-1 | 55% | | 1-0-3 and 3-1-0 | 39% |
| 0-2-2 | 52% | | 1-3-0 | 34% |
| 0-3-1 | 51% | | 0-0-4 | 30% |
| 1-2-1 | 49% | | 4-0-0 and 0-4-0 | 29% |

- **Where you stand people matters most.** The best shape wins 29 points in 100 more than the worst.
  Putting the right knight in each post, and not the wrong one, is worth another 8.
- **Shouts come second.** Never shouting wins 35%, shouting at random 41%, and sensible shouts 58%.
- **Better knights win more, not always.** Better by 5 in every stat wins 65%, by 10 wins 78%, by 20 wins 92%.
- **Every stat counts.** Twenty more in one stat for the whole team wins between 57% and 60%.
- **Every class has a use.** Swapping one knight for a given class moves the team between 46% (Archer,
  Berserker) and 54% (Cleric). In the joust that spread is 40% to 56%.

Rerun it with `MELEE_SURVEY=2500 npx vite-node tests/knights/meleeBots.ts`.

## For the other pieces

- **A screen** calls `startMelee()` and then `fightBeat()` once a beat. Each `Beat` lists what happened in
  the order to show it: people getting up, moves, blows, and a line for the crowd. Pass `null` for no shout.
  Leaving a side out lets its captain decide, which is how rivals play.
- **A save** needs only the calls: `muster.ts` turns a whole melee into a list of them, where your four stand
  and then a shout or `wait` for every beat. The same ones always give the same melee.
- **The calendar** plays it through `currentBout()` and `playCall()` like any other sport. Before you have
  placed your four, the match's `melee` is null: show `rumourAt()` and each knight's `formOn()`, then call
  `playCall()` with `placingCall()`. `against` is where the rivals really stand, so keep it off the screen.

## The screen

`openMelee()` takes the melee as `currentMelee()` gives it, how to draw everybody, and `onCall`. It asks `onCall`
to make and save each call before showing it, and asks again if it gets null back. Opened part way, it waits for
Play. Yours have cream underfoot and theirs have red, because two houses can both be green.

In the lab, pick your four from the eight named knights and the other four are against you. The address holds the
teams, where yours stand and the seed, so a good fight can be sent to someone. The whole field is always in shot, and
the fight doesn't stop for you: a shout is heard at the start of the next beat, about two seconds at most. Tap it
again to change your mind.

It borrows the stands, dust and confetti from the joust. Everyone wears their side's colours, and lying down uses
the joust's fall. A guard draws a bow only for an arrow in the recorded beat. Its shaft starts on
the same string as the [Popinjay](popinjay-screen.md), facing the mark, and has 380 ms to get there.

Each pair steps into reach for its blow while the rest of that line make room. The blade pauses
briefly when it connects. A miss or a late swing costs no wind and never triggers another fall.
The portrait strip and the bar above the fighter change on each hit or rise, even when a knight
goes down and gets a second wind in the same beat. Fallen figures are painted behind the standing
fighters, with the cream and red marks drawn last. Reduced motion keeps the same beat and shout
times, showing still poses, wind changes and the results of each exchange.

To check the screen at 844 × 390, sound the horn and let the fight run without shouting.

| Lab | What to watch |
| --- | --- |
| `#meleelab?place=ffsb&seed=12` | Osric misses, Pip takes two blows and gets back up next beat. In beat three Aldous swings after Pip has fallen. |
| `#meleelab?place=ffsb&seed=3` | Osric and Aldous shoot from opposite ends. |
| `#meleelab?place=fbsf&seed=12` | Cael’s arrow and Pip’s strike land together. |
| `#meleelab?place=ffsb&seed=1` | In beat three the banner moves and Cael catches a second wind. |

## Open, for Leon

- Is four shouts to choose from too many on a phone?
- Team Player and Lone Wolf both mention the melee. They do nothing here until traits work everywhere.
