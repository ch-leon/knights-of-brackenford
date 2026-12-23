// src/knights/ui/title.ts — the first page: three slots, and the card that starts a new house. The village
// behind it wears the colours you are choosing.
import { HOUSE_IDS, isHouseId, type Arms, type HouseId } from '../../art/knights';
import { setBackLayer } from '../../ui/back';
import { el } from '../../ui/dom';
import { armsFrom, CHECKS, gameFrom, newGame, rollBanner, saveOf, tidyMotto, wearing, type Game } from '../game';
import { knightIn, SEASON, villageOf } from '../house';
import { SURNAMES } from '../people/names';
import { HouseSaves, type OpenHouse, type Slot, type SlotListing } from '../save';
import { bannerPicture, designer, dress } from './banner';
import { crowns } from './faces';
import { oneTapAtATime } from './oneTap';
import { button, iconButton, thumbs } from './parts';
import { townPicture } from './town';

const NAME_MOST = 24;
const saves = new HouseSaves({ checks: CHECKS });
/** Math.random is fine here: this is the one seed everything else in the house comes from. */
const dice = (sides: number): number => Math.floor(Math.random() * sides);
export const rollName = (): string => `House ${SURNAMES[dice(SURNAMES.length)]}`;

function agoOf(then: number): string {
  const minutes = Math.max(0, Math.round((Date.now() - then) / 60000)), said = new Intl.RelativeTimeFormat('en-AU', { numeric: 'auto' });
  return minutes < 1 ? 'just now' : minutes < 60 ? said.format(-minutes, 'minute') : minutes < 1440 ? said.format(-Math.round(minutes / 60), 'hour') : said.format(-Math.round(minutes / 1440), 'day');
}

