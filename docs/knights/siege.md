# The Wooden Castle

Five knights storm a castle made of planks, once a season ([bible](bible.md), section 9). Everything here is a
**draft**: the names, numbers and jokes are first guesses, not Leon's decisions.
Play it at `#siegelab`, or in the [house game](house-game.md) when [The Wooden Castle](competitions.md) comes round.

- Rules: `src/knights/siege/`. Every number is in `tuning.ts` and every word in `words.ts`.
- Screen: `src/knights/siege/screen/`. The lab in `src/labs/knights/siege/` opens the same one.
- Tests: `siege.test.ts`, `siegeScreen.test.ts`, `siegeLab.test.ts` and `siegeCalendar.test.ts` in `tests/knights/`.
  The bots that check the balance are in `siegeBots.ts` beside them.

## How it goes

1. **See who is inside**, what sort of day your five are having, and one true thing overheard about where the others
   will be.
2. **Give all five a job.** Any split is allowed. Each card says how good that knight would be at each job.

   | Job | What they do | Wants |
   |---|---|---|
   | The ram | Knock the gate in. Two or three is right: one can't swing it, and more get in the way | Strength, some Defense |
   | The bow | Clear the wall. There is room for two | Archery |
   | The bucket | Sponge people down, and get them back up | Piety |
   | The ladder | Over the top for the flag. Better once the wall is thin | Speed |

3. **Watch, and shout twice.** The supper bell goes after 13 beats.

   | Shout | What it does | The catch |
   |---|---|---|
   | Heave! | The ram hits much harder for two beats | Nobody on it is ducking |
   | Shields up! | Everything hurts half as much for two beats | The work goes slower |
   | Look, a duck! | Nobody throws anything or watches the ladder for a beat | Works exactly once |

**You win by taking the flag**, which only comes down while one of yours is in the yard and nobody is minding them. Once
the gate is in, everyone walks through it. Whoever came for the flag is the last one the guards notice. **They win** if
the bell goes with the flag still up, or if all five of yours are out of it.

The five inside are on the wall (throwing whatever was in the kitchen), leaning on the gate, or sat by the flag. One of
them may change places each beat, when the flag or an empty wall needs them.

## Knights who bend the rules

- **Archers** have a second arrow ready three times in ten.
- **Berserkers** don't wait for the log, so they count nearly double at the ram. They hardly notice what is thrown at
  them, and hit harder in the yard.
- **Clerics** get people up far more often, and nobody likes to be seen hitting one.
- **Commanders** give you a third shout while they are on their feet.

## What the bots found

Each row is 400 to 1,000 sieges, five hired knights of different classes a side. Splits are ram, bow, bucket, ladder.

| Split | Wins | | Split | Wins |
|---|---|---|---|---|
| 2-0-1-2 | 60% | | 5-0-0-0 | 50% |
| 0-2-1-2 and 3-0-0-2 | 58% | | 2-2-0-1 | 40% |
| 0-1-1-3 and 3-1-1-0 | 58% | | 1-2-1-1 | 25% |
| 2-1-1-1 (what the screen suggests) | 56% | | 0-5-0-0 | 12% |
| 2-2-1-0 | 52% | | Four or five on the bucket | 0% |

- **There are several good plans:** knock hard, clear the wall and climb, or a bit of each.
- **The right knight in the right job matters most.** The same split with everyone in the wrong job wins 10%.
- **Shouts help a little.** Never shouting wins 46%, shouting at random 51%, and sensible shouts 54%.
- **Better knights win, steeply.** Against an average five, knights 10 worse in every stat win 4%, equal ones 28%, 5
  better 48%, 10 better 70% and 20 better 94%. Equal knights with no strong points win less than hired ones of the
  same quality, because jobs reward being very good at one thing.
- **Archery is the strongest stat.** Twenty more of it for everyone wins 72%. Any other stat wins 38% to 45%.
- **One swapped knight** moves a mixed five between 53% (Commander) and 63% (Cleric), with Berserkers at 59%.
- **Fives of one class**, left to sort themselves out: Berserker 57%, Archer 46%, the rest 28% to 36%.

Rerun it with `SIEGE_SURVEY=1000 npx vite-node tests/knights/siegeBots.ts`. `SIEGE_PART=splits`, `classes` or `rest` runs
one part.

## For the other pieces

- **A screen** calls `startSiege()` and then `stormBeat()` once a beat. Each `Beat` lists what happened in the order to
  show it. Pass `null` for no shout. Leave it out and they shout for themselves.
- **A save** needs only the calls. `storm.ts` turns a siege into a list of them: who does what, then a shout or `wait`
  for every beat. The same ones always give the same siege.
- **The calendar** plays it through `currentStorm()` and `playCall()` like any other sport. `against` is where the
  rivals really are, so show `rumourAt()` and keep `against` off the screen.
- **`openSiege()`** takes the siege, how to draw everybody, and `onCall`. It asks `onCall` to make and save each call
  before showing it, and asks again if it gets null back. Opened part way, it waits for Play.

In the lab, five of the eight named knights are yours. The other three are inside with two hired hands. The address
holds the five, their jobs and the seed, so a good siege can be sent to someone.

## Watching a beat

The screen plays the saved beat. Each rise in gate damage supplies a knock, or two while the crew heeds Heave.
The crew pull the log back together and brace on contact. The boards buckle on each knock and fall on the last
one that breaks the gate. Anyone still waiting at the ladder walks through the open gate next beat.

On the ladder, the opposite hand and boot stay planted while the other pair move up a rung. A slip costs no wind.
A shove costs the recorded hit and can tip the ladder when nobody makes it over. A successful climber crosses
the deck and drops into the yard. With reduced motion the poses still show who climbed, fell and struck the
gate, without the swinging ladder, gate recoil or flying splinters.

Arrows and kitchen scraps leave the drawn bow or throwing hand. The volley is simultaneous in the rules, so a
guard about to be knocked out can start winding up sooner. Once loose the missile follows its own arc. A late
shot passes without another hit, and the duck leaves the wall looking the wrong way for that beat.

Try `#siegelab?jobs=rrbaf&seed=12` for a slip, a crest and a breach, `bbfff` for a contested ladder, or
`rrrrr` with Heave queued during the first beat for the log at full strength.

## Not here yet

- Sound of its own.
- Holding the castle while rivals storm it.
- Traits. None of them mention a siege.

## Open, for Leon

- Is once a season right, and is five knights too many to ask of a young house?
- Archery is worth more here than any other stat. That was on purpose, to give Archers a day out. Is it too much?
- Should you ever get to defend it?
