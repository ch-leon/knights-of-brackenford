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

- `src/art/knights/archer.ts` draws any knight with a longbow, at any angle and pull.
- `src/art/knights/parrot.ts` draws the parrot with exactly the feathers that are left.
- `film.ts` holds the timings and paths, `scene.ts` paints them. Neither knows the rules.

There is no sound yet. In the house game, `riderIn()` in `src/knights/game/competitions.ts` gives the look of
anyone who turns up, passing strangers included.
