# Balance over ten seasons

Bots play the whole house game, everything joined up: hiring, wages, the village, rooms, lodgers, quests, the liege, a
feast and a tourney of their own each season, and real jousts with a call each pass. Ten kinds of player, 32 houses each, ten seasons.
The bots are in `tests/knights/gameBots.ts`, and `gameBots.test.ts` checks a few houses on every pull request. Rerun the tables with
`GAME_SURVEY=32 GAME_SEASONS=10 npx vite-node tests/knights/gameBots.ts`, adding `GAME_PLANS=family,plain` to pick some.

## Before Release 1

The figures [Release 1](release-1/README.md) is judged on, measured on `ad234b10`, before any of it was built: 128 houses of
each kind, ten seasons. One command prints both tables, and always gives the same ones for the same code:

- `npx vite-node tests/knights/releaseBots.ts` plays 16 houses of each kind, in about a minute.
- `RELEASE_HOUSES=128 npx vite-node tests/knights/releaseBots.ts` plays the ones to write down, in about five.

| Figure | Before | Target |
|---|---|---|
| First places in season ten, playing sensibly | 58% | 35% to 45% |
| Grand Tourneys won in a career, ignoring everything / sensibly | 3.1 / 2.5 | At most half as many |
| Weeks of wages saved, never hiring / sensibly | 14 / 5 | No more than a sensible house |
| Knights a sensible house loses against its will | 0 | 2 to 5 |
| Houses that met a former knight in the saddle by the end of season three | 0% | At least 60% |
| Three ways to run a house: first places, whole career | Raise 52%, stars 52%, veterans 46%: 12% apart | Within 20% of each other |
| The same three: Grand Tourneys won in a career | Raise 3.0, stars 2.6, veterans 2.1: 30% apart | Within 20% of each other |
| Competitions a season, busiest knight / average knight, sensibly | 11.3 / 3.7 | Busiest 8 or fewer |

| A house that | Knights, season 10 | Overall, season 10 | First places, season 10 / career | Won the Grand, season 10 / times in a career | Weeks saved | Sent away | Rides, busiest / average |
|---|---|---|---|---|---|---|---|
| plays sensibly | 12.0 | 72 | 58% / 53% | 37% / 2.5 | 5 | 4.7 | 11.3 / 3.7 |
| ignores everything it can (`plain`) | 12.0 | 67 | 57% / 53% | 34% / 3.1 | 5 | 2.7 | 10.4 / 3.6 |
| never hires (`family`) | 8.6 | 71 | 55% / 46% | 30% / 1.9 | 14 | 0 | 10.7 / 5.7 |
| raises its own (`raise`): beginners, kept for good | 12.0 | 77 | 65% / 52% | 58% / 3.0 | 3 | 0 | 10.9 / 3.4 |
| buys stars (`stars`): eight at most, the weakest makes room | 8.1 | 77 | 59% / 52% | 40% / 2.6 | 7 | 4.8 | 10.8 / 5.5 |
| keeps six veterans (`veterans`): 28 or older when hired | 6.1 | 75 | 54% / 46% | 38% / 2.1 | 20 | 4.4 | 10.7 / 5.7 |

- **The three ways are nearly level on first places, but not on the Grand Tourney.** Six veterans win it least and end up the richest.
- **Raising beginners is the strongest by season ten,** because everybody learns and nobody fades. Ageing should cut into that.
- **"Never hires" doesn't mean four knights.** Quests bring some home, so that house has eight or nine by season ten.

How they are counted:

- **Lost against its will** is anybody who goes except when the bot sends them away. A system where the bot agrees to a knight
  leaving, such as selling, must say so in `play()`.
- **Met a former knight** is a joust between one of yours and somebody with the id of a knight who left.
- **Rides** are competitions entered, contests included. The average counts everybody in the house, even those who never rode.
- **Ignoring everything** is `plain`, which skips quests, rooms, lodgers, the liege, feasts and hosting. Leave each Release 1 system out of it too.

## After tired legs

