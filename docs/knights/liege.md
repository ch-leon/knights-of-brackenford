# Your liege and his terrible decrees

Each season your liege has a new enthusiasm, and it is law. You obey it and live with it for twelve weeks, or
ignore it and hope he doesn't visit. This is the first half of step D4 of the [cut-over plan](cutover-plan.md).
The numbers are drafts.

- Rules: `src/knights/liege/`. The words are in `content.ts` and every number is in `tuning.ts`.
- Try it: `/#liegelab`, or `/#liegelab?seed=12` for a certain game. The knights enter competitions by themselves.
- Tests: `tests/knights/liege.test.ts`, and `gameLiege.test.ts` for the game. The bots are in `liegeBots.ts` beside it.

## The rules

**A decree** is read out when a season begins (in week 9 of a new house's first). You see what it does and the chance of a visit before you answer.
Your answer stands for the season. If that week ends without one, that is a no. All twelve come round
before any comes back.

**Ignoring one** changes nothing in your house and costs nothing, unless he visits. He comes once a season at most,
between weeks 2 and 11. If he finds you ignoring it, you lose 16 favour.

**Obeying one** bends one rule all season. It earns 8 favour at the end, and 4 more if he came to see it.

**Favour** runs from 0 to 100 and starts at 50. After each season it drifts a quarter of the way back to 50.

| Favour | He thinks you are | Chance of a visit | He sends, each season |
|---|---|---|---|
| 0 to 24 | In the doghouse | 80% | Nothing |
| 25 to 59 | Tolerated | 65% | Nothing |
| 60 to 79 | Well thought of | 50% | 100 crowns |
| 80 and up | His favourite | 40% | 220 crowns |

**At 0 favour** he visits a lot and sends nothing. That is all. He never takes the house, the crowns or a knight.

**His quests** count too: +5 for one done, +1 for trying and failing, and −2 for leaving it on the board until it lapses.

## The twelve, and what they cost

Measured on 60 houses of four knights, over their second season: obeying against ignoring, with no visit either way.

| Decree | What it does | Crowns | Renown |
|---|---|---:|---:|
| The Hat Law | 2 crowns a week for each knight | −96 | 0 |
| The Goose Peerage | Each entry costs 10 crowns more | −299 | 0 |
| The Portrait | 120 crowns, once | −120 | 0 |
| The Umbrella Rota | One knight at home learns nothing each week | −54 | −3 |
| The Woolly Lance | Hurts a week shorter, half the renown | +146 | −62 |
| The Turnip Standard | Wages cost a quarter less, 2 renown lost a week | +306 | −24 |
| The Other Hand | Melee −8 in competitions, which teach half as much again | −126 | −5 |
| The Modest Winner | Prizes a fifth smaller | −544 | 0 |
| The Law of One | One knight to a competition, so no team events | −793 | −41 |
| The Morning Dance | 3 crowns a week for each knight, who learn more at home | −130 | +1 |
| The Bandage Ban | Hurts a week longer | −19 | −2 |
| The Courtesy to Horses | Speed −6 in competitions, a quarter more renown | −72 | +33 |

Neither always saying yes nor always saying no is the clever answer. The same 60 houses, all on four knights:

| A house that | Crowns after 3 / 6 / 12 seasons | Favour after 12 |
|---|---|---:|
| always obeys | 5,065 / 9,556 / 17,791 | 80 |
| never obeys | 5,311 / 9,798 / 17,892 | 18 |
| obeys all but the four that hurt most (geese, wool, modesty, one knight) | 5,355 / 9,963 / 18,484 | 63 |

The gap is small on purpose: he should be a nuisance, not a second economy. These houses never hire, and the
favour from his quests is not counted. Rerun it with `LIEGE_SURVEY=60 npx vite-node tests/knights/liegeBots.ts`.

## In the game

He is a system in the [house game](house-game.md): `src/knights/game/liege.ts`, with a screen in
`src/knights/ui/screens/liege.ts`. His decree, his favour and the old decrees are saved with the house.

- **A new house hears from him in week 9,** after its second Quarter-Day, so the first weeks stay simple. That
  decree lasts the rest of the season. Later ones are read out in week 1. A house saved before he existed gets one at once.
- **The competitions ask him about everything:** who may enter, the fee, the odds shown and what is paid.
  `src/knights/game/competitions.ts` does it, so a screen only has to show `feeFor`, `prizesFor` and `seatsFor`, not the numbers in the tuning file.
- **His page is in the post bag.** The Post button is the letters screen's, and his row comes from `post` in his `ScreenDef`.
- **`mustAnswer(game)`** is true while he waits for an answer: use it for a red dot, or to ask before the week ends.
- **When quests join the game,** hand `liegeQuestsStep()` over after `questsStep()`, and his quests start to count.
- **To add a decree,** write its words in `content.ts` and its numbers in `tuning.ts`. The plain line about what it does is made from the numbers.

## Open, for Leon

- **Does turning him down cost anything?** Built as: some favour, and only if he catches you, never the house.
- Should favour buy anything besides fewer visits and a purse?
- The other half of D4, his goals for each season, is not built.
