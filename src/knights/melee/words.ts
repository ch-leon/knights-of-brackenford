// src/knights/melee/words.ts — what the posts and shouts are called, and what the crowd saw.
// Knights are they/them throughout.
import { other } from '../../match/joust';
import { standing } from './moves';
import { MELEE_TUNING as T } from './tuning';
import type { Beat, Melee, MeleeVerdict, Post, Shout, Side } from './types';

export const POST_INFO: Readonly<Record<Post, { name: string; job: string; wants: string }>> = {
  front: { name: 'The front', job: 'Meets them head on, then goes for the banner', wants: 'Strength, Melee, Defense' },
  flank: { name: 'The side', job: 'Sneaks round to their banner', wants: 'Speed' },
  banner: { name: 'The banner', job: 'Guards yours, and shoots while it is quiet', wants: 'Archery, Defense' },
};

export const SHOUT_INFO: Readonly<Record<Shout, { name: string; gain: string; risk: string }>> = {
  charge: { name: 'Have at them!', gain: 'Everyone hits harder', risk: 'And gets hit harder' },
  shields: { name: 'Round the banner!', gain: 'All back home, shields up', risk: 'You give up the ground' },
  grab: { name: 'Get that banner!', gain: 'All but your guards run for it', risk: 'Nobody holds the front' },
  up: { name: 'On your feet!', gain: 'Gets fallen knights up', risk: 'They are still wobbly' },
};

/** What sort of day a knight is having, for their card, or null for an ordinary one. */
export const formWord = (form: number): string | null => (form >= T.form.word ? 'Full of beans' : form <= -T.form.word ? 'Slept badly' : null);

const pick = (lines: readonly string[], roll: number): string => lines[Math.min(lines.length - 1, Math.floor(roll * lines.length))]!;

/** One line for the beat: the biggest thing that happened in it. */
export function headline(before: Melee, after: Melee, b: Omit<Beat, 'headline'>, verdict: MeleeVerdict | null, roll: number): string {
  if (verdict) return verdict.text;
  const name = (id: string): string => after.men.find((k) => k.who.id === id)!.who.name;
  const sideOf = (id: string): Side => after.men.find((k) => k.who.id === id)!.side;
  const wild = b.wild[0], wind = b.winds[0], rise = b.rises[0], floored = b.blows.find((x) => x.floored && !b.winds.some((w) => w.id === x.on));
  if (wild) return pick([`${name(wild)} has gone too far. Somebody fetch them back.`, `${name(wild)} is off. Nobody told them to stop, or they did not hear.`], roll);
  const tugging = (['left', 'right'] as const).find((s) => b.pull[s] > before.pull[s] && b.pull[s] >= 0.55);
  if (tugging) return pick(['That banner is coming loose.', 'One more good heave on that banner.', 'The banner is leaning. So is the crowd.'], roll);
  if (floored) {
    const by = name(floored.by), on = name(floored.on);
    return floored.kind === 'arrow'
      ? pick([`${by} drops ${on} from the back. Blunt arrow, sharp language.`, `${on} did not see that arrow. ${by} did.`], roll)
      : pick([`${by} puts ${on} on the floor.`, `${on} has a lie down. ${by} insisted.`, `Down goes ${on}. ${by} looks pleased.`, `${by} rings ${on} like a bell.`], roll);
  }
  if (rise?.why === 'cleric') return pick([`${name(rise.by!)} picks ${name(rise.id)} up and dusts them off.`, `${name(rise.by!)} has a word with ${name(rise.id)}. ${name(rise.id)} feels much better.`], roll);
  if (rise) return pick([`${name(rise.id)} is up again, and pointing roughly the right way.`, `${name(rise.id)} heard that. So did the next village.`], roll);
  if (wind) return pick([`${name(wind.id)} goes down, thinks about it, and gets up.`, `Everyone thought ${name(wind.id)} was finished. ${name(wind.id)} did not.`], roll);
  const shout = b.shouts.left ?? b.shouts.right;
  if (shout) return { charge: 'In they go, all elbows.', shields: 'Shields up. It looks like a very cross tortoise.', grab: 'Everyone runs for the banner at once.', up: 'Up they get.' }[shout];
  const raid = b.moves.find((x) => x.to === other(sideOf(x.id)));
  if (raid) return pick([`${name(raid.id)} is through to the banner.`, `Nobody was watching ${name(raid.id)}.`], roll);
  if (b.number === 1) return 'The horn goes. So does everybody else.';
  const landed = b.blows.filter((x) => x.landed).length;
  if (!b.blows.length) return 'A lot of running about.';
  return landed >= 4 ? pick(['It sounds like a kitchen falling downstairs.', 'Dents all round.'], roll) : pick(['Plenty of swinging. Not much hitting.', 'Shoving, mostly.', 'Somebody has lost a boot.'], roll);
}

/** Why it went that way, three at most, for the end of the fight. */
export function whyItWent(m: Melee): string[] {
  if (!m.verdict) return [];
  const { winner, by } = m.verdict, lost = other(winner), losers = m.men.filter((k) => k.side === lost), winners = m.men.filter((k) => k.side === winner), out: string[] = [];
  if (by === 'banner') out.push(losers.some((k) => k.post === 'banner') ? 'The banner was left with nobody beside it.' : 'Nobody was put on the banner at all.');
  const best = winners.reduce((a, b) => (b.floored > a.floored ? b : a));
  if (best.floored >= 2) out.push(`${best.who.name} floored ${best.floored}.`);
  const tended = winners.reduce((n, k) => n + k.tended, 0);
  if (tended) out.push(tended === 1 ? 'A Cleric got somebody back up.' : `A Cleric got people back up ${tended === 2 ? 'twice' : `${tended} times`}.`);
  const left = standing(m.men, winner).length;
  if (by === 'last standing' && left >= 3) out.push('It was not close.');
  const wild = m.beats.flatMap((b) => b.wild).map((id) => losers.find((k) => k.who.id === id)).find(Boolean);
  if (wild) out.push(`${wild.who.name} went too far.`);
  if (!out.length) out.push('Nothing in it. Do that again and it could go the other way.');
  return out.slice(0, 3);
}
