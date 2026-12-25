# The Brackenford Crier

The week's results as a village news sheet instead of a table: one big story, up to two small ones, what the week
did to the purse, and three small ads. The rules and the words are here. **There is no page yet:** that comes with the
game screens (step A6 of the [cut-over plan](cutover-plan.md)), and nothing in the main game prints one until then.

- Rules: `src/knights/crier/`. Every number is in `tuning.ts`, every headline and ad in `content.ts`.
- Tests: `tests/knights/crier.test.ts`.

## How it picks the front page

It lists everything that really happened, scores each thing, and prints the best three. Two stories never come from the
same event.

| Story | Score |
|---|---|
| One of your horses died | 100, and it is the only story from that event |
| Your knight, or your house, won | 60, plus up to 25 for the size of the prize |
| Your knight fell off | 58 |
| A quest failed | 56 |
| Wages went unpaid | 55 |
| A quest succeeded | 54 |
| Two of your own knights rode against each other | 50 |
| Came second | 48 |
| Held a bridge for a while (two challengers or more) | 46 |
| Knocked somebody off, without winning the competition | 42 |
| Your house lost, house against house | 40 |
| A knight left, joined, or went home early | 38, 36, 30 |
| A knight asked for more money, or left the infirmary | 20, 18 |
| Nothing at all | A quiet week gets a story too |

- A story with a headline written for that very competition, or that kind of quest, gets 6 more. That is how the pigs
  make the front page.
- The same kind of story as last week's lead loses 12, so the front page moves about.
- A headline or ad stays away for eight weeks while there is another to use. After that, the one unused longest comes back.
- If a fall or a quest hurt somebody, the story says for how long.

The same week always prints the same paper.

## Adding a headline

Add a row to `HEADLINES` in `content.ts` under its kind of story. `on` keeps it for certain competitions or kinds of quest.
`TOKENS` lists the words in braces each kind may use, and the tests check them. An event with no headline of its own
uses the general ones, so a new competition works without any.

## For the page (A6)

- After `endWeek()`, call `printCrier({ house, quests: quests.news, competitions, back })`. The week's lines come from
  `house.lastWeek`, and unpaid wages from `house.owed`.
- **Keep the week's finished competitions** until the week ends, and pass them in. The week summary says a knight rode
  two and won one, but not who fell, into what, or who did it.
- Save the last eight editions and pass them as `back`. An edition is plain data.
- `knightId` on a story is whose portrait to draw. It is null when there is nobody to draw.
- Headlines are in sentence case. For capitals use CSS, so screen readers still read words.
- `elsewhere` is "Comings and goings", a line or two about [the rival houses](houses.md#comings-and-goings). It is missing in a week when
  they did nothing worth printing. Those lines arrive already written, and don't compete with the stories.
- `report` is a quest's full account, for a tap. The full accounts of the week are `house.lastWeek.lines`.
