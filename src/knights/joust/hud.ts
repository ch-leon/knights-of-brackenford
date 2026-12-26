// src/knights/joust/hud.ts — the scoreboard: a plate for each rider, pips, and the pass badge.
import { crestArt, HOUSES, KNIGHT_IDS, KNIGHTS, telltalesOf, telltalesOver, portraitArt, PORTRAITS, RESULT_PORTRAITS, type Figure, type HouseId } from '../../art/knights';
import { JOUST_TUNING, other, type JoustMatch, type Outcome, type Side } from '../../match/joust';
import { el } from '../../ui/dom';
import { isStranger } from '../tourney';
import { css } from './backdrop';
import { toCanvas } from './canvas';

export const OUTCOME_NAMES: Readonly<Record<Outcome, string>> = { miss: 'Miss', glance: 'Glancing blow', shatter: 'Lance shattered', crack: 'Shield cracked', unhorse: 'Unhorsed' };
/** Sudden death can run on; the plate keeps the latest few. */
const PIPS_SHOWN = 5;

export interface Plate { node: HTMLElement; dress(m: JoustMatch, figure: Figure): void; show(m: JoustMatch, winner: boolean): void }

/** A button. */
export function tap(label: Node | string, onClick: () => void, o: { class?: string; attrs?: Record<string, string> } = {}): HTMLButtonElement {
  return el('button', { ...o, attrs: { type: 'button', ...o.attrs }, onClick }, label);
}

/** A borrowed hat or a generated face takes the painted path. Otherwise the helm identifies a named knight. */
export function likeness(who: Figure, house: HouseId): HTMLElement {
  const { look, traits } = who;
  if (look.face) return toCanvas(portraitArt({ ...look, face: look.face }, house, traits));
  const pictures = look.reaction ? RESULT_PORTRAITS[look.reaction] : PORTRAITS;
  const src = pictures[KNIGHT_IDS.find((id) => KNIGHTS[id].look.head === look.head)!], shown = telltalesOf(who);
  if (shown.length) {
    // The picture goes behind, so it is still one element that can be fitted and copied like the rest.
    const over = toCanvas(telltalesOver(shown));
    over.style.background = `url("${src}") 50% 20% / cover`;
    return over;
  }
  return el('img', { attrs: { src, alt: '', draggable: 'false', decoding: 'async' } });
}

/** Whose banner they ride under. The Masked Stranger's black is borrowed, so naming it would be a false clue. */
const bannerOf = (r: { id: string; house: string }): string => (isStranger(r) ? 'No banner' : HOUSES[r.house as HouseId].name);

export function plate(side: Side): Plate {
  const face = el('span', { class: 'jl-face' }), crest = el('span', { class: 'jl-crest' }), name = el('b', { class: 'jl-name' }), house = el('span', { class: 'jl-house' });
  const pips = el('span', { class: 'jl-pips' }), score = el('span', { class: 'jl-score' });
  const node = el('section', { class: `jl-plate jl-${side}` }, face, el('span', { class: 'jl-who' }, el('span', { class: 'jl-line' }, name, crest), el('span', { class: 'jl-line' }, pips, house)), score);
  return {
    node,
    dress(m, figure) {
      const { look } = figure;
      const r = m.riders[side], colours = HOUSES[r.house as HouseId];
      face.replaceChildren(likeness(figure, colours.id)); name.textContent = r.name; house.textContent = bannerOf(r);
      crest.replaceChildren(toCanvas(crestArt(colours.id, look.emblem, look.pattern)));
      node.style.setProperty('--cloth', css(colours.cloth)); node.style.setProperty('--trim', css(colours.trim));
    },
    show(m, winner) {
      score.textContent = String(m.score[side]); node.classList.toggle('is-winner', winner);
      const total = Math.max(JOUST_TUNING.passes, m.passes.length + (m.verdict || m.passes.length < JOUST_TUNING.passes ? 0 : 1));
      const all = Array.from({ length: total }, (_, i) => {
        const p = m.passes[i], o = p?.strikes[side].outcome;
        return el('i', { class: 'jl-pip', text: !p ? '' : o === 'unhorse' ? '★' : String(p.strikes[side].points), attrs: { 'data-o': o ?? (i === m.passes.length && !m.verdict ? 'next' : 'none'), title: o ? OUTCOME_NAMES[o] : 'Not ridden' } });
      });
      pips.replaceChildren(...all.slice(-PIPS_SHOWN)); house.hidden = total > JOUST_TUNING.passes;
      const r = m.riders[side];
      node.setAttribute('aria-label', `${r.name}, ${bannerOf(r)}: ${m.score[side]} points against ${m.riders[other(side)].name}`);
    },
  };
}
