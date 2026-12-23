# Strange lodgers

Odd creatures turn up at the gate and ask to stay. Each one helps and is also a nuisance. Every number is a draft, in
[`src/knights/lodgers/tuning.ts`](../../src/knights/lodgers/tuning.ts). The words are beside it in `content.ts`.

| Lodger | Quest it comes from | Helps | Nuisance |
|---|---|---|---|
| The dragon with hiccups | Dragon, small, indoors | The smithy earns 3 more crowns a visit | One week in five, a hiccup shuts a building for the next week |
| The griffin, slightly used | One griffin, slightly used | Three weeks in five it brings home something worth 6 to 14 crowns | The market earns 2 crowns less a visit |
| The opinionated key | The well that answers back | 10 more experience for one knight at home each week | Three weeks in ten it locks another knight in the pantry, and they miss the rest of that week's training |
| The Grey Lady | Two hundred years late | One more Piety lesson for each visit to the chapel | The barracks give 25 less Energy |

## How it plays

- **Somebody is at the gate in week 10.** After that there is about one chance in three each week while there is a place
  free, and one in twelve while there isn't. They wait two weeks for an answer.
- **Two can live here at once.** They have their own corners and never take a knight's bed.
- **Sent on, or tired of waiting,** one may try again after 10 weeks. Found a home, after 30.
- They stand about in the village: the dragon by the smithy, the Grey Lady by the chapel. Tap one for its page.
  The page also opens from the keep's panel, and from the village's notice while somebody is waiting.

## How it joins the game

- Rules: `src/knights/game/lodgers.ts`. Page: `src/knights/ui/screens/lodgers.ts`. Pictures:
  `src/art/knights/village/lodgers.ts`. Where they stand: `src/knights/ui/haunts.ts`.
- **What a lodger changes about a building is a `Quirk` on the village**, counted in `offerOf()` beside the neighbours'
  bonuses. `shut` on the village is a building nobody can use for now. Other systems can use both, but `moved()` in the
  lodgers' rules replaces the whole `quirks` list, so a second user must keep its own apart.
- **Quests:** call `turnUp(game, questId)` for each quest that goes well. The four quests above send their creature to
  the gate at once; any other does nothing. Quests aren't in the house game yet, so for now they come by themselves.
- **More room** (a guest wing, say) is one more in `placesFor(game)`.

## Not built yet

These were in the first idea and need systems the house game doesn't have here: the griffin helping with search quests,
and the key showing a stranger's hidden ceiling on the hiring board and gossiping to rival houses.