export function openTitle(host: HTMLElement, play: (house: OpenHouse, game: Game) => void): void {
  const listed = saves.list(), latest = listed.filter((s) => s.status === 'ready').sort((a, b) => b.lastPlayed - a.lastPlayed)[0];
  const old = latest?.summary.colours, start: HouseId = old && isHouseId(old) ? old : HOUSE_IDS[dice(HOUSE_IDS.length)]!, arms = armsFrom(latest?.summary.arms);
  const show = newGame({ seed: 1, name: 'Nobody', colours: start }), town = townPicture(villageOf(show), start, (id) => { const k = knightIn(show.house, id); return k && wearing(k, shown); }, '');
  town.stage.setWeek(latest?.summary.week ?? 1);
  const page = el('div', { class: 'kh-over' }), root = el('main', { class: 'kn kh kh-title' }, town.node, page);
  let raf = 0, gone = false, busy = false, real = 0, last = performance.now(), sure: Slot | null = null, problem = '', shown: Arms | null = arms;
  const loop = (now: number): void => { if (gone) return; raf = requestAnimationFrame(loop); real += Math.min(250, Math.max(0, now - last)); last = now; town.draw(real, real); };
  const leave = (): void => { gone = true; cancelAnimationFrame(raf); root.remove(); };

  /** One thing at a time: opening and deleting both wait for the browser's lock. */
  async function wait(work: () => Promise<string | null>): Promise<void> {
    if (busy) return;
    busy = true;
    try { problem = await work() ?? ''; } catch (error) { console.error(error); problem = 'Something went wrong. Nothing you had was lost. Try it again.'; } finally { busy = false; }
    if (!gone) slots();
  }
  const carryOn = (slot: Slot): Promise<void> => wait(async () => {
    const read = await saves.open(slot);
    if (!read.ok) return read.message;
    const game = gameFrom(read.sections);
    if (!game) { read.house.close(); return 'There is no house in that save.'; }
    leave(); play(read.house, game);
    return null;
  });

  function card(s: SlotListing): HTMLElement {
    const remove = button(sure === s.slot ? 'Sure? It’s gone for good' : 'Delete', () => {
      if (sure !== s.slot) { sure = s.slot; slots(); return; }
      sure = null; void wait(async () => { const done = await saves.delete(s.slot); return done.ok ? null : done.message; });
    }, { kind: 'careful' }).node;
    if (s.status === 'empty') return el('article', { class: 'kn-card kh-slot' }, el('h2', { text: 'Empty' }), el('p', { class: 'kn-soft', text: 'Room for a keep, four knights and one field.' }), button('New house', () => found(s.slot), { kind: latest ? 'plain' : s.slot === firstEmpty ? 'main' : 'plain' }).node);
    if (s.status !== 'ready') return el('article', { class: 'kn-card kh-slot' }, el('h2', { text: 'Can’t be opened' }), el('p', { text: s.message }), ...(s.status === 'damaged' ? [remove] : []));
    const { houseName, colours, season, week, crowns: purse, motto } = s.summary, arms = armsFrom(s.summary.arms), node = el('article', { class: 'kn-card kh-slot has-house' },
      el('div', { class: 'kh-slot-name' }, ...(arms && isHouseId(colours) ? [bannerPicture(1, colours, arms).node] : []), el('div', {}, el('h2', { text: houseName }), ...(motto ? [el('p', { class: 'kh-motto', text: `“${motto}”` })] : []))),
      el('p', {}, `Season ${season}, week ${week} of ${SEASON.weeks}. `, crowns(purse)), el('p', { class: 'kn-soft', text: `Played ${agoOf(s.lastPlayed)}${s.recovered ? '. Its newest save was damaged, so this is the one before' : ''}` }),
      button('Carry on', () => { void carryOn(s.slot); }, { kind: s.slot === latest?.slot ? 'main' : 'plain' }).node, remove);
    if (isHouseId(colours)) dress(node, colours);
    return node;
  }
  let firstEmpty: Slot | undefined;
  function slots(): void {
    const all = saves.list(); firstEmpty = all.find((s) => s.status === 'empty')?.slot;
    shown = arms; town.stage.setHouse(start, arms);
    page.replaceChildren(el('section', { class: 'kh-front' }, el('h1', { class: 'kh-logo', text: 'Knights of Brackenford' }), ...(problem ? [el('p', { class: 'kn-card kh-problem', text: problem, attrs: { role: 'alert' } })] : []), el('div', { class: 'kh-slots' }, ...all.map(card))));
  }

  function found(slot: Slot): void {
    let colours = HOUSE_IDS[dice(HOUSE_IDS.length)]!;
    const name = el('input', { attrs: { type: 'text', maxlength: String(NAME_MOST), autocomplete: 'off', spellcheck: 'false', 'aria-label': 'House name', enterkeyhint: 'done' } });
    name.value = rollName(); name.addEventListener('keydown', (e) => { if (e.key === 'Enter') name.blur(); }); name.addEventListener('input', () => check());
    let banner = rollBanner(dice);
    const wear = (): void => { shown = banner; town.stage.setHouse(colours, banner); };
    const flag = bannerPicture(3), design = designer({ colours, banner, dice, onColours: (id) => { colours = id; flag.show(colours, banner); wear(); }, onBanner: (next) => { banner = next; flag.show(colours, banner); wear(); } });
    const begin = button('Move in', () => { void wait(async () => {
      const game = newGame({ seed: dice(0x7fffffff), name: name.value.trim(), colours }, { ...banner, motto: tidyMotto(banner.motto) }), made = await saves.start(slot, saveOf(game));
      if (!made.ok) return made.message;
      leave(); play(made.house, game);
      return null;
    }); }, { kind: 'main' });
    const check = (): void => begin.block(name.value.trim() ? null : 'It needs a name');
    const form = el('section', { class: 'kn-card kh-found', attrs: { 'aria-label': 'A new house' } }, el('p', { class: 'kh-quote', text: 'So you’re the new one. Pick a name we can spell.' }),
      el('div', { class: 'kh-row' }, name, button('Another', () => { name.value = rollName(); check(); }).node), design);
    const node = el('section', { class: 'kh-founding' }, iconButton('‹', 'Back', () => { problem = ''; slots(); }), form, flag.node, thumbs([], [begin.node], true));
    page.replaceChildren(node); setBackLayer(node, slots); flag.show(colours, banner); wear(); check();
  }

  oneTapAtATime(root);
  host.append(root); slots(); raf = requestAnimationFrame(loop);
}
