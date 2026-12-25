// src/match/joust/kitCredit.ts — what somebody's things did in a pass, worked out by riding it again without each.
//
// The dice are the same with or without a thing, so any difference is that thing's doing. Nothing is kept on
// the match: ask when there is somebody looking.
import { SLOTS, type Kit, type Slot } from './kit';
import { fullCallOf, ridePass } from './match';
import { other, SIDES, type JoustMatch, type PassResult, type Side } from './types';

export interface GearCredit {
  side: Side;
  slot: Slot;
  /** Whether it helped the rider who brought it. */
  good: boolean;
  /** How much, in points. A fall counts for more than its points, because it ends the joust. */
  size: number;
}

const FALL = 6;
const worth = (p: PassResult): number => p.strikes.left.points - p.strikes.right.points + (p.fallen === 'right' ? FALL : p.fallen === 'left' ? -FALL : 0);
const without = (kit: Kit, slot: Slot): Kit => Object.fromEntries(Object.entries(kit).filter(([s]) => s !== slot));

/** For the pass that took `before` to `after`: everything that changed how it went, the most important first. */
export function gearCredits(before: JoustMatch, after: JoustMatch): GearCredit[] {
  const pass = after.passes[before.passes.length], out: GearCredit[] = [];
  if (!pass) return out;
  const calls = { left: fullCallOf(pass, 'left'), right: fullCallOf(pass, 'right') };
  for (const side of SIDES) {
    const rider = before.riders[side];
    for (const slot of SLOTS) {
      if (!rider.kit?.[slot]) continue;
      const plain = ridePass({ ...before, riders: { [side]: { ...rider, kit: without(rider.kit, slot) }, [other(side)]: before.riders[other(side)] } as JoustMatch['riders'] }, calls);
      const d = (worth(pass) - worth(plain.passes[before.passes.length]!)) * (side === 'left' ? 1 : -1);
      if (d) out.push({ side, slot, good: d > 0, size: Math.abs(d) });
    }
  }
  return out.sort((a, b) => b.size - a.size);
}

/** The same for a whole joust, pass by pass, for the page at the end. Give it the joust as it stands. */
export function gearStory(m: JoustMatch): GearCredit[][] {
  let at: JoustMatch = { ...m, passes: [], condition: { left: { cracks: 0, spurs: 0, ...m.riders.left.start }, right: { cracks: 0, spurs: 0, ...m.riders.right.start } }, score: { left: 0, right: 0 }, verdict: null };
  return m.passes.map((p) => { const next = ridePass(at, { left: fullCallOf(p, 'left'), right: fullCallOf(p, 'right') }), found = gearCredits(at, next); at = next; return found; });
}
