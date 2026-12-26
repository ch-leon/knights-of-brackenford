// Poses specific to the Wooden Castle. Targets are local to the knight's feet.
// The same offsets drive the hands on the picture and the start of each throw.
import { dressed, SIZES, type Figure, type HouseId } from '../../../art/knights';
import { bowPose, DRAWN } from '../../../art/knights/archer';
import { drawKnight, FRAMES, torsoAt } from '../../../art/knights/body';
import { Brush, type Vec } from '../../../art/knights/brush';
import { poseAt, type Pose } from '../../../art/knights/pose';
import { climbing, manAt, releasedAt, rungAt, type Film, type Hit, type Work } from './film';

export const AIM = 22;
const THROW: readonly Vec[] = [[-8, -21], [-17, -31], [-12, -43], [17, -38], [15, -23]];

export function workPose(figure: Figure, work: Work): Pose {
  const pose = poseAt('idle', 0, false);
  pose.held = 'none';
  const hands = (near: Vec, far: Vec): void => {
    const { nearShoulder: a, farShoulder: b } = torsoAt(FRAMES[figure.look.build], pose);
    pose.near = [near[0] - a[0], near[1] - a[1]];
    pose.far = [far[0] - b[0], far[1] - b[1]];
  };
  switch (work.kind) {
    case 'ram': {
      const { reach, back, brace } = work, y = back ? -13 : -30;
      pose.lean = brace ? 19 : reach * 2;
      pose.hip = [0, brace ? 3 : 1]; pose.head = [0, brace ? 2 : 0]; pose.shout = brace;
      pose.nearFoot = { x: -10 - reach, y: 0, toe: brace ? 14 : 0 };
      pose.farFoot = { x: 9 - reach, y: 0, toe: 0 };
      hands([reach - 4, y], [reach + 8, y]);
      break;
    }
    case 'climb': {
      const { rung } = work, at = climbing(rung), step = Math.floor(rung), p = rung - step;
      // One hand and the opposite foot hold their rung. The free pair pass
      // them and land on the next one. At the lip, keep hold of the top rung.
      const contact = (index: number, across: number): Vec => {
        const r = rungAt(Math.max(0, Math.min(index, 12)));
        return [r.x - at.x + across, r.y - (at.y - at.h)];
      };
      const moving = step - 1 + p * 2, left = step % 2 === 0;
      const a = left ? moving : step, b = left ? step : moving;
      const boot = (n: number, across: number) => {
        const [x, y] = contact(n, across);
        return { x, y, toe: -8 };
      };
      pose.lean = 16; pose.nod = -10; pose.sink = 1;
      pose.nearFoot = boot(b, -4); pose.farFoot = boot(a, 4);
      hands(contact(a + 4, -5), contact(b + 4, 5));
      break;
    }
    case 'throw':
      pose.lean = [-3, -11, -13, 19, 15][work.frame]!;
      pose.sway = work.frame >= 3 ? -3 : 2;
      pose.shout = work.frame === 3;
      hands(THROW[work.frame]!, [10, -18]);
      break;
    case 'push':
      pose.lean = 18; pose.sink = 3; pose.shout = true;
      hands([11, -16], [21, -14]);
      break;
    case 'duck':
      pose.lean = -9; pose.nod = -20;
      hands([0, -42], [16, -30]);
      break;
  }
  return pose;
}

export function workArt(figure: Figure, house: HouseId, work: Work) {
  const { w, h, x, y } = SIZES.foot, b = new Brush(w, h, x, y);
  const { shield: _shield, ...look } = figure.look;
  drawKnight(b, { ...figure, look }, dressed(house, look.pattern), workPose(figure, work));
  return b.out;
}

export const kitchenHand = (frame: number): Vec => THROW[frame]!;

/** The origin and target stay fixed after release, even if another missile drops
 * the thrower or the ram crew recoil. A late shot sails through without a hit. */
export function flight(f: Film, hit: Hit, figure: Figure, house: HouseId) {
  const { blow, missile, late } = hit;
  const at = (id: string, t: number) => manAt(f, f.mid.findIndex((k) => k.who.id === id), t - 0.01);
  const a = at(blow.by, releasedAt(hit)), b = at(blow.on, hit.at);
  const [dx, dy] = missile ? kitchenHand(3) : bowPose(figure, { house, aim: AIM, draw: DRAWN, action: 'draw', nocked: true }).tip;
  const x = a.x + a.dir * dx, y = a.y - a.h + dy;
  const miss = late || !blow.landed, endX = b.x + (miss ? 24 * a.dir : 0), endY = b.y - b.h - (miss ? 14 : 34);
  // Match the bow angle at release and give the vegetables room to clear the wall.
  const lift = missile ? 30 : Math.max(0, (endY - y + (endX - x) * Math.tan(AIM * Math.PI / 180)) / 4);
  return (p: number): Vec => [x + (endX - x) * p, y + (endY - y) * p - lift * 4 * p * (1 - p)];
}
