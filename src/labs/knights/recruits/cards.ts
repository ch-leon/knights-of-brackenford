// src/labs/knights/recruits/cards.ts — a recruit as a slip on the board, a tile in the gallery and
// the full card's words and numbers.
import { HOUSES, KNIGHT_IDS, KNIGHTS, PORTRAITS, STAT_ICONS, STAT_IDS, STAT_NAMES, type HouseId } from '../../../art/knights';
import { keyStats, overallAs, trait, type Candidate, type Order, type Recruit, type Tier } from '../../../knights/people';
import { button, h, picture } from '../controls';
import type { Studio } from './paint';
import type { Picture } from './state';

export const TIER_NAMES: Readonly<Record<Tier, string>> = { prospect: 'Prospect', solid: 'Solid hand', star: 'Star' };
const hex = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
export const weeks = (n: number): string => (n === 1 ? 'Last week here' : `${n} weeks left`);

export function boardSlip(c: Candidate, week: number, studio: Studio, open: () => void): HTMLButtonElement {
  const { recruit: r } = c;
  const face = h('span', { class: 'rl-slip' },
    h('span', { class: 'rl-photo' }, studio.portrait(r), h('i', { class: 'rl-tier', text: TIER_NAMES[r.tier] }), ...(c.since === week && week > 1 ? [h('i', { class: 'rl-new', text: 'New' })] : [])),
    h('b', { text: r.title }), h('em', { text: r.byname }),
    h('span', { class: 'rl-tags' }, ...r.traits.map((id) => h('span', { text: trait(id).name, attrs: { 'data-kind': trait(id).kind } }))),
    h('span', { class: 'rl-line' }, h('span', { text: `${r.order}, ${r.age}` }), h('strong', { text: String(r.overall) })),
    h('span', { class: 'rl-line rl-price' }, h('span', { text: `${r.fee} crowns` }), h('span', { text: `${r.wage}/wk` })),
    h('small', { class: c.weeksLeft === 1 ? 'rl-soon' : '', text: weeks(c.weeksLeft) }));
  return button(face, open, { class: `rl-card rl-${r.tier}`, attrs: { 'aria-label': `${r.title}, ${r.byname}. ${TIER_NAMES[r.tier]}. ${r.order}, ${r.age}, rated ${r.overall}. ${r.traits.map((id) => trait(id).name).join(', ')}. ${r.fee} crowns to hire, ${r.wage} a week. ${weeks(c.weeksLeft)}.` } });
}

export function galleryTile(r: Recruit, house: HouseId, show: Picture, studio: Studio, open: () => void): HTMLButtonElement {
  const art = show === 'face' ? studio.portrait(r, house) : studio.standing(r, house, show);
  return button(h('span', { class: `rl-tile rl-as-${show}` }, art, h('b', { text: `${r.name} ${r.surname}` }), h('small', { text: `${r.order} ${r.overall}` })), open,
    { class: `rl-card rl-${r.tier}`, attrs: { 'aria-label': `${r.title}, ${r.order}, rated ${r.overall}` } });
}

/** The eight named knights' own portraits, to hold the drawn ones up against. */
export const namedTiles = (): HTMLElement[] => KNIGHT_IDS.map((id) => {
  const k = KNIGHTS[id];
  return h('figure', { class: 'rl-card rl-named' }, h('span', { class: 'rl-tile rl-as-face' }, picture(PORTRAITS[id], `Portrait of ${k.name}`), h('b', { text: k.title }), h('small', { text: `${k.order} ${overallAs(k.stats, k.order as Order)}` })));
});

export function facts(r: Recruit): HTMLElement[] {
  const key = keyStats(r.order), horse = r.mount.name ? `Their horse is ${r.mount.name}, a ${r.mount.coat}.` : `Rides a ${r.mount.coat} horse with no name.`;
  const bar = (s: (typeof STAT_IDS)[number]): HTMLElement => {
    const row = h('div', { class: `rl-stat${key.includes(s) ? ' is-key' : ''}`, attrs: { role: 'img', 'aria-label': `${STAT_NAMES[s]} ${r.stats[s]}, could reach ${r.ceilings[s]}` } },
      picture(STAT_ICONS[s]), h('span', { text: STAT_NAMES[s] }), h('i', { class: 'rl-bar' }), h('b', { text: String(r.stats[s]) }));
    row.style.setProperty('--now', `${r.stats[s]}%`); row.style.setProperty('--top', `${r.ceilings[s]}%`);
    return row;
  };
  return [
    h('header', { class: 'rl-name' }, h('h2', { text: r.title }), h('p', { text: r.byname })),
    h('p', { class: 'rl-back', text: `${r.background} ${horse}` }),
    h('div', { class: 'rl-stats' }, ...STAT_IDS.map(bar)),
    h('ul', { class: 'rl-traits' }, ...r.traits.map((id) => { const t = trait(id); return h('li', { attrs: { 'data-kind': t.kind } }, h('b', { text: t.name }), h('span', { text: t.effect })); })),
  ];
}

export function terms(r: Recruit, waiting: string): HTMLElement[] {
  const fact = (name: string, value: string): HTMLElement => h('div', {}, h('dt', { text: name }), h('dd', { text: value }));
  const colours = h('span', { class: 'rl-colours', text: HOUSES[r.house].name });
  colours.style.setProperty('--cloth', hex(HOUSES[r.house].cloth)); colours.style.setProperty('--trim', hex(HOUSES[r.house].trim));
  return [
    h('p', { class: `rl-sort rl-${r.tier}` }, h('b', { text: TIER_NAMES[r.tier] }), `${r.order}, ${r.age}`),
    h('dl', { class: 'rl-terms' }, fact('Overall', String(r.overall)), fact('Could reach', String(r.potential)), fact('Crowns to hire', String(r.fee)), fact('Crowns a week', String(r.wage))),
    colours, ...(waiting ? [h('p', { class: 'rl-waiting', text: waiting })] : []),
  ];
}
