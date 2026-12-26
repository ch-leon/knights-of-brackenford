// A reading and its front row. The same cast and clothes as the other contests.
import { dressed } from '../../../art/knights/arms';
import { drawKnight } from '../../../art/knights/body';
import { CREAM, GOLD, IRON, LEATHER, SKIN, STEEL, TAN, WOOD } from '../../../art/knights/palette';
import { poseAt } from '../../../art/knights/pose';
import type { Move } from '../types';
import type { Cue } from './film';
import { freeHands, paint, type Prop, type Sign } from './props';
import type { Costume } from './stage';

export function poet(who: Costume, move: Move | null, beat: number, response: Cue, flub: boolean, idle: number): Prop {
  return paint(72, 78, 36, 74, (b) => {
    const p = poseAt('idle', idle, false), colours = dressed(who.house, who.look.pattern);
    p.held = 'none';
    if (flub) {
      p.lean = response === 'turnip' ? -24 : 10;
      p.sink = response === 'heckle' ? 10 : 3;
      p.blink = true; p.near = [-9, 4]; p.far = [7, 2];
    } else if (move === 'safe') {
      // One hand to the heart, the other carrying the verse.
      p.near = [10, 3]; p.far = [13, -7]; p.nod = 10 - beat * 6;
      p.lean = -2 * beat; p.blink = beat > 1; p.shout = beat > 0;
    } else if (move === 'solid') {
      // Rock from foot to foot and hold the pause, elbows out.
      p.lean = [-12, 14, -14, 7][beat]!; p.nod = -p.lean;
      p.near = [-12, beat % 2 ? -6 : 1]; p.far = [12, beat % 2 ? 1 : -6];
      p.nearFoot = { x: -11, y: beat === 2 ? -5 : 0, toe: -18 };
      p.shout = beat !== 3 || !!response;
    } else if (move === 'bold') {
      // A fist in the air and a very pointed finger.
      p.near = [-8, 3 - 6 * beat]; p.far = [13, -4 - beat * 2];
      p.lean = 4 + beat * 4; p.nod = -10; p.shout = true;
      p.nearFoot = { x: -11, y: 0, toe: 0 };
    }
    const { far } = drawKnight(b, freeHands(who), colours, p);
    if (move === 'safe' && !flub) b.at(...far, -12, () => {
      b.poly(CREAM, 3, -3, -9, 7, -9, 6, 4, -4, 4); b.stamp();
      b.limb(GOLD, [-4, -9], [8, -9], 1.4); b.stamp();
      b.line(WOOD[1], -1, -6, 5, -6); b.line(WOOD[1], -1, -3, 3, -3); b.stamp(null);
    });
    if (move === 'bold' && !flub) { b.limb(STEEL, far, [far[0] + 5, far[1] - 3], 1.5); b.stamp(); }
  });
}

export function reaction(cue: Cue): Sign {
  switch (cue) {
    case 'tears': return 'heart';
    case 'moon': return 'moon';
    case 'laugh': case 'goose': case 'pause': return 'laugh';
    case 'cheers': case 'copy': return 'star';
    case 'quiet': case 'ham': case 'explain': return 'question';
    default: return 'shock';
  }
}

/** The nearest two listeners. Hands to ears, tears, cheering, or an interruption. */
export function frontRow(cue: Cue, bounce: number): Prop {
  return paint(40, 29, 20, 28, (b) => {
    const loud = cue === 'moon' || cue === 'copy' || cue === 'laugh' || cue === 'goose' || cue === 'pause' || cue === 'cheers';
    for (const side of [-1, 1]) {
      const x = side * 9, y = -9 - (loud ? 3 + bounce * side : 0);
      const coat = side === 1 ? STEEL : LEATHER, skin = side === 1 ? SKIN : TAN;
      b.ball(coat, x, -2, 8, 6); b.stamp();
      b.ball(skin, x, y, 6, 6); b.stamp();
      b.limb(coat, [x - 4, y - 4], [x + 4, y - 4], 3); b.stamp();
      for (const d of [-1, 1]) {
        b.dot(IRON[0], x + d * 2, y - 1);
        if (cue === 'tears') b.line(0x65d2fe, x + d * 2, y, x + d * 3, y + 3);
      }
      if (cue === 'ham' || cue === 'explain' || cue === 'quiet') {
        b.line(IRON[0], x - 4, y - 2, x - 1, y - 1); b.line(IRON[0], x + 1, y - 2, x + 4, y - 3);
      }
      if (loud || cue === 'heckle') b.ball(IRON, x, y + 2, 2, 1.6);
      else b.line(IRON[0], x - 1, y + 2, x + 1, y + 2);
      b.stamp(null);
      if (loud || cue === 'ears' || (side === 1 && (cue === 'mother' || cue === 'heckle'))) {
        for (const d of [-1, 1]) {
          const hand = x + d * (cue === 'ears' ? 6 : 8);
          b.limb(coat, [x + d * 5, -4], [hand, y], 1.7); b.ball(skin, hand, y - 1, 2); b.stamp();
        }
      }
    }
  });
}
