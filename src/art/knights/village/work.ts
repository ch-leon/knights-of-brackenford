// The open yards lend everybody the same tools. Keep the visitor's build, kit,
// traits and house colours. The full drawings are halved like the walking knights.
import { dressed } from '../arms';
import { archerFrame, ARCHER_SIZE } from '../archer';
import { drawKnight } from '../body';
import { Brush, type Vec } from '../brush';
import { CREAM, GOLD, IRON, WOOD, type HouseId } from '../palette';
import { poseAt } from '../pose';
import type { Figure } from '../roster';
import { SIZES } from '../sprite';

export type Task = 'bow' | 'hammer' | 'feed' | 'strike' | 'block' | 'drill';
export const workSize = (task: Task) => task === 'bow' ? ARCHER_SIZE : SIZES.foot;

// Tool tips relative to the boots. At frame four the hammer's lower edge
// touches the anvil, or the two wooden blades meet over the middle of the ring.
const tips: Readonly<Record<'hammer' | 'strike' | 'block' | 'drill', readonly Vec[]>> = {
  hammer: [[22, -37], [20, -44], [5, -57], [28, -49], [36, -22], [29, -31], [24, -37]],
  strike: [[31, -44], [22, -51], [8, -57], [31, -53], [40, -37], [35, -39], [32, -43]],
  block: [[30, -37], [32, -38], [34, -42], [38, -41], [40, -37], [31, -34], [29, -36]],
  drill: [[29, -36], [26, -42], [18, -51], [13, -55], [17, -57], [16, -52], [22, -44]],
};

export function workFrame(figure: Figure, house: HouseId, task: Task, frame: number) {
  if (task === 'bow') return archerFrame(figure, { house, draw: [0, 1, 2, 3, 0, 0, 0][frame]!, aim: 23, nocked: frame < 4 || frame === 6 });
  const { w, h, x, y } = SIZES.foot, b = new Brush(w, h, x, y);
  const { shield: _shield, ...look } = figure.look, pose = poseAt('idle', 0, false);
  const high = [0, 0.5, 1, 0.7, 0, 0, 0][frame]!, reach = [0, 0, 0, 0.5, 1, 0.7, 0.2][frame]!;
  pose.held = 'none';
  pose.nearFoot = { x: -10, y: 0, toe: 0 };
  pose.farFoot = { x: 8 + reach * 4, y: 0, toe: 0 };
  pose.lean = reach * 18 - high * 10;
  pose.sink = 3 * reach;
  pose.near = [12 + reach * 8 - high * 4, 5 - 17 * high];
  pose.far = [8, 9];
  if (task === 'feed') {
    pose.lean = 14 * reach; pose.nod = 8 - 13 * reach;
    pose.near = [11 + 8 * reach, 10 - 10 * reach]; pose.far = [6 + 7 * reach, 8 - 7 * reach];
  } else if (task === 'block' || task === 'drill') {
    pose.lean = -8 * reach; pose.sink = reach * 5;
    pose.near = [14 + 5 * reach, 6 - 8 * high]; pose.far = [9, -2];
    pose.nearFoot = { x: -10 - 5 * reach, y: 0, toe: 0 };
  }
  const { hand } = drawKnight(b, { ...figure, look }, dressed(house, look.pattern), pose);
  if (task === 'feed') {
    // A carrot gets shorter once the horse has taken a bite.
    const [hx, hy] = hand;
    b.line(0x78c850, hx - 5, hy - 8, hx, hy, hx - 7, hy - 4);
    b.poly([0x842707, 0xaf3b14, 0xee6721, 0xff922f, 0xffcc4b], 3, hx, hy - 5, hx + (frame >= 5 ? 6 : 15), hy - 2, hx, hy + 2);
    b.stamp();
  } else {
    const tip = tips[task][frame]!;
    b.limb(WOOD, hand, tip, 1.8, task === 'hammer' ? 1.8 : 2.6, 1);
    if (task === 'hammer') {
      const angle = Math.atan2(tip[1] - hand[1], tip[0] - hand[0]) * 180 / Math.PI;
      b.at(...tip, angle, () => {
        b.poly(IRON, 2, -4, -7, 4, -7, 4, 6, -4, 6);
        b.poly(IRON, 4, 1, -7, 4, -7, 4, 6, 1, 6);
        b.line(CREAM[3], -4, -7, 4, -7);
      });
    } else {
      b.ball(GOLD, hand[0], hand[1], 3);
      b.line(CREAM[2], hand[0] + 1, hand[1] - 1, tip[0], tip[1] - 1);
    }
    b.stamp();
  }
  return b.out;
}
