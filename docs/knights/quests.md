# Quests

**Draft.** The rules built for `#questlab`, for Leon to play and change. What Leon has already
decided is in the [bible](bible.md), sections 7, 8 and 10. The house game has its own quest board ([how](house-game.md)).

- Rules: `src/knights/quests/`. Every number is in `tuning.ts`, every word in `content.ts`,
  except the later parts of stories, which are in `stories.ts`.
- Lab: `src/labs/knights/quests/`, opened at `#questlab` (`#questlab?seed=12` replays one game,
  `#questlab?seed=12&after=siege-failure` opens on what follows that ending).
- Pictures: `src/art/knights/quests/`, one file a scene. See them all at `#questlab?view=postcards`.
- Tests: `tests/knights/quests.test.ts`. The bots that check the balance are in `questBots.ts` beside it.

## How it works

1. **The board.** Three quests to start, then about one a week, four at most. Each stays for two or
   three weeks and says who is asking: your liege, a villager, or a village event.
2. **Who goes.** Each quest uses two of the six stats. A knight is Ideal, Good, Fair or Poor for it,
   and the lab says why. Extra knights help a little. The chance shown is exactly the chance rolled,
   and it always sits between 5% and 95%.
   Some traits count too, and the reason says so. They change the odds shown, so they are the odds rolled:

   | Trait | On a quest |
   |---|---|
   | Good with Dragons, Afraid of Geese | 10 points better, or worse, on monster quests. The Goose War counts as geese |
   | Silver Tongue, Says It Out Loud | 10 points better, or worse, at court |
   | Old Campaigner, Homebody | 8 points better, or worse, on wars and anything of four weeks or more |
   | Show-off | 5 points worse on all of them |
   | Nose for Treasure | A quarter more crowns from a search |
   | Holds the Map Upside Down | Everyone is away a week longer |

   Ten points is worth 20% on a quest for one. Numbers: `src/knights/people/habits.ts`.
   Friends, rivals and knights who are Not Speaking change the odds when both go. See [bonds.md](bonds.md).
3. **Being away.** A knight on a quest can't ride in a tourney. Before you send them, you see how
   many tourneys they'd miss and what those would have earned.
4. **Coming home.** Success pays exactly what the board promised. Failure means hurt for a few weeks
   and nothing to show for it, for everyone who went. Nobody dies.

A quest that was missed or failed can come back after 6 weeks, and one that was done after 18.
If the board would be bare, the one that has rested longest comes back early.

## Quests that come back

Five quests start a story. The next part depends on how the last one ended, says who went last time and
what happened to them, and goes to the front of the queue 4 weeks later, once everyone has healed.

| First part | If they won | If they failed | Then, either way |
|---|---|---|---|
| Siege of a very small castle | The pond declares independence | The baron has moved on to beds | Baron Crumb would like a word |
| The duke's turn to invade | The duke has packed more socks | The duke is staying for a bit | The duke needs a hobby |
| One griffin, slightly used | The griffin has laid an egg | The griffin has a taste for hats | Nobody has been robbed in days |
| Two hundred years late | They are very happy, very loudly | The sighing now rhymes | |
| The dragon is getting married | Somebody has to hold the baby | A thank-you note, of sorts | |

- A failed first part no longer comes back to be tried again. The story moves on instead.
- A part that is ignored comes back like any other quest, after 6 weeks. The story waits for it.
- A story that is over rests for 30 weeks. Then it can start again, with a new pitch for its first part.
- Later parts pay the same kinds of thing as the rest of their kind, and the last ones pay a little more.

## Letters from the road

Halfway through a quest of three weeks or more, whoever went writes home with a choice. The words are in `letters.ts`.

| Answer | Chance | Crowns and renown |
|---|---|---|
| Push on | Down 8 to 20 points, by kind | Half as much again |
| Play it safe | Up 10 to 20 points | 40% to 70% of them |
| Say nothing | As it was | As they were |
| Call them home | None | None. Back next week, and nobody is hurt |

