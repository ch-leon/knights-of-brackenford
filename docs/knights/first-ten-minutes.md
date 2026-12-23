# The first ten minutes

**Draft, for Leon to change.** What a new player sees and does, minute by minute. It is written for
whoever builds the game screens (step A6 of the [cut-over plan](cutover-plan.md)). Most of it is now built, and [the house game](house-game.md#one-new-thing-a-week) has the weeks as they are.
The steward, every line of text and the choice of opening competitions are proposals.

## The idea

You are choosing a rider by minute two and watching lances meet before minute three. Nothing is
explained first. Your steward, who is grumpy, says one line when something new turns up, and that is
the whole tutorial.

1. **Do it, then name it.** The line comes with the thing, never before it.
2. **One new thing at a time.** A button first appears in the beat that needs it, then stays for good.
3. **Nothing blocks.** No pop-ups, arrows, dimmed screens or "Got it" buttons. A line goes at your next tap.
4. **Losing is fine.** The first loss still pays, it is funny, and the week goes on the same way.
5. **No rigged dice.** We choose the easy competition. We never fix the result.

## The storyboard

Times are targets for someone who reads everything. Steward's lines are in quotes.

| Time | You see | You do | New thing, and the steward's line |
|---|---|---|---|
| **0:00** | The village behind a small card: a house name and a [banner](banner.md) already filled in, and 12 colours | Keep the name, roll another or type one. Tap a colour, pattern or badge and the village behind changes | **Your house.** "So you're the new one. Pick a name we can spell." |
| **0:30** | The card goes. A keep, a barracks, a wheat field and a pell yard. Four knights wander about | Look, and drag if you like | **The village.** "Four knights, one field, and a keep that only leaks when it rains." |
| **0:45** | One button, **Build**. It opens on the sparring ring, already sitting beside the pell yard, with "Drill square" showing between them | Tap to place it, or drag it elsewhere. 120 of your 400 crowns | **Building.** "Put it by the pell yard. They work harder when somebody's watching." |
| **1:15** | Pip hurries straight to the new ring, bashes about, and **Melee +2** pops up | Watch, for about ten seconds | **Training.** "That's Pip. Pip is keen. We're looking into it." |
| **1:30** | A notice on the keep door: **Trial by Joust**. Two farmers, one goose. Free to enter | Tap it | **Competitions.** "A joust over a goose. The glamour never stops." |
| **1:40** | Your four knights, each with a portrait and their chance of winning. Torra is picked already | Tap **Ride**, or swap the knight first | **Choosing a rider.** "Torra's the sensible choice. Pip has asked eleven times." |
| **2:05** | The lists. The camera crosses to your rival, who gives something away | Pick one of three calls. Each button says what it beats | **The tell.** "Watch the other one. They mostly give it away. Mostly." |
| **2:20** | **The first pass.** Hooves, crash, splinters | Watch, then call again. Usually three passes in all | None. The joust talks for itself |
| **3:15** | Won or lost, and the prize: 70 crowns for a win, 15 for a loss | Tap **Home** | None |
| **3:30** | The village again, and one button: **Next week** | Tap it | **The week.** "That's a week. We get twelve before the big one." |
| **3:40** | The Brackenford Crier: your joust is the headline, and the week's crowns are under it | Read it and close it | **Wages.** "Wages. They want them every week. I've asked." |
| **4:15** | Week 2. The calendar appears, with the **Pig Fair Tilt** and one other. Week 4 is ringed in red | Enter a knight, and send another to the second one if they are allowed in | **The calendar.** "Two things on, four knights. You do the sums." |
| **4:45** | A bracket of four riders | Ride once, or twice if you win | **A knockout.** "Win and you go again. That's the catch." |
| **6:30** | The Crier, then week 3. A tap on any knight opens their card | See who has improved. Build, enter something, or just press **Next week** | **Knights.** "They get better if you leave them at home. So would I." |
| **8:00** | Week 4: **The Quarter-Day Tourney**. Eight riders and a full bracket | Enter up to three knights, 15 crowns each | **The big day.** "Eight riders, one cup. Wear something clean." |
| **10:00** | You are out of the bracket, or in the final | | The next ring on the calendar is week 8 |

**That is 13 new things in ten minutes.** Leave everything else out: quests, hiring, gear, class changes,
the liege, energy and the other neighbour bonuses. They can each arrive with a steward's line of their own later.

## When it doesn't go to plan

| If the player | Then |
|---|---|
| Builds something else, or somewhere else | Pip runs to that instead. A statue or banner can't be visited, so Pip stops and admires it |
| Builds nothing | The notice appears anyway after 20 seconds |
| Ignores the notice and presses for the next week | Let them. The Crier reports who got the goose |
| Enters Pip | Good. "Your funeral. Not Pip's, Pip bounces." |
| Falls for a bluff | "I said mostly." Once only |
| Loses the goose | "Fifteen crowns and all your teeth. I've seen worse Tuesdays." |
| Has a knight hurt | The knight's card shows the weeks left. "Bed rest. Try not to look jealous." |
| Runs low, under two weeks' wages (172 crowns at the start) | "Steady. Knights get funny when the purse is empty." |
| Closes the game | It opens where they left off, even between two passes |
| Starts a second house | Everything is there from the start, and the steward only says hello |

## The steward

**Odwin Grudge** (draft name). They ran the keep before you came and expect to be running it after. They are never
cruel about a knight, never explain a joke, and are secretly delighted when you win. After the
goose: "Hm. Good. Don't let it go to your head, it's a goose."

- One line at a time, 90 characters at most, with a small portrait. Each line is said once per house.
- It sits where it covers neither the riders nor the button it is about. Screen readers hear it politely, without
  losing their place.
- Every beat must still make sense with the line missed. The buttons and labels do the teaching.

## What A6 needs that isn't there yet

1. **A fixed opening for season 1: week 1 is Trial by Joust, week 2 is the Pig Fair Tilt.** Today the dice
   pick week 1's open slot, so one new house in ten (with PR 19) opens against the Masked Stranger. It is a
   small change in `src/knights/tourney/calendar.ts`. Keep both out of the second slot in weeks 1 and 2,
   or about one house in thirteen gets a clash.
2. **Skip competitions with no screen.** PR 19 puts pies, dragons, poetry and hats on the calendar. Until
   A6 can show them, they must not be offered.
3. **A first town:** keep (7, 0), barracks (12, 2), wheat field (1, 5), pell yard (11, 5). The ring fits at
   (13, 5) and earns "Drill square" there. `suggestSpot()` already picks that spot when asked near the pell yard.
4. **Send Pip.** Left alone, Pip is the first visitor less than a quarter of the time. For this one visit, start
   Pip by the pell yard with full energy and set the walk directly.
5. **One purse and one set of stats.** Use the house's (PR 17), not the village's own. Left as it is, the
   village gives four knights about 22 stat points a minute, against about 8 a week from training. Suggestion: the first visit to
   a new building counts for real, and later visits only show the week's training happening.
6. **The keep's 40 crowns come with Next week,** not every 60 seconds. Otherwise standing still pays.
7. **Save after the house is named, and before each pass plays** (PR 16). Keep the list of lines already said in the save too.

**It can start without:** the Crier (use the plain week summary) and sound. The tells need PR 18; without
it, leave out the tell and its line.

## Why these choices

**The goose, not a tourney.** It is one joust, it is free, and even the loser gets paid. Chance of winning
Trial by Joust in week 1:

| Rider | Answers the tell | Picks calls at random |
|---|---:|---:|
| Aldous | 74% | 65% |
| Torra | 72% | 61% |
| Cael | 65% | 54% |
| Pip | 46% | 35% |

- **Torra is picked first** to win about two in three while leaving the first joust worth watching.
  Against the Masked Stranger, Torra wins 26% even when you answer every tell.
- **The Pig Fair second** because it teaches the bracket with four riders before the Quarter-Day has eight.
- **The first tell is a bluff about one time in five,** so the steward has to say "mostly".
- **The purse holds.** A player who builds only the ring and loses everything still reaches week 4 with about 150 crowns.
  A second 120-crown building on that path means unpaid wages in week 3, hence the warning line.

## How to tell if it works

Hand the phone to somebody who hasn't seen the game, say nothing, and time them.

- The first lances meet **within three minutes**.
- They can say what a tell is after the second joust, without being told.
- They press Next week after a loss.
- They know there is something big in week 4 before it arrives.
- Nobody asks "what do I do now?" for longer than ten seconds.

## Open, for Leon

- Is the steward right, and is Odwin Grudge the right name?
- Should week 1 always be the goose, or is it only for a player's first house?
- Should Torra be picked already, or should the player choose from a blank start?

## How the numbers were made

The real rules, with PRs 17, 18 and 19 put together in a throwaway copy on 23 December 2026: 2,000 jousts a cell for
answering the tell, 1,500 for random calls, and 300 to 500 villages. The fixed opening was tried on 2,000 calendars, and the
existing competition tests passed with it. The times in the storyboard are estimates from the length of a
pass, not from a play-test, because these screens don't exist yet.
