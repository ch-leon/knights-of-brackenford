// src/knights/siege/words.ts — what the jobs and shouts are called, and what the crowd saw.
// Knights are they/them throughout.
import { going } from './captain';
import { SIEGE_TUNING as T } from './tuning';
import type { Beat, Job, Shout, Siege, SiegeVerdict } from './types';

export const JOB_INFO: Readonly<Record<Job, { name: string; job: string; wants: string }>> = {
  ram: { name: 'The ram', job: 'Knock, loudly, with a log', wants: 'Strength' },
  bow: { name: 'The bow', job: 'Clear the wall', wants: 'Archery' },
  aid: { name: 'The bucket', job: 'Sponge them, get them up', wants: 'Piety' },
  flag: { name: 'The ladder', job: 'Over the top for the flag', wants: 'Speed' },
};

export const SHOUT_INFO: Readonly<Record<Shout, { name: string; gain: string; risk: string }>> = {
  heave: { name: 'Heave!', gain: 'The ram hits much harder', risk: 'Nobody on it is ducking' },
  cover: { name: 'Shields up!', gain: 'Everything hurts far less', risk: 'And gets done slower' },
  duck: { name: 'Look, a duck!', gain: 'Nobody watches the ladder', risk: 'Works exactly once' },
};

const pick = (lines: readonly string[], roll: number): string => lines[Math.min(lines.length - 1, Math.floor(roll * lines.length))]!;
export const MISSILES = ['cabbage', 'porridge', 'turnip', 'cushion', 'boot'] as const;
export type Missile = (typeof MISSILES)[number];
/** What came off the wall. Decoration: it all hurts the same. */
export const missileFor = (beat: number, i: number): Missile => MISSILES[(beat * 3 + i * 2) % MISSILES.length]!;
const WHAT: Readonly<Record<Missile, string>> = { cabbage: 'a cabbage', porridge: 'a bucket of cold porridge', turnip: 'a turnip', cushion: 'a cushion with a brick in it', boot: 'somebody else\u2019s boot' };

/** One line for the beat: the biggest thing that happened in it. */
export function headline(before: Siege, after: Siege, b: Omit<Beat, 'headline'>, verdict: SiegeVerdict | null, roll: number): string {
  if (verdict) return verdict.text;
  const man = (id: string): Siege['men'][number] => after.men.find((k) => k.who.id === id)!, name = (id: string): string => man(id).who.name;
  if (b.broke) return pick(['The gate is in. It was only ever leaning there.', 'Down comes the gate, and a carpenter starts to cry.', 'The gate falls in. The hinges stay where they are.'], roll);
  if (b.flag > before.flag) return pick(['Somebody is up the flagpole.', 'That flag is coming down.', 'They have hold of the flag. It has hold of them.'], roll);
  const over = b.moves.find((x) => x.to === 'yard' && x.from === 'ladder');
  if (over && before.gate < 1) return b.shout === 'duck' ? `There is no duck. There is ${name(over.id)}, on the inside.` : pick([`${name(over.id)} is over the top.`, `${name(over.id)} is in the yard, and looking for the flag.`], roll);
  const i = b.blows.findIndex((x) => x.floored), out = b.blows[i];
  if (out) {
    const by = name(out.by), on = name(out.on);
    if (out.kind === 'thrown') return `${on} is flattened by ${WHAT[missileFor(b.number, i)]}.`;
    if (out.kind === 'arrow') return pick([`${by} takes ${on} off the wall. Blunt arrow, sharp language.`, `${on} did not duck. ${by} did not miss.`], roll);
    if (out.kind === 'shove') return `${on} comes down the ladder the quick way, and stays there.`;
    return pick([`${by} sits ${on} down in the yard.`, `${on} has a lie down. ${by} insisted.`], roll);
  }
  const up = b.mends.find((m) => m.up);
  if (up) return pick([`${name(up.by)} empties the bucket over ${name(up.on)}. Up they get.`, `One cold sponge, and ${name(up.on)} remembers what day it is.`], roll);
  if (b.shout) return { heave: 'Heave! The whole castle jumps.', cover: 'Shields up. It rains vegetables.', duck: 'Everyone on the wall looks for a duck.' }[b.shout];
  const shoved = b.blows.find((x) => x.kind === 'shove');
  if (shoved) return pick([`${name(shoved.by)} pushes the ladder over, with ${name(shoved.on)} on it.`, `${name(shoved.on)} is on the ladder. The ladder is not on the wall.`], roll);
  if (b.number === 1) return 'The horn goes. Everyone inside picks up a vegetable.';
  if (b.gate - before.gate > 0.17) return pick(['The gate is bending.', 'Splinters. Lots of splinters.'], roll);
  const hit = b.blows.findIndex((x) => x.kind === 'thrown' && x.landed);
  if (hit >= 0) return `${name(b.blows[hit]!.on)} is hit by ${WHAT[missileFor(b.number, hit)]}.`;
  return pick(['Knock, knock. Nobody is asking who is there.', 'A lot of shouting, in both directions.', 'The painted stonework is coming off in strips.'], roll);
}

/** Why it went that way, three at most, for the end of it. */
export function whyItWent(s: Siege): string[] {
  if (!s.verdict) return [];
  const { winner, by } = s.verdict, mine = s.men.filter((k) => k.camp === 'storm'), did = (job: Job): typeof mine => mine.filter((k) => k.camp === 'storm' && k.job === job), out: string[] = [];
  const broke = s.beats.find((b) => b.broke), over = s.beats.flatMap((b) => (s.beats.some((x) => x.broke && x.number < b.number) ? [] : b.moves)).find((m) => m.from === 'ladder' && m.to === 'yard');
  const name = (id: string): string => s.men.find((k) => k.who.id === id)!.who.name, best = mine.reduce((a, b) => (b.floored > a.floored ? b : a)), tended = mine.reduce((n, k) => n + k.tended, 0);
  if (winner === 'storm') {
    out.push(broke ? `The gate was in by beat ${broke.number}.` : over ? `${name(over.id)} was over the wall before the gate was even dented.` : 'Nobody was left on the wall to stop you.');
    if (best.floored >= 2) out.push(`${best.who.name} put ${best.floored} of them out of it.`);
    if (tended) out.push(tended === 1 ? 'The bucket got somebody back up.' : `The bucket got people back up ${tended === 2 ? 'twice' : `${tended} times`}.`);
    return out.slice(0, 3);
  }
  if (by === 'worn out') out.push(did('aid').length ? 'One bucket was not enough.' : 'There was nobody on the bucket, so whoever sat down stayed down.');
  if (!broke) out.push(!did('ram').length ? 'Nobody was on the ram.' : did('ram').length === 1 ? 'One knight can’t swing a two-knight log.' : s.gate > 0.75 ? 'One more good knock would have had the gate in.' : 'The gate held.');
  if (!did('bow').length && going(s.men, 'hold').filter((k) => k.at === 'wall').length >= 2) out.push('Nobody was shooting at the wall.');
  if (broke && by === 'bell') out.push(s.flag > 0 ? 'The flag was half way down when the bell went.' : 'You were in, but never got near the flag.');
  return out.slice(0, 3);
}
/** What sort of day a knight is having, for their card, or null for an ordinary one. */
export const formWord = (form: number): string | null => (form >= T.form.word ? 'Good day' : form <= -T.form.word ? 'Bad day' : null);
