// src/knights/ui/banner.ts — choosing a banner: colours, pattern, badge and motto, one row of choices at a
// time. The new house card and the keep both use it. It only says what was picked; whoever asked keeps it.
import { BADGE_NAMES, badgeArt, BADGES, bannerArt, BANNER_SIZE, HOUSE_IDS, HOUSES, PATTERN_NAMES, PATTERNS, type Arms, type HouseId } from '../../art/knights';
import { el } from '../../ui/dom';
import { MOTTO_MOST, MOTTOES, type Banner } from '../game';
import { css } from '../joust/backdrop';
import { toCanvas } from '../joust/canvas';
import { button, picker } from './parts';

/** Paint something in a house's two colours. */
export function dress(node: HTMLElement, id: HouseId): void { node.style.setProperty('--cloth', css(HOUSES[id].cloth)); node.style.setProperty('--trim', css(HOUSES[id].trim)); }

export interface BannerPicture { node: HTMLElement; show(colours: HouseId, banner: Arms & { motto?: string }): void }
/** The banner on its pole, `zoom` CSS pixels to one of its own, with its motto underneath if it is given one. */
export function bannerPicture(zoom: number, colours?: HouseId, banner?: Arms & { motto?: string }): BannerPicture {
  const node = el('div', { class: 'kh-banner', attrs: { 'aria-hidden': 'true' } });
  const show = (house: HouseId, { motto, ...arms }: Arms & { motto?: string }): void => {
    const art = toCanvas(bannerArt(house, arms));
    art.style.width = `${BANNER_SIZE.w * zoom}px`; art.style.height = `${BANNER_SIZE.h * zoom}px`;
    node.replaceChildren(art, ...(motto?.trim() ? [el('p', { class: 'kh-ribbon', text: motto })] : []));
  };
  if (colours && banner) show(colours, banner);
  return { node, show };
}

const TABS = [{ id: 'colours', label: 'Colours' }, { id: 'pattern', label: 'Pattern' }, { id: 'badge', label: 'Badge' }, { id: 'motto', label: 'Motto' }] as const;
type Tab = (typeof TABS)[number]['id'];

export interface DesignerOpts {
  colours: HouseId;
  banner: Banner;
  dice(sides: number): number;
  onBanner(banner: Banner): void;
  /** Leave it out where the colours are already settled, and there is no tab for them. */
  onColours?(id: HouseId): void;
}

export function designer({ colours: first, banner: start, dice, onBanner, onColours }: DesignerOpts): HTMLElement {
  let colours = first, banner = start;
  const said = el('p', { class: 'kn-soft', attrs: { 'aria-live': 'polite' } }), tray = el('div', { class: 'kh-tray' });
  const tabs = picker<Tab>('Your banner', onColours ? TABS : TABS.slice(1), (id) => open(id));
  const change = (next: Partial<Banner>): void => { banner = { ...banner, ...next }; onBanner(banner); };

  /** A grid of pictures, one of them chosen. */
  function choices<T extends string>(label: string, ids: readonly T[], names: (id: T) => string, now: T, paint: (node: HTMLElement, id: T) => void, onPick: (id: T) => void): HTMLElement {
    const nodes = ids.map((id) => { const node = el('button', { class: 'kh-swatch', attrs: { type: 'button', 'aria-label': names(id), 'aria-pressed': String(id === now) }, onClick: () => pick(id) }); paint(node, id); return { id, node }; });
    const pick = (id: T): void => { for (const n of nodes) n.node.setAttribute('aria-pressed', String(n.id === id)); said.textContent = names(id); onPick(id); };
    said.textContent = names(now);
    return el('div', { class: `kh-swatches is-${ids.length}`, attrs: { role: 'group', 'aria-label': label } }, ...nodes.map((n) => n.node));
  }
  function motto(): HTMLElement {
    const words = el('input', { attrs: { type: 'text', maxlength: String(MOTTO_MOST), autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Motto', enterkeyhint: 'done' } });
    words.value = banner.motto;
    words.addEventListener('keydown', (e) => { if (e.key === 'Enter') words.blur(); });
    words.addEventListener('input', () => change({ motto: words.value }));
    said.textContent = 'Write your own, or leave it empty.';
    return el('div', { class: 'kh-row' }, words, button('Another', () => {
      const others = MOTTOES.filter((m) => m !== words.value);
      words.value = others[dice(others.length)]!; change({ motto: words.value });
    }).node);
  }
  function open(tab: Tab): void {
    tabs.show(tab);
    tray.replaceChildren(tab === 'colours' ? choices('Colours', HOUSE_IDS, (id) => HOUSES[id].name, colours, dress, (id) => { colours = id; onColours?.(id); })
      : tab === 'pattern' ? choices('Pattern', PATTERNS, (id) => PATTERN_NAMES[id], banner.pattern, (node, id) => node.append(toCanvas(bannerArt(colours, { pattern: id, badge: banner.badge }))), (pattern) => change({ pattern }))
        : tab === 'badge' ? choices('Badge', BADGES, (id) => BADGE_NAMES[id], banner.badge, (node, id) => { dress(node, colours); node.append(toCanvas(badgeArt(colours, id))); }, (badge) => change({ badge })) : motto());
  }
  open(onColours ? 'colours' : 'pattern');
  return el('div', { class: 'kh-design' }, tabs.node, tray, said);
}
