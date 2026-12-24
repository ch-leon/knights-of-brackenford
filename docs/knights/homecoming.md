# Riding out and coming home

What the village shows before and after a competition or a quest. **Draft:** Leon has not reviewed the look or the jokes yet.

## Riding out

- **To a competition:** press Ride and they leave by the keep's gate, behind the banner, and away down the south road. The competition opens
  by itself after about 3 seconds, or at once with Skip. A tourney in your own yard opens straight away.
- **On a quest:** the same ride, the next time you look at the village, with how long they will be gone.

## Coming home

1. **The prize is counted out** on the result page, a coin at a time. A tap anywhere finishes it.
2. **Winners ride home** up the south road behind the house's own banner, pattern and badge, with the prize on a
   cart, and are cheered in the square. A house with no banner yet flies its plain flag.
   It takes about 9 seconds, 12 for the four from a melee, and has a Skip button.
3. **The beaten walk home** muddy, leading the horse, with a hen behind. That is anyone who loses a duel or a house
   match, or wins nothing at all. Middling results get neither.
4. **From a quest** it is the same two: a parade if they did it, a muddy walk if they didn't. The cart carries the best of
   what it paid: a new knight's luggage, a piece of the land, a patron's promise, the gear, or a chest of crowns.
5. **Every competition leaves a prize** in the village:

| Win | What moves in |
|---|---|
| Trial by Joust | The goose, which patrols the square |
| The Cheese Round | A cheese. The hens finish it in eight weeks |
| The Pig Fair Tilt | A pig |
| The Masked Stranger | The mask, on a post |
| The Quarter-Day Tourney | The cup |
| The Grand Tourney | A goat with a rosette |
| The Squeaky Boots Cup | Golden boots, still squeaking |
| The Immovable Cup | An iron cup that has begun to sink |
| A Matter of Honour | The last word, on a board |
| A Neighbourly Disagreement | A piece of the hedge, clipped into a bird |
| The Clash of Banners | Their banner, badly ironed |
| The Duke's Garden Party | An urn of roses |
| Hold the Bridge | A bit of the bridge |
| The Ogre's Toll Bridge | The ogre's chair |
| The Great Pie-Off | A pie nobody has dared to cut |
| The Dragon Dash | An egg, which rocks now and then |
| The Poetry Slam | A bust of the poet, with tomato |
| The Hat Shoot | A scarecrow with an arrow through its hat |
| The Great Muddy Melee | A good part of the field |
| The Wooden Castle | A small wooden castle, with vegetables |
| The Popinjay | The parrot |

They stand along the back of the two roads, where nothing can be built.

**With Reduce motion on,** nobody rides out, the sum appears at once, everybody stands still in the square for a few seconds, and there is
no sound or confetti.

## Where it is

- `src/knights/homecoming/`: the words, who gets which homecoming, and where everybody is at each moment. No drawing.
- `src/knights/game/keepsakes.ts`: which prizes have been won and when, in its own section of the save, and `ridesIn()`, which
  lists everybody on the way in or out.
- `src/knights/ui/homecoming.ts` and `winnings.ts`: the drawing, the sound and the counting.
- `src/art/knights/village/keepsakes.ts`: the prizes, the cart and the mud.

**A new competition** needs a line in `WINS`, a row in `PRIZE_OF`, a place in `HOMES` and a drawing. Tests check the lot. The
village looks for new rides itself whenever it comes back into view.

**Something else to show in the village:** `VillageStage.company` is asked every frame for extra people and animals.
