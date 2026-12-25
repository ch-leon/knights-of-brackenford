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

## Pie-Off and Dragon Dash

The two contests use the same film clock as the others. `acting.ts` selects poses from the turn in
progress and the standings already on screen. The score and the reaction change together at 42%
of the turn. With Reduce motion, each side of that cue gets one still.

- Dainty bites holds a pinch, steady munch takes two quick scoops, and the whole pie needs both
  hands. A closed helm opens a hatch. At 50 or more visible fullness, the knight has to gather
  themselves before celebrating. A mishap takes the knight under the table for the rest of the contest.
- The dragon turns for the snack. Holding on rocks the rider with its wings. Spurs wind up a dash
  or a refusal. A mishap can still earn a few furlongs under the usual rules.
- `GAGS` in `film.ts` follows the caption order in `content.ts` for details like the napkin, fork,
  sausage and duck pond. Keep them together when changing the lines. No new fields go in a save.

To compare the same opening turns in the lab, use `#contestlab?contest=pies&knight=torra&seed=12`
or `#contestlab?contest=dragons&knight=iri&seed=12`. Change only the seed for the other outcomes.

| Contest | Move | Success seed | Mishap seed |
| --- | --- | --- | --- |
| Pie-Off | Dainty bites | 12 | 7 |
| Pie-Off | Steady munch | 12 | 7 |
| Pie-Off | Whole pie | 3 | 12 |
| Dragon Dash | Offer a snack | 12 | 90 |
| Dragon Dash | Hold on tight | 12 | 30 |
| Dragon Dash | Spurs and shouting | 6 | 12 |

Try two whole pies at seed 3 to see Torra hesitate. At seed 12 the first whole pie puts Torra out,
and the remaining turns run without another call.

## Poetry Slam and Hat Shoot

The poet puts a hand to their heart and lifts a scroll, rocks between outstretched elbows, or
leans forward with a raised fist. The front row in `recital.ts` waits for the score cue before
reacting. A turnip only comes flying when the saved line calls for one.

The near target is lower than the far one. For a backwards shot the archer looks left at a
standing mirror with a bonnet in it, while the bow still points right. The target hats in
`trickShot.ts` and `stage.ts` are props. The knight keeps their own headgear, including any hat
won in a dare. Only a hit sends target hats flying. The recorded line can instead put an arrow in
the fence, break the mirror or cost the judge a hat.

Try `#contestlab?contest=poetry&knight=pip&seed=12` and `#contestlab?contest=hats&knight=cael&seed=12`.
For the same first move with a different outcome, change the seed.

| Contest | Move | Success seed | Mishap seed |
| --- | --- | --- | --- |
| Poetry Slam | Tender | 12 | 16 |
| Poetry Slam | Funny | 12 | 16 |
| Poetry Slam | Rude | 12 | 24 |
| Hat Shoot | Nearest | 12 | 105 |
| Hat Shoot | Far | 12 | 9 |
| Hat Shoot | Backwards | 12 | 6 |

Neither contest eliminates riders. Use the seed 12 whole pie above for the shared screen’s
early exit and multi-round playback.
