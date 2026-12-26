# The Popinjay's screen

`openPopinjay()` in `src/knights/popinjay/` shows the [Popinjay](archery.md): six archers, one wooden
parrot, and a stand to choose each time it comes round to your knight. The house game opens it
from `src/knights/ui/screens/contest.ts` ([house-game.md](house-game.md)).
`#popinjaylab?knight=cael&seed=12` opens it with nobody's house at stake.

## Using it

It works like [the joust's screen](joust-screen.md).

```ts
const { me, game } = currentPopinjay(competition)!;   // null if this week's contest is something else
const screen = openPopinjay(document.body, {
  game, me,                                           // fresh, or picked up part way
  figures,                                            // everyone's look, by entrant id
  occasion: 'Week 3',
  onCall: (stand) => {
    const next = makeShot(competition, stand);
    save(competition = next.competition);             // before the arrow flies
    return next.game;
  },
  endings: [{ label: 'Continue', act: () => { screen.close(); showPrizes(); } }],
});
```

- **Archers.** Names, stats and house colours come from the contest, looks from `figures`. Named, hired
  and rival knights all work, and everybody is lent a bow. It refuses to open if a look is missing.
- **Calls.** The screen never shoots an arrow. `onCall` shoots it, saves it, and returns the contest at
  your knight's next turn or at the end, which is what `makeShot()` does. If it could not be saved, return
  null: the screen stays on the choice and nothing has happened.
- **Resuming.** Open it with the saved contest. The feathers, wind and odds are the same as before, and
  arrows already seen are not shown again. One that is over is refused: show the result instead.
- **What the buttons say.** The real chance of a hit, and how many feathers it would leave for the next
  archer, because leaving one or two is how you lose.
- **Skipping.** Everyone else's arrows can be skipped, and the speed button is the joust's.
- **Keys.** 1, 2 and 3 choose near, back and far.

With reduced motion on, nobody walks, arrows land at once, and the bunting and parrot keep still.

## The pictures

- `src/art/knights/archer.ts` poses both hands relative to the knight’s shoulders, accounting for build and
  armour. The siege omits the optional stand action and keeps its own bow poses.
- `film.ts` uses the original angles and times. The archer walks in with the bow, plants their feet,
  raises the bow and draws. At loose the sprite gives up its arrow. The flying shaft starts at that
  same tip and travels with the returning string for 48 ms. The drawing hand follows through and the
  bow lowers after the result.
- `scene.ts` shows the feathers and score for the shots already seen. At strike, only the feathers taken
  by this shot come away. They use the pins, lengths and dyes from `src/art/knights/parrot.ts`. Their
  positions come from elapsed shot time, so skipping never leaves a previous shot’s feathers in the air.
  A miss passes the bird without disturbing it. The last feather falls clear of the tumbling bird.

For a phone check, open the lab with Cael and seed 12. Skip to his first turn and try each stand
from a fresh load. Near takes one feather, back takes two and far misses. For the last feather, use
`#popinjaylab?knight=cael&seed=129` and choose far four times, skipping the intervening turns.
With reduced motion, the archer holds at full draw until the result replaces it. There is no flight,
swing or falling feather animation.

There is no sound yet. In the house game, `riderIn()` in `src/knights/game/competitions.ts` gives the look of
anyone who turns up, passing strangers included.
