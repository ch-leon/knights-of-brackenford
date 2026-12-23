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
- **A fall.** The pass holds for a moment, then plays slowly until they land. `script.ts` runs on two
  clocks: film time, which is what the screen counts, and motion time, which is what the riders,
  dust and splinters follow. `motionTime()` and `filmTime()` turn one into the other, so time a
  sound for a landing with `filmTime(film, …)`. Reduced motion has no hold and no slow motion.
- **The helmet.** Whatever comes off is drawn by `src/art/knights/helmet.ts`, which also draws its
  owner without it. Hoods, coifs and head wraps stay on. The faces under the named knights' helmets
  are drafts.
- **Sound.** `audio` is told when a pass sets off, where the film has got to, when the riders are
  waiting, and when the screen closes (`JoustAudio`).

## For step A6

The house's "Reading a rival" setting (`src/knights/ui/settings.ts`) is what it passes as `words`. It stays unset
until the player picks, so bigger text turns the words on by itself.

A competition's `Entrant` has no look. Your knights and the rival houses' riders can be found again
by id, but a passing stranger (`wanderer-0` in `src/knights/tourney/field.ts`) loses theirs when the
field is drawn up. A6 needs that kept, or made again from the same seed, before a stranger can ride.
