# The joust screen

Step A5 of the [cut-over plan](cutover-plan.md). `openJoust()` in `src/knights/joust/` shows a joust
between any two riders and asks the player for a call before each pass. Nothing in the game opens it
yet: that is step A6. `#joustlab` opens the same screen, with buttons for choosing riders and camera.

## Using it

```ts
const screen = openJoust(document.body, {
  joust: currentJoust(competition)!,              // fresh, or picked up part way
  figures: { left: yours, right: theirs },        // anyone with a look and a horse
  occasion: 'Semi-final',
  onCall: (call, _joust, move) => {
    const next = makeCall(competition, call, move);
    save(competition = next.competition);         // before the pass plays
    return next.joust;
  },
  endings: [{ label: 'Continue', act: () => { screen.close(); showBracket(); } }],
});
```

- **Riders.** The player is always on the left. Names, stats and house colours come from the joust,
  looks from `figures`. A hired knight or a rival can be passed as they are.
- **Calls.** The screen never rides a pass. It hands each call to `onCall`, which rides it, saves it
  and returns the joust. If it could not be saved, return null: the screen stays on the call
  and nothing has happened.
- **Signature moves.** When the player's knight has one to spend (`askable()`), a button offers it. Armed, it
  goes with the next call, as the third thing `onCall` is given. Pass it on: a pass ridden without it is refused.
- **Resuming.** Open it with the saved joust. The pass, score and tell are the same as before. A
  joust that is already decided has nothing to ride, so the screen refuses it: show the result instead.
- **Camera.** Isometric, unless `view` says `side`.
- **A fall.** The pass holds for a moment, then plays slowly until they land. `script.ts` runs on two
  clocks: film time, which is what the screen counts, and motion time, which is what the riders,
  dust and splinters follow. `motionTime()` and `filmTime()` turn one into the other, so time a
  sound for a landing with `filmTime(film, …)`. Reduced motion has no hold and no slow motion.
- **The helmet.** Whatever comes off is drawn by `src/art/knights/helmet.ts`, which also draws its
  owner without it. Hoods, coifs and head wraps stay on. The faces under the named knights' helmets
  are drafts.
- **Traits.** Whatever is in the pass's `fired` pops up under the rider it belongs to, just after the
  hit. A call the player's knight refuses (`allowedCalls()`) is greyed out and names the trait.
- **Sound.** `audio` is told when a pass sets off, where the film has got to, when the riders are
  waiting, and when the screen closes (`JoustAudio`).

## For step A6

A competition's `Entrant` has no look. Your knights and the rival houses' riders can be found again
by id, but a passing stranger (`wanderer-0` in `src/knights/tourney/field.ts`) loses theirs when the
field is drawn up. A6 needs that kept, or made again from the same seed, before a stranger can ride.