The new chance and pay are on the button before you press it. Gear, land, patrons and new knights don't change. Pushing on
suits a party that was likely to win, and playing it safe one that wasn't. Being called home isn't an ending: a story
stays where it was, and the quest can come back after 6 weeks.

## The four kinds

Each pays something the others don't. To change a kind, change its row in `tuning.ts`.

| Kind | Who goes | Away | If it fails | What only it pays |
|---|---|---|---|---|
| Search | 1 or 2 | 1 to 3 weeks | Hurt 2 weeks | Gear |
| War | 2 to 4 | 3 to 6 weeks | Hurt 3 or 4 weeks | Land, and the most coins |
| Court | 1 | 2 to 4 weeks | Hurt 1 or 2 weeks | A patron, or on two quests a new knight |
| Monster | 1 to 3 | 1 to 3 weeks | Hurt 3 weeks | The most renown for the time |

## Postcards

Every quest has a painted scene with the knights you sent in it, in your house's colours, for three
moments: out there, it went well, and it did not. The lab shows them under Away and when a party comes home.

Each kind has one scene that suits any quest of that kind: a misty moor, two camps either side of a river, a
wedding in a great hall, and something large in the woods. A quest worth its own picture gets a new scene and
a row in `OWN` in `index.ts`. Until then it uses its kind's, and so does any quest added later.

All 24 quests have their own now, and so has every later part of a story. The creatures are in `beasts.ts`, and everybody else (villagers, monks, a duke, a
baron, several aunts) is in `folk.ts`: pick a gown, a hat, a face and what their arms are doing.

The board and `#questlab?view=postcards` play one 1.6-second action when a player opens the lake,
the ford or the dragon wedding. The landlord checks the lease, the first goose rushes the knights
and a dragon makes the guests jump. Each result has its own reaction. Only the selected card plays.
The foreground party and background are painted once. The moving layer uses the same working
buffer at 20 frames a second. Changing selection, leaving or opening the share page stops playback.

`postcardAlt()` still names the party sent, even if a knight has gone. Only those still in the house
are painted. Reduce Motion, shared pictures and the other scenes keep the original `postcardArt()` still.

## The stand-in tourney

There is no real tourney to miss yet, so `tourney.ts` holds a simple one every four weeks. Every fit
knight at home rides and earns by their stats, with no dice. It exists so being away has a price. The
main game's tourneys replace it.

## Is each kind worth it?

Bots played 300 seeds of 30 weeks. To compare kinds they had to put a price on land, gear, patrons,
new knights and renown. Those prices are the test's own guess, not a rule.

| Kind | Won | Gain over never questing | Best pick on the board, in total | Best pick for each week a knight is away |
|---|---|---|---|---|
| Search | 73% | 22% | 21% | 60% |
| War | 69% | 22% | 67% | 3% |
| Court | 60% | 18% | 40% | 62% |
| Monster | 71% | 23% | 47% | 30% |

The last two columns count only the boards that offered that kind and at least one other. A house that
takes all four gains 74%. So wars pay most but tie up the most knights, and mixing beats any one kind.
Rerun it with `QUEST_SURVEY=300 npx vite-node tests/knights/questBots.ts`.

## Open, for Leon

- The house game lets three knights out on quests at a time, as the [cut-over plan](cutover-plan.md) suggests. The lab has
  no limit, so you can feel the difference. Is three right? A war can take four.
- Should turning down your liege cost you something? Now, every quest can be ignored for free.
- When several knights fail together, should all of them come home hurt? Now they do.
- Should a knight get better, or gain a trait, from a quest?
- Should ignoring a story ever end it, or change it? Now it waits for you for ever.
- What are land, patrons and gear worth? They only add up in the lab. The [house](house.md#what-quests-bring-home) has a first
  answer for each, and decides who a new knight is.
