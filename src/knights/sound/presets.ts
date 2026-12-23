// src/knights/sound/presets.ts — every Knights sound as a table of tones and noise. No audio files.
//
// A phone's speaker plays almost nothing below about 300 Hz, so no sound may rely on its low thump:
// each has a middle or a top that carries it on its own.
import type { SfxNoise, SfxPreset, SfxTone } from '../../fx/mixer';

/** Struck metal: partials that don't line up into a note, the high ones dying first. */
function metal(partials: readonly number[], gain: number, ring: number, start = 0): SfxTone[] {
  return partials.map((freq, i) => ({ type: 'sine', freq, start, duration: ring / (1 + i * 0.45), gain: gain / (1 + i * 0.4), attack: 0.001 }));
}
const knock = (freq: number, Q: number, start: number, duration: number, gain: number): SfxNoise =>
  ({ filter: 'bandpass', freqStart: freq, Q, start, duration, gain, attack: 0.001 });
/** Bits of lance coming down. */
const splinters = (from: number, gain: number): SfxNoise[] =>
  [0, 0.05, 0.12, 0.2, 0.33].map((at, i) => knock([3100, 2300, 3700, 2700, 3300][i]!, 5, from + at, 0.035, gain * (1 - i * 0.16)));
/** A few people making the same noise, none of them in tune. */
const voices = (from: readonly number[], bend: number, duration: number, gain: number, attack: number): SfxTone[] =>
  from.map((freq, i) => ({ type: 'triangle', freq, freqEnd: freq * bend, start: i * 0.03, duration: duration - i * 0.05, gain, attack }));

export const KNIGHT_SOUNDS = {
  hoof: {
    tones: [
      { type: 'sine', freq: 110, freqEnd: 55, start: 0, duration: 0.09, gain: 0.4, attack: 0.002 },
      { type: 'triangle', freq: 420, freqEnd: 190, start: 0, duration: 0.045, gain: 0.22, attack: 0.001 },
    ],
    noises: [knock(850, 0.9, 0, 0.05, 0.4)],
  },
  // The lances, worst to best: a miss, a scrape, a lance gone, a shield gone, a knight gone.
  miss: {
    tones: [],
    noises: [{ filter: 'bandpass', freqStart: 600, freqEnd: 2600, Q: 1.2, start: 0, duration: 0.32, gain: 0.45, attack: 0.1 }],
  },
  glance: {
    tones: metal([1870, 2790, 4120], 0.13, 0.35),
    noises: [{ filter: 'bandpass', freqStart: 3600, freqEnd: 1700, Q: 3, start: 0, duration: 0.24, gain: 0.6, attack: 0.004 }],
  },
  shatter: {
    tones: [{ type: 'triangle', freq: 330, freqEnd: 120, start: 0, duration: 0.13, gain: 0.5, attack: 0.001 }],
    noises: [knock(2100, 0.6, 0, 0.09, 1), ...splinters(0.07, 0.5)],
  },
  crack: {
    tones: [{ type: 'triangle', freq: 260, freqEnd: 90, start: 0, duration: 0.2, gain: 0.65, attack: 0.001 }],
    noises: [knock(1500, 0.6, 0, 0.12, 1), knock(1050, 0.8, 0.07, 0.14, 0.8), ...splinters(0.13, 0.5)],
  },
  unhorse: {
    tones: [
      { type: 'sine', freq: 95, freqEnd: 42, start: 0, duration: 0.35, gain: 0.7, attack: 0.001 },
      { type: 'triangle', freq: 290, freqEnd: 80, start: 0, duration: 0.24, gain: 0.7, attack: 0.001 },
      ...metal([437, 1130, 1960, 2870], 0.22, 0.7),
    ],
    noises: [knock(1700, 0.5, 0, 0.13, 1), knock(900, 0.7, 0.05, 0.18, 0.9), ...splinters(0.12, 0.5)],
  },
  // The fall: a body in armour, then the armour, then the one bit that won't stop.
  thud: {
    tones: [
      { type: 'sine', freq: 90, freqEnd: 40, start: 0, duration: 0.26, gain: 0.6, attack: 0.002 },
      { type: 'triangle', freq: 240, freqEnd: 90, start: 0, duration: 0.12, gain: 0.45, attack: 0.001 },
      ...metal([610, 1410], 0.14, 0.25),
    ],
    noises: [knock(620, 0.7, 0, 0.16, 0.8)],
  },
  clankLow: { tones: metal([530, 1290, 2210], 0.2, 0.26), noises: [knock(1500, 1, 0, 0.03, 0.4)] },
  clankMid: { tones: metal([880, 1970, 3240], 0.17, 0.2), noises: [knock(2400, 1, 0, 0.025, 0.4)] },
  clankHigh: { tones: metal([1420, 3110, 4700], 0.14, 0.16), noises: [knock(3600, 1, 0, 0.02, 0.35)] },
  // Hollow, so it stands out from the rest of the armour.
  helmet: { tones: metal([690, 1010, 1730, 2540], 0.28, 0.34), noises: [knock(1900, 1.2, 0, 0.03, 0.5)] },
  roll: { tones: metal([1180, 2660], 0.15, 0.07), noises: [knock(2900, 2, 0, 0.015, 0.25)] },
  settle: { tones: metal([1340, 2930, 4380], 0.16, 0.6), noises: [] },
  // The crowd's one-shots. The murmur under them is the engine's.
  ooh: {
    tones: voices([330, 275, 415, 370], 0.76, 0.75, 0.07, 0.12),
    noises: [{ filter: 'bandpass', freqStart: 750, freqEnd: 480, Q: 1.4, start: 0, duration: 0.7, gain: 0.25, attack: 0.12 }],
  },
  cheer: {
    tones: voices([310, 365, 262, 440, 405], 1.35, 1.1, 0.06, 0.16),
    noises: [{ filter: 'bandpass', freqStart: 700, freqEnd: 1700, Q: 0.9, start: 0, duration: 1.4, gain: 0.4, attack: 0.22 }],
  },
  // The village.
  smithy: {
    tones: [...metal([2140, 3370, 5230], 0.2, 0.55), ...metal([2140, 3370], 0.07, 0.3, 0.19)],
    noises: [knock(3200, 1, 0, 0.02, 0.4)],
  },
  hen: {
    tones: [
      { type: 'square', freq: 620, freqEnd: 470, start: 0, duration: 0.06, gain: 0.12, attack: 0.006 },
      { type: 'square', freq: 640, freqEnd: 480, start: 0.15, duration: 0.06, gain: 0.12, attack: 0.006 },
      { type: 'square', freq: 660, freqEnd: 960, start: 0.32, duration: 0.2, gain: 0.13, attack: 0.02 },
    ],
    noises: [],
  },
  coins: {
    tones: [...metal([2310, 4890], 0.14, 0.12), ...metal([2890, 6100], 0.12, 0.12, 0.06), ...metal([2590, 5400], 0.14, 0.3, 0.13)],
    noises: [],
  },
} satisfies Record<string, SfxPreset>;

export type KnightSound = keyof typeof KNIGHT_SOUNDS;
