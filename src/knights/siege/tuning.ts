// src/knights/siege/tuning.ts — every number at the wooden castle, and what moving it does.
//
// Stats are read as their distance from 50. "Wind" is how much puff somebody has in them.
import type { Job, Post } from './types';

export const SIEGE_TUNING = {
  /** The supper bell goes after this many beats, and whoever is inside has held it. */
  beats: 13,
  shouts: 2,
  /** Extra shouts while a Commander is on their feet. */
  commander: 1,
  wind: { base: 10, defense: 0.04, piety: 0.02 },
  /** Everybody has good days and bad ones, from -1 to 1. This is what a very good one adds. */
  form: { force: 0.25, hit: 0.07, word: 0.45 },
  ram: {
    /** How much of the gate one average knight gets through in a beat. */
    push: 0.092, strength: 0.012,
    /** It is a two or three knight log. Fewer can't swing it, and more get in the way. By how many are on it. */
    crew: [0, 0.55, 1, 1, 0.84, 0.7] as readonly number[],
    /** Each rival leaning on the inside takes this share off. */
    brace: 0.17, bracing: 0.004,
    /** A Berserker doesn't always wait for the log. */
    berserker: 1.8,
  },
  /** Blunt arrows at whoever is on the wall. */
  arrow: { hit: 0.46, archery: 0.008, base: 2.4, bite: 0.008, defense: 0.005, min: 0.06, max: 0.95, /** An Archer has a second one ready this often. */ again: 0.3, /** There is room for two on the mound. Each one past that costs all of them this much of their aim. */ room: 2, elbows: 0.08 },
  /** Whatever was in the kitchen, off the wall. */
  thrown: { hit: 0.5, archery: 0.005, base: 2.5, strength: 0.006, defense: 0.008, min: 0.1, max: 0.9 },
  /** Nobody likes to be seen hitting a Cleric, so everyone's aim at one is this much worse. */
  clergy: 0.42,
  /** A Berserker hardly notices what is thrown at them: this much of it. In the yard they hit this much harder. */
  berserker: { thrown: 0.35, force: 0.35 },
  /** Who they aim at: relative odds by where a knight is. */
  aim: { door: 4, ladder: 3, mound: 2, camp: 1 } as Readonly<Record<string, number>>,
  /** The chance of getting up the ladder in a beat: with nobody at the top, and past the first and every other one there. */
  ladder: { /** Knights who can be on it at once. */ holds: 2, open: 0.92, past: 0.42, each: 0.11, speed: 0.012, min: 0.04, max: 0.95, /** Not getting up is a shove this often, and it hurts this much. */ shove: 0.5, hurt: 1.7 },
  /** Swords in the yard. */
  blow: { hit: 0.55, melee: 0.006, base: 3.1, strength: 0.007, defense: 0.007, min: 0.15, max: 0.95 },
  /** What anybody left alone with the flag gets it down by in a beat. */
  flag: { base: 0.36, speed: 0.006 },
  aid: {
    /** The chance of getting somebody who is out of it back up, and the share of their wind they get. */
    raise: 0.3, piety: 0.01, wind: 0.42, min: 0.05, max: 0.95,
    /** What a sponge gives somebody who is still going, as a share. */
    sponge: 0.12, sponging: 0.002,
    /** Added to both for a Cleric, who has done this before. */
    cleric: { raise: 0.25, sponge: 0.12 },
  },
  shout: {
    heave: { beats: 2, push: 1.9, open: 0.3 },
    cover: { beats: 2, guard: 0.5, work: 0.6 },
    duck: { beats: 1, ladder: 0.55 },
  },
  /** On the season's calendar: how many beats teach a knight as much as one turn of anything else, and the
   *  chance that each time they are put out of it means a week in the infirmary. */
  calendar: { beatsPerTurn: 3, hurt: 0.08 },
  /** How likely a side left to itself is, in each beat, to make the shout it ought to. */
  captain: { heave: 0.35, cover: 0.35, duck: 0.4, /** How far, in points of fit added up over all five, an argument about the jobs can go wrong. */ argue: 40 },
  fit: {
    ram: { strength: 0.65, defense: 0.35 },
    bow: { archery: 0.85, defense: 0.15 },
    aid: { piety: 0.85, defense: 0.15 },
    flag: { speed: 0.65, melee: 0.2, strength: 0.15 },
  } satisfies Record<Job, object>,
  /** What the rivals look for. */
  holds: {
    wall: { archery: 0.3, strength: 0.3, defense: 0.4 },
    gate: { strength: 0.65, defense: 0.35 },
    yard: { melee: 0.45, defense: 0.35, strength: 0.2 },
  } satisfies Record<Post, object>,
} as const;
