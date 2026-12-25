// Home from a beating. The knight keeps their own clothes and face, but
// leaves the weapon and shield packed away for the walk up the road.
import { dressed } from '../arms';
import { drawKnight } from '../body';
import { Brush } from '../brush';
import { CREAM, WOOD, type HouseId } from '../palette';
import { poseAt, stride } from '../pose';
import type { Figure } from '../roster';
import { SIZES } from '../sprite';

export function trudgeFrame(figure: Figure, house: HouseId, frame: number, hurt: boolean, moving: boolean) {
  const { w, h, x, y } = SIZES.foot, brush = new Brush(w, h, x, y);
  const { shield: _shield, ...look } = figure.look, pose = poseAt(moving ? 'walk' : 'idle', frame, false);
  const step = frame / 8, weight = moving ? Math.max(0, Math.sin(step * Math.PI * 2)) : 0;
  pose.held = 'none';
  pose.lean = hurt ? 19 + 9 * weight : 10 + 3 * weight;
  pose.sink = hurt ? 4 + 4 * weight : 2;
  pose.nod = hurt ? 21 : 15;
  pose.head = [2, 2]; pose.sway = -1;
  pose.near = hurt ? [14, 5] : [-2 + weight * 5, 14];
  pose.far = hurt ? [10, 3] : [8, 11];
  if (moving) {
    // The guarded leg takes a short, low step. The sound leg does the lifting.
    pose.nearFoot = stride(step, hurt ? 4 : 8, hurt ? 1 : 3);
    pose.farFoot = stride(step + 0.5, 8, hurt ? 6 : 3);
  }
  const { hand, shoulder, far } = drawKnight(brush, { ...figure, look }, dressed(house, look.pattern), pose);
  if (hurt) {
    // Plant the stick on the short step and lift it with the longer one.
    const end = far[0] + 4 - (moving ? 9 * Math.sin(step * Math.PI * 2) : 0);
    brush.limb(WOOD, [far[0], far[1] - 3], [end, -1 - 4 * weight], 2.3, 1.8, 1);
    brush.limb(CREAM, [far[0] - 4, far[1] - 3], [far[0] + 4, far[1] - 3], 1.7);
    // A pale sling under the forearm still reads at village size and at rest.
    brush.limb(CREAM, [shoulder[0], shoulder[1] - 2], [hand[0] - 9, hand[1] + 4], 1.5);
    brush.limb(CREAM, [hand[0] - 10, hand[1] + 4], [hand[0] + 1, hand[1]], 4.5, 3.5);
    brush.stamp();
  }
  return brush.out;
}