The same 128 houses of each kind, with [tired legs](competitions.md#tired-legs) (piece 4) and the rivals in the save (piece 3). Only the lines that moved:

| Figure | Before | After | Target |
|---|---|---|---|
| Competitions a season, busiest knight / average knight, sensibly | 11.3 / 3.7 | 7.2 / 3.5 | Busiest 8 or fewer |
| First places in season ten, playing sensibly | 58% | 51% | 35% to 45% |
| Grand Tourneys won in a career, ignoring everything / sensibly | 3.1 / 2.5 | 3.5 / 2.2 | At most half as many |
| Weeks of wages saved, never hiring / sensibly | 14 / 5 | 11 / 6 | No more than a sensible house |
| Three ways to run a house: first places, whole career | 12% apart | Raise 45%, stars 41%, veterans 36%: 21% apart | Within 20% of each other |
| The same three: Grand Tourneys won in a career | 30% apart | Raise 2.1, stars 1.9, veterans 1.1: 50% apart | Within 20% of each other |

| A house that | First places, season 10 / career | Won the Grand, times in a career | Weeks saved | Rides, busiest / average | Rides on Tired or Spent legs |
|---|---|---|---|---|---|
| plays sensibly | 51% / 46% | 2.2 | 6 | 7.2 / 3.5 | 46% |
| ignores everything it can | 53% / 50% | 3.5 | 7 | 7.3 / 3.5 | 37% |
| never hires | 40% / 36% | 1.2 | 11 | 8.0 / 5.0 | 70% |
| raises its own | 58% / 45% | 2.1 | 2 | 7.9 / 3.2 | 47% |
| buys stars | 47% / 41% | 1.9 | 8 | 8.2 / 5.0 | 69% |
| keeps six veterans | 37% / 36% | 1.1 | 13 | 7.8 / 4.7 | 68% |

- **A small house now pays for being small.** One that never hires came first in 55% of what it entered in season ten, and now 40%.
- **Two things moved the wrong way.** Six veterans fell further behind, and the house that ignores everything wins the Grand more often than
  the sensible one, by more than before. The bots don't rest anybody for the Grand, and quests tire knights too, which may be why.
- **The bots only look at today.** They send whoever is best on the legs they have, and never save anybody for next week. A player who does should do better.

## After ageing

The same 128 houses of each kind, with [birthdays](house.md#getting-older) (piece 7): nobody learns from 28, stats fade from 35, and
people retire. "Before" is the table above.

| Figure | Before | After | Target |
|---|---|---|---|
| First places in season ten, playing sensibly | 51% | 50% | 35% to 45% |
| Grand Tourneys won in a career, ignoring everything / sensibly | 3.5 / 2.2 | 3.0 / 2.0 | At most half as many |
| Weeks of wages saved, never hiring / sensibly | 11 / 6 | 12 / 6 | No more than a sensible house |
| Three ways to run a house: first places, whole career | 21% apart | Raise 41%, stars 36%, veterans 31%: 24% apart | Within 20% of each other |
| The same three: Grand Tourneys won in a career | 50% apart | Raise 1.3, stars 0.9, veterans 0.4: 66% apart | Within 20% of each other |

| A house that | Overall, season 10 | First places, season 10 / career | Won the Grand, times in a career | Weeks saved | Sent away / retired | Rides, busiest / average |
|---|---|---|---|---|---|---|
| plays sensibly | 69 | 50% / 44% | 2.0 | 6 | 6.4 / 0.4 | 6.9 / 3.3 |
| ignores everything it can | 64 | 51% / 47% | 3.0 | 7 | 3.9 / 3.0 | 7.2 / 3.5 |
| never hires | 60 | 32% / 31% | 0.4 | 12 | 0 / 1.1 | 6.7 / 4.5 |
| raises its own | 68 | 50% / 41% | 1.3 | 5 | 0 / 1.0 | 6.5 / 3.0 |
| buys stars | 66 | 41% / 36% | 0.9 | 7 | 1.5 / 1.0 | 7.2 / 4.7 |
| keeps six veterans | 59 | 31% / 31% | 0.4 | 13 | 2.6 / 1.0 | 6.5 / 4.2 |

- **A house that never hires now stands still.** In season six, over 100 houses, it came first in 31% of what it entered against 44% for a
  sensible one, and won 1 Grand Tourney between them against 28. It never gets better after that. Only new people can change that, and for a
  house that won't hire those are pages ([#148](https://github.com/ch-leon/knights-of-brackenford/issues/148)).
- **Six veterans fell further behind.** They learn nothing after they are hired, and then fade. Letting everybody from 28 to 34 learn at half
  speed (32 houses) lifted all three ways and left veterans 23% behind, so the ages stay as the spec has them. Something only veterans have would help, such as the coach.
- **Winning still gets easier over a career.** The best six rivals now stay at about 70 overall, where they used to climb to 75, because the old ones go.
  The seven houses' own week ([#145](https://github.com/ch-leon/knights-of-brackenford/issues/145)) is where they start to keep up.
- **The sensible bot looks at age when it hires** and `plain` doesn't. A knight who retires counts as neither lost nor sent away.

## After loyalty

The same again, with [loyalty and ambition](loyalty.md) (piece 6). All the bots but `plain` now rest anybody Spent, from quests as well as
competitions, and let a name stick when it is what a knight wants most.

| A house that | Loyalty, average | Restless or worse | Wishes granted in a career | Won the Grand, times in a career | Rides, busiest / average |
|---|---|---|---|---|---|
| plays sensibly | 74 | 2% | 7.4 | 2.7 | 6.6 / 3.4 |
| ignores everything it can | 70 | 5% | 1.7 | 3.4 | 7.4 / 3.5 |
| never hires | 85 | 0% | 3.4 | 2.2 | 6.7 / 5.0 |
| raises its own | 71 | 5% | 7.2 | 2.8 | 6.3 / 3.1 |
| buys stars | 81 | 0% | 5.1 | 2.8 | 6.6 / 4.7 |
| keeps six veterans | 81 | 1% | 3.6 | 2.0 | 6.4 / 4.4 |

- **Resting Spent knights before the Grand helps win it:** the sensible house went from 2.2 in a career to 2.7, and six veterans from 1.1 to 2.0.
- **At first the house that ignores everything had the most loyal knights,** 70 against 62 for the sensible one. Nearly all of it was quests. The
  bots sent Spent knights on them, which cost about 3 points a knight each season, and a house that never quests never pays that. The
  quest board didn't warn a player about it either. It does now, and the bots heed it.
- **What is left is that loyalty is too easy.** Four points for every season served is most of what moves anybody, and it comes to those who wait. A
  house that only rests its tired knights has almost nobody Restless. Asking for wages, broken promises and bids turned down are meant to
  push the other way. If contracts (#44) and promises (#144) don't bring some Restless knights back, look at `served` first.

## After the morning court

The same 128 houses of each kind, with the [morning court](court.md) (piece 5), ageing and loyalty all joined, and the keep's rooms moved from
week 8 to week 15. The bots give whichever answer is worth most to them, and `plain` never answers anybody.

| A house that | First places, season 10 / career | Won the Grand, times in a career | Weeks saved | Loyalty, average | Restless or worse |
|---|---|---|---|---|---|
| plays sensibly | 49% / 45% | 2.3 | 5 | 77 | 1% |
| ignores everything it can | 50% / 47% | 2.9 | 6 | 59 | 11% |
| never hires | 31% / 32% | 0.9 | 14 | 85 | 1% |
| raises its own | 51% / 42% | 1.8 | 5 | 79 | 2% |
| buys stars | 40% / 37% | 1.8 | 7 | 84 | 0% |
| keeps six veterans | 31% / 32% | 0.8 | 15 | 81 | 1% |

- **Never answering anybody now shows.** That house's knights went from 70 to 59 on average, and one in nine is Restless or worse.
- **It doesn't cost that house any wins yet.** It still wins as much as the sensible one, because Restless knights only train slower. Until one can
  be bid for or leave ([#44](https://github.com/ch-leon/knights-of-brackenford/issues/44), [#144](https://github.com/ch-leon/knights-of-brackenford/issues/144)), the price is mostly in how they talk to you.
- **On its own the court moved nothing by more than two points,** or by more than 0.2 of a Grand Tourney in a career. That was measured before ageing and loyalty were joined to it.

## After promises

128 houses of each kind again, with [promises](promises.md) (piece 8). `sensible` promises what it means to keep, `silent` is the same house but never
promises anything, and `liar` is the same house but promises whatever it is asked for and forgets.

| A house that | First places, season 10 / career | Won the Grand, times in a career | Loyalty, average | Restless or worse | Promises kept / broken in a career |
|---|---|---|---|---|---|
| never promises (`silent`) | 48% / 44% | 2.3 | 76 | 1% | 0 / 0 |
| keeps its word (`sensible`) | 48% / 44% | 2.4 | 79 | 1% | 11.0 / 1.0 |
| promises anything (`liar`) | 49% / 44% | 2.4 | 59 | 19% | 3.6 / 15.4 |
| ignores everything it can (`plain`) | 51% / 47% | 3.1 | 56 | 16% | 0 / 0 |

- **Breaking your word now hurts.** The liar's knights are 20 points less loyal, and one in five is Restless or worse.
- **Loyalty is still too easy for a careful house.** Keeping promises makes it 3 points more loyal, not less, and 1% of it is Restless.
- **None of it costs a win yet.** The liar wins as often as anybody, because a Restless knight only trains slower. That has to come from contracts (#44).
- **A season served, at +2 instead of +4,** was tried on 16 houses of each kind: the sensible house came to 73 with 4% Restless, the liar to 50 with 26%, and
  `plain` to 49 with 22%. It became +2 [with contracts](#after-contracts).
- **No promise broke without a warning** in any of the 512 careers.

## After the captain

48 houses of each kind, with the [captain and who looks up to whom](captain.md) (piece 11). All the bots but `plain` choose a captain in week 3 and never change them.

| A house that | First places, season 10 / career | Won the Grand, times in a career | Loyalty, average | Restless or worse |
|---|---|---|---|---|
| plays sensibly | 49% / 44% | 2.0 | 80 | 1% |
| ignores everything it can | 51% / 47% | 2.9 | 60 | 10% |
| never hires | 32% / 32% | 1.0 | 88 | 0% |
| raises its own | 53% / 43% | 1.9 | 82 | 1% |
| buys stars | 42% / 37% | 1.7 | 86 | 0% |
| keeps six veterans | 29% / 32% | 1.0 | 84 | 0% |

- **Loyalty went up by 1 to 3 points, not down.** Good news travels too, and most of what happens to a knight in a well run house is good. The
  captain and heroes make whatever a house already is stronger, so they will cost more once contracts and promises give knights more to be unhappy about.
- **Winning hardly moved.** This was measured on fewer houses than the tables above, so read a point or two as nothing.

**With promises as well,** 48 houses of each kind:

| A house that | First places, season 10 / career | Loyalty, average | Restless or worse | Promises kept / broken in a career |
|---|---|---|---|---|
| never promises (`silent`) | 52% / 45% | 79 | 1% | 0 / 0 |
| keeps its word (`sensible`) | 50% / 44% | 81 | 1% | 9.4 / 0.7 |
| promises anything (`liar`) | 50% / 44% | 60 | 18% | 3.5 / 14.9 |
| ignores everything it can (`plain`) | 53% / 47% | 58 | 14% | 0 / 0 |

- **The two together change neither finding.** Breaking your word costs about 20 points of loyalty, and still costs no wins.

## After the seven houses

48 houses of each kind, before and after [the rival houses began to live their own week](houses.md) (piece 10). For your house, nothing
that matters moved by more than luck does: 48 houses are too few to tell 2.3 Grand Tourneys from 2.4.

| Figure | Before | After | Target |
|---|---|---|---|
| First places in season ten, playing sensibly | 50% | 52% | 35% to 45% |
| Grand Tourneys won in a career, ignoring everything / sensibly | 2.8 / 2.3 | 3.3 / 2.4 | At most half as many |
| Weeks of wages saved, never hiring / sensibly | 14 / 5 | 15 / 5 | No more than a sensible house |
| Three ways to run a house: first places, whole career | Raise 43%, stars 37%, veterans 33% | Raise 43%, stars 37%, veterans 31% | Within 20% of each other |

- **Winning is no harder.** The rivals are about as good as they were (57 on average in season ten, and it was 59), and the best squad is
  a little weaker (65, and it was 68), because it no longer belongs to one house for ever.
- **What changed is who they are.** Before, 1.8 of the seven houses had the best squad at some point in ten seasons. Now 6.1 do.

## After contracts

48 houses of each kind, with [contracts](contracts.md) (piece 9), the seven houses, promises and the captain all joined. `plain` never signs
anybody again. The rest sign whoever is worth it, and keep three weeks of wages back before they do.

| A house that | First places, season 10 / career | Won the Grand, times in a career | Weeks saved | Lost against its will | Loyalty, average | Restless or worse |
|---|---|---|---|---|---|---|
| plays sensibly | 49% / 44% | 2.0 | 5 | 2.5 | 76 | 3% |
| ignores everything it can | 39% / 40% | 1.6 | 7 | 18.5 | 37 | 46% |
| never hires | 32% / 32% | 1.1 | 14 | 0.2 | 85 | 3% |
| raises its own | 51% / 41% | 1.8 | 5 | 2.9 | 77 | 3% |
| buys stars | 39% / 36% | 1.7 | 7 | 0.8 | 82 | 4% |
| keeps six veterans | 31% / 31% | 1.2 | 17 | 0.3 | 85 | 3% |

- **Ignoring everything costs wins at last.** That house won more Grand Tourneys than the sensible one (2.9 against 2.0 after the captain). Now it wins
  fewer, 1.6 against 2.0. The target is at most half as many, so it is still too good.
- **A sensible house loses 2.5 knights against its will,** inside the target of 2 to 5, but only just. It depends on how much money the bot keeps back: with two
  weeks of wages, not three, it lost 1.9.
- **Never hiring still saves the most:** 14 weeks of wages against 5. A small house has few contracts to sign, and its knights are Loyal, so they ask a fair wage. Contracts don't fix this.
- **A season served is now worth 2 loyalty, not 4,** because once promises were in, a sensible house lost only 1.8. Being wanted by the other houses adds up to 30% to a wage, not 15%, for the same reason.
- **Loyalty is still high** in every house that tries.
- **Dearer signing fees** (1.5, 3.5 and 5 weeks) were tried and not kept. They lost a sensible house 3.0 knights, but left too little for the keep's rooms.
- **Nobody left without at least five weeks of warning,** in 100 houses over eight seasons.
- **Few houses meet a former knight by the end of season three:** 2% of the sensible ones, where the target is 60%. That is for piece 15 (#150).

## After the armoury

48 houses of each kind, with [all of the armoury](armoury.md) but weapons and carts, which no event uses yet. All the bots but `plain` now see to theirs
through the same calls the page makes (`tests/knights/armouryBots.ts`): each week they mend, buy one thing, set each workshop going, and dress riders for
whoever is coming. They keep four weeks of wages back, never give anybody a horse somebody else would mind losing, and rest Tired ones. "Before" is the same
week's game with bots who never opened the Armoury, against rivals who already had gear, and with rooms at the old prices.

| Figure | Before | After | Target |
|---|---|---|---|
| Rooms a sensible house builds in ten seasons | 0.6, once it bought gear | 1.8 | At least 1 |
| First places in season ten, playing sensibly | 44% | 47% | 35% to 45%, and no more than the 49% before there was an armoury |
| Weeks of wages saved, never hiring / sensibly | 13 / 5 | 8 / 4 | Never hiring: 9 or fewer |
| Weeks a sensible house owes wages | 0.8% | 1.0% | Under 2% |
| Jousting events a rider goes to in something new | 2% | 90% | At least half |
| Knights a sensible house loses against its will | 4.5 | 2.9 | 2 to 5 |
| Three ways to run a house: first places, whole career | 21% apart | Raise 41%, stars 37%, veterans 34%: 17% apart | Within 20% of each other |
| The same three: Grand Tourneys won in a career | 46% apart | 34% apart | Within 20% of each other |
| Grand Tourneys won in a career, ignoring everything / sensibly | 0.8 / 1.2 | 0.8 / 1.8 | At most half as many |

| A house that | First places, season 10 / career | Won the Grand, times in a career | Weeks saved | Owing | Rooms | Loyalty, average | Horses died / retired |
|---|---|---|---|---|---|---|---|
| plays sensibly | 47% / 42% | 1.8 | 4 | 1.0% | 1.8 | 74 | 0.5 / 4.0 |
| ignores everything it can | 35% / 37% | 0.8 | 7 | 3.8% | 0 | 37 | 0.2 / 1.8 |
| never hires | 35% / 35% | 1.6 | 8 | 0.3% | 3.0 | 82 | 0.9 / 6.0 |
| raises its own | 52% / 41% | 1.9 | 4 | 1.1% | 2.2 | 75 | 0.8 / 5.3 |
| buys stars | 39% / 37% | 1.7 | 6 | 0.3% | 2.7 | 85 | 0.7 / 5.9 |
| keeps six veterans | 35% / 34% | 1.3 | 12 | 0.1% | 3.4 | 83 | 0.9 / 5.7 |
| plays sensibly, but sends horses out Tired (`bold`) | 48% / 42% | 1.7 | 4 | 0.6% | 1.7 | 74 | 1.1 / 3.2 |
| plays sensibly, but never opens the Armoury (`unarmed`) | 43% / 40% | 1.3 | 5 | 0.6% | 2.9 | 75 | 0 / 1.0 |

**On the bigger village map,** which landed just after, the same 48 houses gave: sensibly, 49% first places in season ten, 2.1 rooms and 0.3% of weeks owing; never hiring, 9 weeks of
wages saved. All of that is within the noise, but the first and the last now sit right on their targets, so look at them first when anything new brings in crowns.

**What changed:**

- **Every room in the keep costs half what it did** (`ROOM_COSTS`). At the old prices a house that bought gear built 0.6 of a room in ten seasons.
  Taking 30% off gave 1.2, and left four houses in ten with none.
- **Rivals spend more readily on gear** (`HOUSES_TUNING.gear`): they keep half a week less of their wages back, and go shopping and to the smith more often. Once the bots
  dressed properly, rivals had slipped to about two thirds of keeping up.
- **Nothing in the shop changed price,** finds included. A Plain set is within reach in the first season, and a sensible house's things end up a little short of Fine on average.

**Tried and not kept,** 24 to 96 houses each:

- **The smithy losing 5 crowns a job, not 10.** It costs a sensible house about 1,900 crowns in ten seasons, more than all the gear it buys. Halving it built no more rooms:
  the crowns went on other things.
- **Rivals who learn your habits after one look, not two.** It changed nothing you could measure, because a house that dresses for its rivals rarely looks the same twice.
- **A bigger weekly income for rivals,** 125 crowns and not 112. No harder to beat.

**Still not right:**

- **Six veterans still get rich,** with 12 weeks of wages. The house that never hires no longer does.
- **Season ten is still a little too easy,** at 47% to 49%. That is knights growing while the competitions don't, and not the gear: against rivals with none, in the same jousts, the old set wins about as many
  first places as a full armoury does against these rivals ([the table](armoury.md#the-rivals-things)).
- **Fewer horses die than the plan says:** 0.5 in ten seasons for a sensible house, where it says one to three. It only has three or four to lose, and rests them. Riding them Tired brings it to 1.1.

## Where it stands

The middle house of each 32, with tired legs but before ageing. "Weeks" is weeks of wages put by.

| A house that | Weeks, after 1 / 3 / 5 / 10 seasons | Weeks in debt | First places, season 1 / 10 | Won the Grand in season 10 |
|---|---|---|---|---|
| plays sensibly, and reads the rival | 4 / 4 / 5 / 6 | 0% | 34% / 52% | 47% |
| the same, but leaves the calls to the knights | 4 / 4 / 5 / 6 | 0.2% | 31% / 49% | 53% |
| never hires | 5 / 7 / 8 / 11 | 0.2% | 33% / 39% | 31% |
| wants only six knights | 4 / 5 / 6 / 6 | 0% | 33% / 50% | 38% |
| skips quests | 4 / 4 / 5 / 4 | 0% | 38% / 54% | 50% |
| hardly rides | 4 / 4 / 5 / 6 | 0.1% | 46% / 52% | 9% |
| spends everything at once | 1 / 2 / 2 / 3 | 23.2% | 31% / 53% | 56% |
| holds only cheap tourneys | 4 / 4 / 6 / 6 | 0% | 34% / 53% | 38% |
| never holds a feast or a tourney | 4 / 4 / 5 / 6 | 0% | 34% / 52% | 56% |
| ignores quests, rooms, lodgers, the liege and both of those | 3 / 7 / 7 / 7 | 1.4% | 38% / 53% | 34% |

- **Feasts and tourneys of your own use up a small rich house's money.** Without them, a house that never hires had 27 weeks of
  wages put by after ten seasons, not 16. They cost a sensible house about one week, and bring it 300 renown. (Measured before tired legs.)
- **Nobody gets rich from holding cheap tourneys.** That house ends no better off than the one holding the best it can afford.

- **A poor start recovers.** Houses that began broke and in debt, with weak knights, or with three of four hurt, owed wages for
  four weeks on average at worst, and were still building ten knights or more by season three.
- **Reading the rival is worth it:** 65% of jousts won, against 61% for knights left to themselves.
- **No class is always or never worth hiring.** Archers joust worst for the same wage, since no jousting number reads their archery.

## What each room is worth

Given free from the first week, then compared with the same 32 houses without it, after eight seasons. Measured before feasts and tourneys of your own.

| Room | Crowns earned | Anything else |
|---|---|---|
| Map room | +9,200 | +220 renown |
| Guest wing | +5,200 | +240 renown |
| Cheese dungeon | +5,000 | Nothing at all before it also paid the last week |
| Dressing-up room | +2,600 | +170 renown |
| Great hall | +2,600 | |
| Library | +1,800 | Knights nearly 10 better overall, and dearer to pay |
| Bath house | +1,500 | |
| Printing room | +800, within the noise | +1,140 renown |
| Pages' loft | +400, within the noise | |
| Trophy room | +300, within the noise | +640 renown |

The noise is about 1,200 either way.

## After dues, harvests and moods

48 houses of each kind, ten seasons, both with families' quarrels at court.

| | Before | Now |
|---|---|---|
| First places in season ten, sensible house | 48% | 48% |
| Weeks of wages saved, sensible house | 5 | 5 |
| Weeks of wages saved, never hiring (limit 9) | 8 | **12** |
| First places in season ten, light / heavy dues all along | | 49% / 48% |

- **A house that never hires is over its limit again.** Neither lever tried fixed it: grain a crown dearer left it at 12, and
  a visit less from every family at work in town left it at 11. The second also made light dues worth less, so both were put back.
- One set of 48 houses can differ from another by a few weeks here: the same numbers gave 9 before the quarrels were merged in.
- **Heavy dues lost about one family a house by season three,** in 20 houses that never softened them.

## After what families bring

48 houses of each kind, ten seasons, before and after #187. Nothing was tuned to fit: this is what #188 starts from.

| | Before | Now |
|---|---|---|
| First places in season ten, sensible house (target 35% to 45%) | 48% | **51%** |
| First places over a career, sensible house | 42% | 44% |
| Grand Tourneys won in a career, sensible house | 1.8 | 2.5 |
| Weeks of wages saved, sensible house | 5 | 5 |
| Weeks of wages saved, never hiring (limit 9) | 12 | **13** |
| Rooms built, sensible house | 2.1 | 2.5 |
| Weeks wages were owed, sensible house | 0.1% | 0.0% |
| First places over a career: raise / stars / veterans | 42 / 39 / 33% | 45 / 39 / 36% |

- **Armoury prices still hold.** Riders change what they wear as often as before (90% of jousts), nobody owes wages more, and a sensible
  house builds slightly more rooms.
- **The house that never hires gains one week,** which is less than one set of 48 houses can differ from another. It was over its limit already.
- **Winning gets easier by about 3 in 100,** and the house that raises its own knights gains most: 49% to 56% in season ten. That fits the
  Vanes, old knights and Orla Quince all helping whoever is young or hurt, but no family has been tried alone. #188 should start there.
- These bots always say yes to a family with room for it, and rarely upset one, so this is close to a full, happy village. No bot fills the
  village and ignores it yet.

**What each family did,** in 12 sensible houses over ten seasons (`npx vite-node tests/knights/bringsBots.ts`). The last column is reasoning
from the rules, not a measurement.

| Family | Lives in, of 12 houses | Seen to help, times a season | Worth little when |
|---|---|---|---|
| Tulls | 6 | 1.1 | The barn is already full |
| Bess Harrow | 8 | 1.9 | There is no stall free |
| Vanes | 9 | 11.7 | Everybody is 28 or over |
| Reeds | 3 | 0.8 | Cael has gone |
| Marta Pike | 11 | 8.7 | Nothing is broken |
| Sallows | 1 | 0.9 | The barn is full and there is no supper |
| Jory Finch | 8 | Not counted | You enter few jousts |
| Coles | 11 | Not counted | Few families, or heavy dues |
| Larches | 7 | Not counted | The town is built |
| Widow Crabb | 7 | 1.2, bees included | Nobody lives beside her |
| Brandts | 6 | Not counted | There is no smithy, or everything is Master |
| Wat Dunnock | 3 | Not counted | You enter neither archery event |
| Mossops | 7 | 1.0, slow mornings only | You hold no feasts |
| Orla Quince | 9 | 3.1 | Nobody is hurt for more than a week |
| Fennimores | 7 | 0.5 | You hold no tourneys |
| Rook twins | 4 | 1.7, deer included | The barn is full |

- So every family is worth something in some house, and nothing in another. Marta Pike and the Vanes come nearest to always, because something is
  broken and somebody is young nearly every week.
- Who lives where is mostly who asked and which ground was free. The bots don't choose by what a family brings.
- An old knight had a cottage in 0.4 sensible houses in an average week, and 4.7 families were Settled enough to stand in the crowd.

## After balancing the land

The last piece of the land's first version (#188). 96 houses of each kind, ten seasons. "No families" is the game just before the first family
arrived (`53937303`). The command counts whole events now, as well as riders: two of yours at one tourney can't both come first.

| | No families | Now | Target |
|---|---|---|---|
| Crowns that came in over ten seasons, sensible house | 60,600 | 62,800, 4% more | Within 10% |
| First places in season ten, sensible house | 46% | **49%** | 35% to 45% |
| Events won in season ten, a full village / an ignored one | | **58% / 55%** | 5 to 10 apart |
| The same over a career | | 51% / 49% | |
| Weeks of wages saved, never hiring | 8 | **12** | 9 or fewer |
| Weeks of wages saved, sensible house | 5 | 5 | |

**What changed:** fair dues are 5 crowns, not 6, and heavy ones 8, not 9. Two thirds of what a family makes in town reaches you, not all of it. Before that, income
was 10% up. Light, fair and heavy are still each the best for somebody ([the table](land.md#dues-food-and-moods)).

| A house that | First places, season 10 / career | Won the Grand in season 10 | Weeks saved | Owing | Rooms | Homes / Settled or better |
|---|---|---|---|---|---|---|
| plays sensibly, with a full village | 49% / 43% | 46% | 5 | 0.7% | 1.9 | 9.0 / 8.7 |
| takes families in, then never answers them (`neglects`) | 48% / 43% | 40% | 5 | 0.6% | 1.9 | 8.8 / 0.2 |
| never answers a family at all (`ignores`) | 47% / 42% | 27% | 4 | 2.1% | 1.4 | 1.0 / 0 |
| never hires (`family`) | 39% / 37% | 27% | 12 | 0.2% | 3.7 | 4.2 / 4.1 |
| ignores everything it can (`plain`) | 35% / 38% | 8% | 6 | 4.5% | 0 | 1.0 / 0 |
| takes light dues (48 houses) | 48% / 42% | 38% | 4 | 0.6% | 1.7 | 9.0 / 9.0 |
| takes heavy dues (48 houses) | 50% / 43% | 42% | 4 | 0.1% | 2.1 | 3.4 / 1.0 |

**Three targets were missed, and no number in the land fixes them.** Harder seasons, below, fixed the first and the last:

- **Season ten is too easy whatever you do with your land.** A house that ignores it still takes 47%.
- **A full village wins about 4 more events in a hundred in season ten,** give or take 2, and 2 over a career. It shows most in the Grand Tourney, 46% against
  27%. It helps with money and lessons, and knights reach the best they can be without it: with the Vanes and old knights teaching three times as
  much, nothing moved. More would have to come from something families do on the day.
- **A house that never hires** is still over its limit. With families paid nothing for work in town it saved 11 weeks, without Hobb's pies 11, and without lessons from
  families 12. It has bought nearly every room it can have, so whatever it wins piles up.

**Also tried and not kept:** knights who don't rest in a week the grain runs out. The gap between a full village and an ignored one stayed the same (48 houses).

**Harder seasons** came next, on their own: see below.

## Half a point harder each season

Leon's call, 26 December 2026 ([the rule](competitions.md#harder-each-season)). Every level but the Novices' goes up half a point a season.
96 houses of each kind, ten seasons. "Before" is the table above, and "One point" was only a trial:

| | Before | Now | One point | Target |
|---|---|---|---|---|
| First places in season ten, sensible house | 49% | **43%** | 36% | 35% to 45% |
| Weeks of wages saved, never hiring | 12 | **9** | 6 | 9 or fewer |
| Rooms a sensible house builds | 1.9 | **1.2** | 0.6 | At least 1 |
| Knights it loses against its will | 2.7 | **4.2** | 5.8 | 2 to 5 |
| Weeks it owes wages | 0.7% | **1.4%** | 2.3% | Under 2% |
| Crowns that came in, sensible house | 62,800 | 56,400 | 50,200 | 54,500 to 66,600 |
| Events won in season ten, a full village / an ignored one | 58% / 55% | 50% / 46% | | 5 to 10 apart |

| A house that | First places, season 10 / career | Won the Grand in season 10 | Weeks saved | Owing | Rooms |
|---|---|---|---|---|---|
| plays sensibly, with a full village | 43% / 41% | 30% | 4 | 1.4% | 1.2 |
| never answers a family at all (`ignores`) | 39% / 39% | 22% | 3 | 3.5% | 0.8 |
| never hires (`family`) | 35% / 35% | 22% | 9 | 0.2% | 3.4 |
| ignores everything it can (`plain`) | 30% / 35% | 5% | 5 | 5.5% | 0 |

- **It meets every target but the last,** and the careless house doesn't go broke, as it did when levels rose by 2.
- **It costs weak houses most.** One that ignores its village owes wages in 3.5% of weeks, and the careless one in 5.5%, up from 2.1% and 4.5%.
- **48 houses are too few for this.** One point a season gave 41% in the first 48, just before the dues came down, and 36% in 96 after.

## Still out of line

Each of these needs a choice, not a correction.

- **A house that never hires is still the richest,** though it now saves 9 weeks of wages, the limit. It enters 26 competitions a season, against 39 for up to twelve knights, and costs half as much. Tired legs have narrowed it.
- **Weak houses pay for the harder seasons.** They owe wages a little more often ([the table](#half-a-point-harder-each-season)). Nothing past
  season ten has been measured with the live rule.
- **Renown stops mattering.** Nothing asks for more than 40, and a house has about 130 after one season.
- **Lodgers hardly change the money.** All of them were within the noise except the dragon, and it only just.
- **Traits are gentle.** Given to all four starters, the strongest moved jousts won by about 4 in 100.
