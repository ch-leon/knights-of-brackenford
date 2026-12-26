# The joust screen

Step A5 of the [cut-over plan](cutover-plan.md). `openJoust()` in `src/knights/joust/` shows a joust
between any two riders and asks the player for a call before each pass. Nothing in the game opens it
yet: that is step A6. `#joustlab` opens the same screen, with buttons for choosing riders and camera. The named knights bring the traits
they join the house with, and the Riders panel says what each does.

## Mounted art

In the isometric view, the rider tucks the lance under the arm as the horse stretches its neck.
The rein runs from the bit to the shield hand. A narrow reflection crosses polished metal during
the eight gallop frames. The tilt of the head and the trailing cloth follow the stride. These
poses live in `src/art/knights/iso/` and leave side-view and on-foot movement alone.

Torra’s gold visor and house plume are shared with her on-foot figure. The loose helm turns
around the same centre on a 76 × 76 canvas so the tip of the plume clears all 16 turns.
Use `#joustlab?left=torra&right=bram&seed=2` and aim high to check Bramble’s eye and
muzzle at 0.6 seconds. Compare the [equipped riders](armoury.md#checking-the-mounted-art).

The scoreboard and the two riders switch expressions when the result pennants appear.
The match may already be settled in the save during the charge. A replay or backward
seek restores ready faces until the verdict is visible again. Reduced motion holds the
main gesture with its expression clear. For a quick comparison, try the Prepare, Victory
and Defeat sheets in the Knights lab with both foot and mounted figures.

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
- **Salutes.** The player’s [preparation](recruits.md#how-they-salute) appears below
  the scoreboard for the first 1.1 seconds or until a call is made. The rival gives only
  the existing tell. At the final verdict both riders react below their gear and trait
  messages. The pennants clear for replay and stay out of intermediate passes. They
  take no input and use the film clock, with a single held pose under reduced motion.
  On the first house ride the steward’s tip sits beside the pennant and stays put when it clears.
  Try `#joustlab?left=torra&right=bram&seed=2&words=1`, watch Bram, then aim high.
- **Tells.** The player watches the rival instead of reading a label. The lance comes down level
  (aiming high), the shield creeps up as they hunch (setting the shield), or the horse paws and
  snorts (spurring on). Some riders also have a nervous habit: one who is easy to read sweats, one
  who bluffs a lot whistles innocently. The habit never changes, so it gives away the rider and not
  the pass. Afterwards the report names the sign and says if it was honest.
- **Tells in words.** `words: true` prints the tell too, and `screen.words(on)` changes it live. Pass
  `tellsInWords(choice, textSize)`: the player's own choice, or on for Large and Larger text. A
  screen reader always hears the words, whatever is printed.
- **Camera.** Isometric, unless `view` says `side`.
- **Contact.** At 2.700 s each successful lance meets the other rider's shield or, without one,
  their chest. The two cameras read the actual hands and guards from the dressed contact drawings.
  The score and the existing sound cue arrive together. The riders stay seated and the shafts
  stay whole during the hold, while sparks travel on the film clock. On release a glance kicks up,
  a shatter throws shaft fragments, a crack also splits the receiving shield and an unhorsed rider
  leaves the saddle. A miss adds no strike effect. Two hits share one flash and one audio cue.
- **A fall.** The pass holds for a moment, then plays slowly until they land. `script.ts` runs on two
  clocks: film time, which is what the screen counts, and motion time, which is what the riders,
  dust and splinters follow. `motionTime()` and `filmTime()` turn one into the other, so time a
  sound for a landing with `filmTime(film, …)`. Reduced motion has no hold and no slow motion.
  The 640 ms flight has 24 drawings in either view. The shoulders lead the turn, the boots
  clear the saddle in sequence and one hand reaches down. The horse runs on. The crowd waits
  for touchdown. The 200 ms bounce and slide lead into four looping drawings of stars.
  Only the fallen rider needs the 30 pictures prepared during the charge. Melee and siege
  keep their shorter strip.
- **The helmet.** Whatever comes off is drawn by `src/art/knights/helmet.ts`, which also draws its
  owner without it. Hoods, coifs and head wraps stay on, and so does the Masked Stranger's helm
  (`keepsHat` on a look). The faces under the named knights' helmets
  are drafts. A loose helmet starts at the drawn head and joins the existing arc by the first
  quarter of the flight. The camera allows space below the scoreboard for the turning helmet.
  The three ground contacts and roll use the original motion clock and 16 cached helmet angles.
- **Traits.** Whatever is in the pass's `fired` pops up under the rider it belongs to, just after the
  hit. A call the player's knight refuses (`allowedCalls()`) is greyed out and names the trait.
- **The field.** Pass `field`, the competition's id, and it is ridden on that competition's ground.
  See below.
- **Sound.** `audio` is told when a pass sets off, where the film has got to, when the riders are
  waiting, and when the screen closes (`JoustAudio`).

## The charge and the camera (#206)

The pass uses the same 2.7 seconds to contact at 1×. The rival's call is still revealed at
0.9 s. The camera follows the player to 1.04 s, cuts to the rival, then eases out from 1.72 to
2.23 s. Both lances are in shot for the last 470 ms. This sequence only starts after a call.
While the player is reading the tell the camera stays on its existing waiting sequence.

Both views give `chargeShot()` each horse's projected position. The frame allows for the
raised lance, then the lowered pose and the hooves. The scene fits it below the scoreboard,
keeping 24 CSS pixels clear above the caller for the ride-out. A change in the scoreboard,
caller or dock size triggers a fresh measurement even when the window stays the same size.
Reduced motion holds one wide shot from the starting marks through the pass. Riders appear
smaller in that view because both ends of the lists stay visible.

The lance still lowers for 130 ms and 90 ms. Thereafter a gallop advances one drawing per
nine art pixels of travel and a walk one per four. Between drawings, the legs take up the
remaining distance in whole art pixels. The horse follows the same path in either view, even
when the rider has fallen. A planted hind foot is the source of dust. The [soundtrack](sound.md)
uses the same stride lengths and footfall order.

To check framing, sample every 10 ms from 0 through 2700. Between the scoreboard and caller,
look for one full mounted figure including the plume and hooves, then both from 2230. Try both
motion settings and a taller dock. Compare the same hoof with a fixed mark on the lane during
one stance. Allow one art pixel for rounding before projecting into the view.

## Comparing the same pass in development (#204)

Run `npm run dev`, set the browser to 844 × 390 and open one of these hashes on the local server.
Reload after changing the hash. Choose **Aim high** on pass one at 1× in Iso. The named riders use
their current traits and default outfits. These addresses supply no extra kit or signature move.

| Lab hash | Rival call | Score | First pass |
|---|---|---|---|
| `#joustlab?left=torra&right=bram&seed=2` | Spur on | 5–0 | Bram falls, Torra wins |
| `#joustlab?left=iri&right=aldous&seed=2&field=stranger` | Spur on | 5–0 | Aldous falls, Iri wins |
| `#joustlab?left=iri&right=aldous&seed=15&field=bridge` | Set shield | 2–5 | Iri lands in the river, Aldous wins |
| `#joustlab?left=torra&right=bram&seed=1&field=grand` | Spur on | 0–2 | Shatter, still riding |
| `#joustlab?left=torra&right=bram&seed=67&field=pigfair` | Aim high | 0–0 | Miss, still riding |

During or after a pass, tap **Film**. **Hide** folds the controls away without moving the clock.
The keyboard works with the controls hidden.

| Control | Key | What to look for |
|---|---|---|
| Film / Hide | F | Show the clock and controls, or clear them for capture |
| Pause / Resume | P | Hold the current frame with the scoreboard and caller visible |
| −1 / +1 | ← / → | Move by 1/60 of a second of film, independent of playback speed |
| Horse | H | Stride at 0.600 s |
| Exchange | X | Camera between riders at 1.050 s |
| Contact | C | Lance tips, burst and score change at 2.700 s |
| Landing | L | First touch down, 4.560 s normally or 3.340 s with reduced motion. Disabled without a fall |
| From start | R | Replay the resolved pass from zero, including the score before contact |

A pause, seek or replay silences the rest of this pass. The next fresh call has sound again.
In the lab, the same scene advances seeded dust and impacts in 10 ms steps, so jumping backwards
and forwards gives the same poses and debris. The [page flash gate](phone-comfort.md) can mute
the light when scrubbing rapidly. The house keeps its usual clock, controls and replay sound.
There is no film save. Advancing to the next call or changing the bout clears the film.

For the five contact outcomes use Torra against Bram on the tiltyard and **Aim high** on
seeds 67, 12, 1, 3 and 2 respectively for miss, glance, shatter, crack and unhorse. Seed 4
lands both blows. On seed 7 try `&gear=heavy.plate2.tower.oak1.low~fast.light.small.long.high&speed=2`,
then reverse those kits on seed 43. Step through contact and the end of the hold with sound off.
Check which shield breaks and that the lance point still meets it when the view changes.

For the fall, follow Bram on seed 2 from the seat through the crest, first contact with the
ground at 4.560 s, the bounce and the stars. Track his horns separately. Repeat with Reduce
motion for the fixed shot and touchdown at 3.340 s. With Iri against Aldous, compare
`&field=bridge` on seeds 15 and 2 for the two sides of the water, then `&field=stranger` on
seed 2 for the flour sacks. Try Torra against Cael on seed 2 for a hood that stays put.

For a repeatable capture, load each revision in a fresh browser context. Record the first ride
and then press **R** for a warm replay. Keep the HUD in frame. Repeat with reduced motion set
**before** loading. Record the revision, hash, input, speed, browser, HUD bounds, frame intervals
and result alongside the clips in the PR or CI artifact. Check the outcome again if the rules
change. The house game is the reference for the shipping HUD.

For exact timestamps a browser test can use the same controls directly after the call.

```js
const film = document.querySelector('.jl').film
film.seek(1050)                // pauses and draws synchronously, in film milliseconds
film.seek(film.script.contact)
if (film.landing !== null) film.seek(film.landing)
film.replay()
```

## Fields

`src/knights/joust/fields/` has one file for each kind of field. Each brings its ground, its crowd and
something to fall into, and reacts when somebody does. `fieldOf()` in `index.ts` says who rides where.

The isometric stands, rail and boats use the village cast. Each group has three cached pictures.
The first few people stand, the rest follow, then they sit again. The section seed sets the delay.
They stay seated on a glance or miss. A fall waits for the landing and [crowd sound](sound.md).
Reduce Motion keeps the seated picture and the lanterns steady.

In daylight the rider and mount cast a short shadow down the slope alongside the contact shadow
under the hooves. It is sampled before glints, turf and speed lines. At midnight the six lamps
share coordinates with their individual warm pools, leaving the road outside the light cool.

| Competition | Where | What you land in |
|---|---|---|
| The Pig Fair Tilt | Mud and hurdles, with farmers and the evicted pigs looking on | A wallow, sometimes occupied |
| The Duke's Garden Party | Gravel, hedges and topiary, with everyone in a hat | The roses. The Duke faints |
| The Grand Tourney | Sand and gold, the King and Queen, every house's banner | The royal buffet |
| Hold the Bridge | A stone bridge, with a crowd that came by boat | The river |
| The Ogre's Toll Bridge | The same, mossier, with his booth and his slippers | The river |
| The Squeaky Boots Cup | A meadow wrapped in quilts, with parents behind the rope | Pillows. A parent crosses the rope |
| Trial by Joust | A field with a magistrate's bench, and the goose on a cushion | A haystack |
| A Neighbourly Disagreement | Between two cottages, along the hedge | Somebody's cabbages |
| The Cheese Round | A barrier made of one long cheese, with cows | The cheese, which has melted |
| The Immovable Cup | Bare rock, a stone barrier and boulders | The crater the last one left |
| A Matter of Honour | A misty meadow at dawn, with two seconds and the hat | Nettles. The hat flies off |
| The Masked Stranger | Midnight, by lantern, beside a shut bakery | Flour |
| The Clash of Banners | Under a castle wall hung with colours, with the band | The drums |
| The Quarter-Day Tourney | The ordinary tiltyard | The grass |

A competition with no field of its own gets the ordinary tiltyard too.

To add one, write a `Field` (`types.ts`) from the parts in `kit.ts` and list it in `index.ts`. Keep
anything in `near` low or well off to the side, so it never hides a rider: a test checks this. A field changes
nothing about the joust itself. Side-on is a plainer picture of the same places, because the game is
ridden in isometric. To look at one, open `#joustlab?field=pigfair`, or tap Riders in the lab.

## For step A6

The house's "Reading a rival" setting (`src/knights/ui/settings.ts`) is what it passes as `words`. It stays unset
until the player picks, so bigger text turns the words on by itself.

A competition's `Entrant` has no look. Your knights and the rival houses' riders can be found again
by id, but a passing stranger (`wanderer-0` in `src/knights/tourney/field.ts`) loses theirs when the
field is drawn up. A6 needs that kept, or made again from the same seed, before a stranger can ride.
