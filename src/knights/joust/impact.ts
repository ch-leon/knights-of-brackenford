// The collision belongs to the picture. Neither rider, pass nor score is changed by the drawing.
import type { MountedAnchors } from '../../art/knights/body';
import type { Vec } from '../../art/knights/brush';
import { lanceReach } from '../../art/knights/gear';
import { CREAM, GOLD, WOOD, livery } from '../../art/knights/palette';
import type { ContactPose } from '../../art/knights/pose';
import { other, SIDES, type Outcome, type Side } from '../../match/joust';
import { css } from './backdrop';
import type { Particles } from './particles';
import { facing, riderAt, type RiderAt, type Script } from './script';
import type { Cast } from './view';

interface Mount { x: number; y: number; mirror: 1 | -1; anchors: MountedAnchors }
interface Contact {
  outcome: Exclude<Outcome, 'miss'>;
  /** Point in world pixels and the very same point in the incoming rider's frame. */
  x: number; y: number; floor: number; tip: Vec;
  /** The receiving head in its lane, where loose headgear leaves the rider. */
  head: Vec;
}
export type Contacts = Partial<Record<Side, Contact>>;

/** Read each fully dressed contact frame once per projection. Only side-on mirrors a sprite. */
export function contacts(s: Script, cast: Cast, base: number, measure: (side: Side, r: RiderAt) => Mount): Contacts {
  if (s.pass.outcome === 'miss') return {};
  const mounts = { left: measure('left', riderAt(s, 'left', s.contact)), right: measure('right', riderAt(s, 'right', s.contact)) };
  const hits: Contacts = {};
  for (const side of SIDES) {
    const { outcome } = s.pass.strikes[side];
    if (outcome === 'miss') continue;
    const a = mounts[side], b = mounts[other(side)], { hand } = a.anchors, { guard } = b.anchors;
    const hx = a.x + hand[0] * a.mirror, hy = a.y + hand[1];
    const dx = b.x + guard[0] * b.mirror - hx, dy = b.y + guard[1] - hy;
    // A short oak head catches the near lip. A long point runs further across the face.
    // Keep even the smallest buckler (or the bare breastplate) under the point.
    const gap = Math.hypot(dx, dy), reach = lanceReach(base, cast.figures[side].look.lance);
    const scale = 1 + Math.max(-4, Math.min(0, reach - gap)) / Math.max(1, gap);
    const x = Math.round(hx + dx * scale), y = Math.round(hy + dy * scale);
    hits[side] = { x, y, floor: b.y, head: [b.anchors.head[0] * b.mirror, b.anchors.head[1]], tip: [(x - a.x) * a.mirror, y - a.y], outcome };
  }
  return hits;
}

/** A glance flicks clear intact. A split runs with the shield as the rider recoils. */
export function strikePose(hits: Contacts, side: Side, sinceRelease: number): ContactPose {
  const hit = hits[side], pose: ContactPose = {};
  if (sinceRelease > 0 && hits[other(side)]?.outcome === 'crack') pose.cracked = true;
  if (hit && sinceRelease <= 0) pose.tip = hit.tip;
  else if (hit?.outcome === 'glance' && sinceRelease < 180) {
    const lift = sinceRelease < 85 ? 17 : 9;
    pose.tip = [hit.tip[0], hit.tip[1] - lift];
  }
  return pose;
}

export function impact(bits: Particles, hits: Contacts, cast: Cast, stage: 'contact' | 'release'): void {
  for (const side of SIDES) {
    const hit = hits[side];
    if (!hit) continue;
    const { x, y, outcome, floor } = hit, dir = facing(side);
    if (stage === 'contact') {
      bits.sparks(x, y, outcome === 'glance' ? 5 : outcome === 'unhorse' ? 18 : 11);
    } else if (outcome !== 'glance') {
      const c = livery(cast.houses[side]);
      bits.splinters(x, y, dir, [css(c.cloth[2]), css(CREAM[2]), css(CREAM[3]), css(WOOD[3]), css(WOOD[4])], outcome === 'shatter' ? 24 : 11, floor, outcome === 'shatter' ? css(c.cloth[2]) : undefined);
      if (outcome === 'crack' && cast.figures[other(side)].look.shield) {
        const r = livery(cast.houses[other(side)]);
        bits.splinters(x, y, -dir, [css(r.cloth[2]), css(r.trim[2]), css(GOLD[3])], 10, floor);
      }
    }
  }
}
