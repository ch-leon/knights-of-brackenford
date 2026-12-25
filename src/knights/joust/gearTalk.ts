// src/knights/joust/gearTalk.ts — saying what somebody's gear did: under their plate as the lances meet, and in a line or two once it's over.
import { gearCredits, gearStory, SIDES, type GearCredit, type JoustMatch, type Side } from '../../match/joust';
import { MATTERED, STEP_NAMES, textOf } from '../armoury/content';
import { isFind } from '../armoury/finds';

export interface GearPop { side: Side; good: boolean; name: string; text: string }

const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
const words = <T>(of: { readonly [slot: string]: object }, slot: string, kind: string): T => (of[slot] as Readonly<Record<string, T>>)[kind]!;
/** "Fine oak lances". */
function called(m: JoustMatch, { side, slot }: Pick<GearCredit, 'side' | 'slot'>): string {
  const { kind, step = 0, find } = m.riders[side].kit![slot]!, { name } = textOf({ slot, kind, ...(isFind(find) ? { find } : {}) });
  return step ? `${STEP_NAMES[step]} ${lower(name)}` : name;
}

/** The one thing on each side that did the most in this pass, if anything did. */
export function gearPops(before: JoustMatch, after: JoustMatch): GearPop[] {
  const found = gearCredits(before, after);
  return SIDES.flatMap((side) => {
    const top = found.find((c) => c.side === side);
    return top ? [{ side, good: top.good, name: called(after, top), text: words<readonly [string, string]>(MATTERED, top.slot, after.riders[side].kit![top.slot]!.kind)[top.good ? 0 : 1] }] : [];
  });
}

/** Said when it was the difference between a scrape and a good hit, or more. */
const LITTLE = 2, LOTS = 5;
/** What mattered over the whole joust, the most important first. */
export function gearSummary(m: JoustMatch, most = 2): { side: Side; good: boolean; text: string }[] {
  const net = new Map<string, { side: Side; slot: GearCredit['slot']; sum: number }>();
  for (const { side, slot, good, size } of gearStory(m).flat()) { const key = `${side} ${slot}`, was = net.get(key) ?? { side, slot, sum: 0 }; net.set(key, { ...was, sum: was.sum + (good ? size : -size) }); }
  return [...net.values()].filter((x) => Math.abs(x.sum) >= LITTLE).sort((a, b) => Math.abs(b.sum) - Math.abs(a.sum)).slice(0, most).map(({ side, slot, sum }) => {
    const good = sum > 0, lots = Math.abs(sum) >= LOTS, thing = lower(called(m, { side, slot }));
    return { side, good, text: `${m.riders[side].name}'s ${thing} ${good ? (lots ? (m.verdict?.winner === side ? 'made all the difference' : 'kept them in it') : 'helped') : lots ? 'let them down badly' : 'got in the way'}.` };
  });
}
