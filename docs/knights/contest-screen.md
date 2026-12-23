# The odd contests' screen

`openContest()` in `src/knights/contest/screen/` plays the Pie-Off, the Dragon Dash, the Poetry Slam and the
Hat Shoot. It is shaped like the joust screen (step A5), so the house game opens both the same way.
The house game (`#house`) opens it from `OPENERS` in `src/knights/ui/screens/contest.ts`, and `#contestlab` opens
the same screen.

## Using it

```ts
const screen = openContest(document.body, {
  contest: currentContest(competition)!,          // fresh, or picked up part way
  figures,                                        // { [entrant id]: { look, mount, house } }, all five
  occasion: 'Week 5',
  onCall: (move) => {
    const next = makeMove(competition, move);
    save(competition = next.competition);         // before anybody takes their turn
    return next.contest;
  },
  endings: [{ label: 'Continue', act: () => { screen.close(); showResult(); } }],
});
```

- **Riders.** The player is the first rider. Names and stats come from the contest, looks from `figures`. A
  rider with no figure is refused.
- **Moves.** The screen never plays a round. It hands each move to `onCall`, which plays it, saves it and
  returns the contest. If it could not be saved, return null: the screen stays on the move.
- **Resuming.** Open it with the saved contest. One that is already over has nothing to play, so the screen
  refuses it: show the result instead.
- **Words and buttons** come from `src/knights/ui/` and follow the [phone comfort rules](phone-comfort.md).

## How a round plays

Everybody moves at once, but they are shown one at a time, yours first, so each joke gets its moment. No
score changes until its turn lands. Skip jumps to the end of the round, where everybody's line can be read
again. If your knight is out, the remaining rounds play straight through.

The player's choices show what each move can score and its exact chance of trouble. Under each rider are their
score and how much strain they are carrying. With Reduce motion on, everybody holds still and the turns still
play one by one.

## Drafts, easy to change

- How long a turn lasts: `FILM` in `film.ts`. About two seconds each.
- The scenes: `props.ts` for the things, `scenery.ts` for the places, `stage.ts` for who does what.
- The dragon flying highest is the one with the most points.
