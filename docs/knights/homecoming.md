# Riding out and coming home

What the village shows before and after a competition or a quest. **Draft:** Leon has not reviewed the look or the jokes yet.

## Riding out

- **To a competition:** press Ride and they leave by the keep's gate, behind the banner, and away down the south road. The competition opens
  by itself after about 3 seconds, or at once with Skip. A tourney in your own yard opens straight away.
- **On a quest:** the same ride, the next time you look at the village, with how long they will be gone.

## Coming home

1. **The prize is counted out** on the result page, a coin at a time. A tap anywhere finishes it. Leaving the screen stops the count and the coin sounds.
2. **Winners ride home** up the south road behind the house's own banner, pattern and badge, with the prize on a
   cart. As the leader passes, people beside the road turn and cheer in turn. Those in the square keep cheering
   during the stop. A house with no banner yet flies its plain flag.
   It takes about 9 seconds, 12 for the four from a melee, and has a Skip button.
3. **The beaten walk home** muddy, shoulders slumped, leading any horses, with a hen behind. Bystanders wince.
   Only a knight still marked hurt uses a stick, a sling and a guarded step. This walk is for anyone who loses
   a duel or a house match, or wins nothing at all. Middling results get neither.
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

## Who appears

The party uses current house members, once each. For a recorded contest the rider wears the final kit, including
a swap in the tent. An explicit loan can appear. When a named horse has gone or is away, its rider comes on foot.
For a quest or a result without recorded kit, the village uses the knight's current appearance and available mount.
If everybody has left, the prize remains and the road stays quiet.

During the return, four extra townsfolk stand on public ground. Nearby residents and family members can join in.
The onlookers are pictures only. They leave walking routes and taps alone. The village hides each participant's
usual figure and indoor portrait until the procession ends. Leaving the view clears the scene. Reopening the
village or a save keeps prizes in place without playing the arrival again.

## Where it is

- `src/knights/homecoming/`: the words, who gets which homecoming, and where everybody is at each moment. No drawing.
- `src/knights/game/keepsakes.ts`: which prizes have been won and when, in its own section of the save, and `ridesIn()`, which
  lists everybody on the way in or out.
- `src/knights/ui/homecoming.ts`, `roadside.ts` and `winnings.ts` handle the cast, drawing, sound and counting.
- `src/art/knights/village/keepsakes.ts`: the prizes, the cart and the mud. The walking poses live in `trudge.ts` and reactions in `villagers.ts`.

**A new competition** needs a line in `WINS`, a row in `PRIZE_OF`, a place in `HOMES` and a drawing. Tests check the lot. The
village looks for new rides itself whenever it comes back into view.

**Something else to show in the village:** `VillageStage.company` is asked every frame for extra people and animals.
