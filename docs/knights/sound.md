# Sound

**In the house game.** Every joust at `#house` plays with sound, and Settings has an on and off switch.
`#joustlab` plays the same sound and shares the switch. The levels were set from
measurements, not by ear, so expect to tune them once they are heard on a phone.

Everything is generated in code from tones and noise. There are no audio files to license or download.

## What a pass sounds like

1. **The charge.** Two horses gallop in from left and right, quicker and louder. A spur can put the meeting point further down the lane, giving that horse more ground to cover.
2. **The hush.** The crowd builds, then goes quiet just under half a second before the lances meet.
3. **The hit.** One sound for each outcome: a miss, a glance, a shattered lance, a cracked shield, an unhorsing.
4. **The crowd.** An "ooh" for a miss or a glance, a cheer for better. The first seats respond
   as the crowd builds, 40 ms after the released strike or 60 ms after landing. The film and
   sound use the same offsets even with the volume down.
5. **The fall.** Nobody cheers until the body lands. The armour clatters on slightly too long, and after a
   pause one last piece rolls, quickens and settles. The crowd stays out of its way.

The village has a smithy, a hen and coins, ready for a screen to use.

## Matching hooves to the picture (#206)

`hoofPlants()` in `src/knights/joust/script.ts` uses the meeting point of the actual pass.
It works backwards from each planted hoof to the time the horse reaches that patch of ground.
Each gallop has four contacts. At a walk the diagonal pairs land together. A horse that loses
its rider keeps going. The soundtrack converts the resulting motion times to film times, so the
same hold and slow fall apply to the picture and to the hooves.

Listen to a fresh charge at 1× in the lab. Pause, seek and replay are silent in film review.
The next new call plays sound again. The house's normal replay still has sound.

## Where it is

| File | What it holds |
|---|---|
| `src/fx/mixer.ts` | The mixer, shared with the rugby game: volume, limiter, waking on the first tap. Imports nothing |
| `src/knights/sound/presets.ts` | Every sound, as numbers |
| `src/knights/sound/joust.ts` | When each sound happens in a pass, worked out before it plays |
| `src/knights/sound/engine.ts` | Plays them in step with the film, and the crowd's murmur |

## Connecting a screen

```ts
const screen = openJoust(host, { ...options, audio: houseAudio() }); // the screen does the rest
houseAudio().playSfx('smithy');                                      // a one-off, anywhere
```

`houseAudio()` in `src/knights/ui/settings.ts` is the one lot of sound, and `changeSettings({ muted })` is
the one switch. Don't open a second.

A phone speaker plays almost nothing below about 300 Hz, so every sound needs a middle or top of its own.
A test checks it.
