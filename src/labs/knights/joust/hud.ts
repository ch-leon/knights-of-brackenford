// src/labs/knights/joust/hud.ts — the scoreboard: a plate for each rider, pips, and the pass badge.
import { crestArt, HOUSES, KNIGHTS, PORTRAITS, type HouseId, type KnightId } from '../../../art/knights';
import { JOUST_TUNING, other, type JoustMatch, type Outcome, type Side } from '../../../match/joust';
import { toCanvas } from '../canvas';
import { h, picture } from '../controls';
import { css } from './backdrop';

export const OUTCOME_NAMES: Readonly<Record<Outcome, string>> = { miss: 'Miss', glance: 'Glancing blow', shatter: 'Lance shattered', crack: 'Shield cracked', unhorse: 'Unhorsed' };
/** Sudden death can run on; the plate keeps the latest few. */
const PIPS_SHOWN = 5;

export interface Plate { node: HTMLElement; dress(m: JoustMatch): void; show(m: JoustMatch, winner: boolean): void }

export function plate(side: Side): Plate {
  const face = picture(''), crest = h('span', { class: 'jl-crest' }), name = h('b', { class: 'jl-name' }), house = h('span', { class: 'jl-house' });
  const pips = h('span', { class: 'jl-pips' }), score = h('span', { class: 'jl-score' });
  const node = h('section', { class: `jl-plate jl-${side}` }, h('span', { class: 'jl-face' }, face), h('span', { class: 'jl-who' }, h('span', { class: 'jl-line' }, name, crest), h('span', { class: 'jl-line' }, pips, house)), score);
  return {
    node,
    dress(m) {
      const r = m.riders[side], id = r.id as KnightId, colours = HOUSES[r.house as HouseId];
      face.src = PORTRAITS[id]; name.textContent = r.name; house.textContent = colours.name;
      crest.replaceChildren(toCanvas(crestArt(colours.id, KNIGHTS[id].look.emblem)));
      node.style.setProperty('--cloth', css(colours.cloth)); node.style.setProperty('--trim', css(colours.trim));
    },
    show(m, winner) {
      score.textContent = String(m.score[side]); node.classList.toggle('is-winner', winner);
      const total = Math.max(JOUST_TUNING.passes, m.passes.length + (m.verdict || m.passes.length < JOUST_TUNING.passes ? 0 : 1));
      const all = Array.from({ length: total }, (_, i) => {
        const p = m.passes[i], o = p?.strikes[side].outcome;
        return h('i', { class: 'jl-pip', text: !p ? '' : o === 'unhorse' ? '★' : String(p.strikes[side].points), attrs: { 'data-o': o ?? (i === m.passes.length && !m.verdict ? 'next' : 'none'), title: o ? OUTCOME_NAMES[o] : 'Not ridden' } });
      });
      pips.replaceChildren(...all.slice(-PIPS_SHOWN)); house.hidden = total > JOUST_TUNING.passes;
      const r = m.riders[side];
      node.setAttribute('aria-label', `${r.name}, ${HOUSES[r.house as HouseId].name}: ${m.score[side]} points against ${m.riders[other(side)].name}`);
    },
  };
}
