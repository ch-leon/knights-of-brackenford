// The result pennants sit outside the field and don't run a clock of their own.
import { figureKey, type Figure, type HouseId } from '../../art/knights';
import { GESTURE_CROP, gestureAt, gestureFrame, type Gesture } from '../../art/knights/gesture';
import { SIDES, type JoustMatch, type Side } from '../../match/joust';
import { el } from '../../ui/dom';
import { FrameCache } from './canvas';

export function salutes(still: boolean) {
  const frames = new FrameCache(36);
  const { x, y, w, h } = GESTURE_CROP.foot;
  const pennant = () => el('canvas', { attrs: { 'aria-hidden': 'true', width: String(w), height: String(h) } });
  const art = { left: pennant(), right: pennant() };
  const node = el('div', { class: 'jl-salutes' }, art.left, art.right);
  const last = { left: '', right: '' };
  function show(match: JoustMatch, figures: Readonly<Record<Side, Figure>>, when: 'prepare' | 'result' | null, ms: number) {
    if (node.hidden !== !when) node.hidden = !when;
    if (!when) return;
    const frame = gestureAt(ms, still);
    for (const side of SIDES) {
      const canvas = art[side];
      const hidden = when === 'prepare' && side === 'right';
      if (canvas.hidden !== hidden) canvas.hidden = hidden;
      if (hidden) continue;
      const { id, house } = match.riders[side], who = figures[side];
      const moment: Gesture = when === 'prepare' ? 'prepare' : match.verdict?.winner === side ? 'victory' : 'defeat';
      const key = [id, figureKey(who), house, moment, frame].join('/');
      if (key === last[side]) continue;
      last[side] = key;
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(frames.get(key, () => gestureFrame(id, who, house as HouseId, 'foot', moment, frame)), -x, -y);
    }
  }
  return { node, show };
}
