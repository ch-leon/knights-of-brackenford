# Friends, rivals and Not Speaking

**Draft.** Built for Leon to play and change. Your own knights grow close or fall out, and it changes who you
send on a quest. Feuds with riders from other houses are a different thing.

- Rules: `src/knights/bonds/`. Every number is in `tuning.ts`, every word in `words.ts`.
- Try it at `#questlab`, where three pairs already have a tie. The game itself starts with none.
- Tests: `tests/knights/bonds.test.ts`.

**A knight has one tie at most**, with one other knight, and it always goes both ways. Twelve knights never
have more than six ties. It is kept on the knight (`bond`), so it saves with them.

| | Friends | Rivals | Not Speaking |
|---|---|---|---|
| Starts when | They win a quest together (50%), or both lose everything at the same competition (30%) | One does better than the other at the same competition (40%) | They fail a quest together (40%), or one takes the other's pie (10% a week for the whole house) |
| On a quest together | +5 points | +4 on wars and monsters, -4 on searches | -10 points |
| Lasts | Until there is a pie | 12 weeks from the last time one beat the other | 4 weeks, or until they win a quest together, which makes them friends |

- Ten points is worth 20%. The board says what each pair does to the odds, and the odds shown are the odds rolled.
- On a search, two who are Not Speaking do worse than the better of them alone.
- An oath broken over another knight, such as "no Archers", also leaves the two Not Speaking ([oaths](recruits.md#oaths-with-small-print)).
- Nothing starts between two knights if either already has a tie. One event starts one new tie at most.
- Friends stay friends when a quest fails or one beats the other. Only a pie can part them.
- Rivals who share a quest can end up friends, or Not Speaking.
- Only knights at home and well can take a pie, or lose one.
- A tie ends if either knight leaves the house.

In the bots' games, where a house rides and builds but never quests, 35% of knights have a tie after three seasons,
and more than half of those ties are rivalries. Quests add more friends and quarrels. Rerun it with
`BONDS_SURVEY=1 npx vitest run tests/knights/bonds.test.ts`.

## Joining it up

- **Nothing to call.** `applyResult()`, `questsStep()` and `endWeek()` already do it, and each change is a `news`
  line in the week's diary.
- **The knights' page** shows a knight's tie and what it does to a quest. The books under the Crier say when one starts or ends.
- **The quest board** says beside the chance what each pair in the party does to it, from the same `bondReasons()` the odds use.
- **[Loyalty](loyalty.md):** a knight who wants good company gets their wish by riding or questing beside a friend. A tie moves nobody's loyalty by itself.
- **The village, not built:** two who are Not Speaking should use a building only at opposite ends. `feelingBetween()` says who they are.

## Open, for Leon

- Should you be able to step in, such as by buying somebody a new pie?
- Should rivals train harder when both are at home?
