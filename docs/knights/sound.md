# Sound

**Built, not yet connected.** The joust's sounds exist and are tested, but no screen plays them until the
joust game screen (step A5 in the [cut-over plan](cutover-plan.md)) lands. The levels were set from
measurements, not by ear, so expect to tune them once they are heard on a phone.

Everything is generated in code from tones and noise. There are no audio files to license or download.

## What a pass sounds like

1. **The charge.** Two horses gallop in from left and right, quicker and louder. A rider who spurs is quicker still.
2. **The hush.** The crowd builds, then goes quiet just under half a second before the lances meet.
3. **The hit.** One sound for each outcome: a miss, a glance, a shattered lance, a cracked shield, an unhorsing.
4. **The crowd.** An "ooh" for a miss or a glance, a cheer for better.
5. **The fall.** Nobody cheers until the body lands. The armour clatters on slightly too long, and after a
   pause one last piece rolls, quickens and settles. The crowd stays out of its way.

The village has a smithy, a hen and coins, ready for a screen to use.

## Where it is

| File | What it holds |
|---|---|
| `src/fx/mixer.ts` | The mixer, shared with the rugby game: volume, limiter, waking on the first tap. Imports nothing |
| `src/knights/sound/presets.ts` | Every sound, as numbers |
| `src/knights/sound/joust.ts` | When each sound happens in a pass, worked out before it plays |
| `src/knights/sound/engine.ts` | Plays them in step with the film, and the crowd's murmur |

## Connecting a screen

```ts
const { audio, close } = openKnightsAudio(() => settings); // { muted, volume }
audio.ready();              // riders waiting: only the murmur
audio.play(script, seed);   // a pass starts, or is replayed
audio.tick(filmTime, rate); // every frame, and on after the film ends, so the armour can finish
audio.leave();              // off the joust screen
audio.playSfx('smithy');    // a one-off
```

Call `audio.applyMasterGain()` after the volume or mute setting changes.

A phone speaker plays almost nothing below about 300 Hz, so every sound needs a middle or top of its own.
A test checks it.
