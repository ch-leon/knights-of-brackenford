# Letters from the neighbours

**Draft.** A lord or lady for each of the seven rival houses, who write to you. Played in a lab,
and joined to the house game with a screen of its own.

- Rules: `src/knights/neighbours/`. Every number is in `tuning.ts`, every word in `content.ts`.
- Lab: `src/labs/knights/letters/`, opened at `#letterlab` (`#letterlab?seed=12` replays one game).
- Tests: `tests/knights/neighbours.test.ts`.

## The seven

Each has one strong opinion, and it is the clue to answering them. Which of them runs which house is dealt
out by the game's seed, and stays the same all career.

| Neighbour | Is sure that |
|---|---|
| Lady Ottoline Marrowfat | There is no trouble that soup can't fix |
| Lord Hubert Grubb | Every hedge in the valley is his, including yours |
| Lady Prudence Catchpole | Cows beat horses at everything, jousting included |
| Lord Fabian Lull | Nothing good has ever happened before noon |
| Lady Wilhelmina Strake | Everything should be counted, written down and sent as a bill |
| Lord Barnaby Oddwick | The moon is up to something |
| Lady Euphemia Blunt | Politeness is lying with a hat on, so she likes a rude answer |

## How it works

1. **A feeling for each house:** feud, frosty, civil, friendly, friend. It starts at civil, and **only your
   answers move it.** Winning and losing don't.
2. **42 letters,** six from each neighbour: two for a quiet week, one when they beat you, one when you beat them, one
   when you are at feud and one when you are friends. Some only come after another has been answered.
3. **When they come.** About seven a season, never more than three waiting, and never two from one house. A house
   you met in a joust that week goes first.
4. **Answering.** Each letter has two or three answers. Crowns and renown are shown before you choose; how they will
   take it is not. One answer never costs any crowns.
5. **Silence.** After three weeks they stop waiting, and like you a little less.
6. **What it is worth.** A friend sends crowns or renown now and then. A house at feud costs you a gatepost, some
   renown or an orchard's worth of apples, but always offers a way back.

Lady Strake sometimes offers to buy your best knight, for ten weeks of their wages. If you agree, they leave and ride for her. She never asks for somebody who is retiring, or whose contract is already over, and takes the offer back if they say so later.

## Riders' feuds are something else

Rivals who remember you (`src/knights/rivals/`, a separate change) keep what happens between **riders**: who met, who won, and how
bad the blood is. This folder keeps only what a **house's lord or lady** thinks of you. Neither changes the other.
If a letter is ever to mention a rider's feud, it should be handed in as plain data, and never kept here.

## Does it add up?

30 games of three seasons, always giving the warmest or the coldest answer they could, with a joust against a neighbour every third week:

| Always | Friends | Feuds | Crowns moved by letters, middle game |
|---|---|---|---|
| kind | 83% of houses | – | −61 |
| rude | – | 68% of houses | −10 |

Rerun it with `LETTER_SURVEY=1 npx vitest run tests/knights/neighbours.test.ts`.

## In the house game

`src/knights/game/neighbours.ts` joins it to the [list of systems](house-game.md): the week's competitions are heard as the
week ends, and letters come in time for the next. The screen is `src/knights/ui/screens/letters.ts`, behind the Post button, which has a dot while
anything waits. It appears in week 7, with one letter already on the mat, and nobody else writes before then. A house saved before there were letters gets its neighbours when it loads.

## Open, for Leon

- Should a friend or a feud do more than write? A friendly house could lend a rider, or a feuding one could turn up the heat.
- Should a knight you sell turn up later riding for the other house? Now they only leave.
- Should jousts move the feeling too? Now they don't, so that a good season doesn't cost you your friends.
