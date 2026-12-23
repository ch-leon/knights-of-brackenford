# Overheard at supper

One line from the mess hall at the end of each week, about something that really happened in it. After a fall at the
Pig Fair: "Pip says it was a tactical lie-down."

- The picking: `src/knights/house/supper.ts`. The lines: `supperWords.ts` beside it. The numbers: `SUPPER` in `tuning.ts`.
- In the game: `src/knights/game/supper.ts` listens each week and keeps the line in the save. The Crier's page prints
  `atSupper(game)`, with the portrait of whoever it is about, under the paper and above the books.
- Tests: `tests/knights/supper.test.ts`.

## How it picks

It reads the week's diary and lists what happened: jousts won, lost or fallen off in, odd contests, quests, comings and goings,
wages, raises and people out of the infirmary. It picks one by dice that lean towards the bigger things, then a line for it.
Training and mustard are for when nothing else happened, or when everything there is to say about it has been said lately.

- A line written for that very competition, quest, knight or trait comes up three times as often as a general one.
- A line stays away for 16 weeks while there is another to use. After that the one unused longest comes back.
- Nobody speaks at the table who is hurt or away.
- The same week always gives the same line.

## Supper and the Crier

Both read the same week, so they can cover the same thing. They shouldn't sound alike. The Crier prints headlines, in public, for the
whole village. Supper is your own knights being petty about it, mostly over food. Check `src/knights/crier/content.ts` before adding a
line, so a joke isn't told twice.

## Adding a line

Add a row to its topic in `supperWords.ts`. `on` keeps it for certain competitions, quests or stats, and `by` for a named knight or a
trait. The notes at the top of the file say what a line may and may not claim, and the tests check most of it. A new competition or
quest works without any lines of its own.
