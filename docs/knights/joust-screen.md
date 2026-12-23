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
  onCall: (call) => {
    const next = makeCall(competition, call);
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
- **Resuming.** Open it with the saved joust. The pass, score and tell are the same as before. A
  joust that is already decided has nothing to ride, so the screen refuses it: show the result instead.
- **Tells.** The player watches the rival instead of reading a label. The lance comes down level
  (aiming high), the shield creeps up as they hunch (setting the shield), or the horse paws and
  snorts (spurring on). Some riders also have a nervous habit: one who is easy to read sweats, one
  who bluffs a lot whistles innocently. The habit never changes, so it gives away the rider and not
  the pass. Afterwards the report names the sign and says if it was honest.
- **Tells in words.** `words: true` prints the tell too, and `screen.words(on)` changes it live. Pass
  `tellsInWords(choice, textSize)`: the player's own choice, or on for Large and Larger text. A
  screen reader always hears the words, whatever is printed.
- **Camera.** Isometric, unless `view` says `side`.
- **Sound.** `audio` is told when a pass sets off, where the film has got to, when the riders are
  waiting, and when the screen closes (`JoustAudio`).

## For step A6

The house's settings need a "Tells in words" switch, saved with the rest and left unset until it is touched.

A competition's `Entrant` has no look. Your knights and the rival houses' riders can be found again
by id, but a passing stranger (`wanderer-0` in `src/knights/tourney/field.ts`) loses theirs when the
field is drawn up. A6 needs that kept, or made again from the same seed, before a stranger can ride.
