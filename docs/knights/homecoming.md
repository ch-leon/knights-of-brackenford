# Coming home

What happens after a competition. **Draft:** Leon has not reviewed the look or the jokes yet.

1. **The prize is counted out** on the result page, a coin at a time. A tap anywhere finishes it.
2. **Winners ride home** up the south road behind the house's own banner, pattern and badge, with the prize on a
   cart, and are cheered in the square. A house with no banner yet flies its plain flag.
   It takes about 9 seconds, 12 for the four from a melee, and has a Skip button.
3. **The beaten walk home** muddy, leading the horse, with a hen behind. That is anyone who loses a duel or a house
   match, or wins nothing at all. Middling results get neither.
4. **Six prizes stay** in the village:

| Win | What moves in |
|---|---|
| Trial by Joust | The goose, which patrols the square |
| The Cheese Round | A cheese. The hens finish it in eight weeks |
| The Pig Fair Tilt | A pig |
| The Masked Stranger | The mask, on a post |
| The Quarter-Day Tourney | The cup |
| The Grand Tourney | A goat with a rosette |

**With Reduce motion on,** the sum appears at once, everybody stands still in the square for a few seconds, and there is
no sound or confetti.

## Where it is

- `src/knights/homecoming/`: the words, who gets which homecoming, and where everybody is at each moment. No drawing.
- `src/knights/game/keepsakes.ts`: which prizes have been won and when. It has its own section in the save.
- `src/knights/ui/homecoming.ts` and `winnings.ts`: the drawing, the sound and the counting.
- `src/art/knights/village/keepsakes.ts`: the prizes, the cart and the mud.

**A new competition needs nothing.** The village looks for new results whenever it comes back into view. Add a line to
`WINS`, and a row to `PRIZE_OF` if its prize should stay.

**Something else to show in the village:** `VillageStage.company` is asked every frame for extra people and animals.
