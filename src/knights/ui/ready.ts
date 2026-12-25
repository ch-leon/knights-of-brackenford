// src/knights/ui/ready.ts — getting ready: what each rider takes to an event, with what the others are expected to bring beside it.
// What can be chosen and why not is worked out in src/knights/game/ready.ts. This shows it and says what was tapped.
import { dressed as livery, figureFrame, gearArt, HOUSES, type Figure, type HouseId } from '../../art/knights';
import { SLOTS, type Slot } from '../../match/joust';
import { el } from '../../ui/dom';
import { kitWords } from '../armoury';
import { asDressed, choicesFor, dressPlaces, getReady, gotSince, horseWarnings, lastSeen, putOn, SCREENS, tipFor, unready, type Asked, type Choice, type Desk, type Game, type Place, type Rider } from '../game';
import { BRINGS_WORDS } from '../families';
import { knightIn, turnOf } from '../house';
import { gotText } from '../houses';
import { toCanvas } from '../joust/canvas';
import { isPassing, textOf, type Offer } from '../tourney';
import { face } from './faces';
import { mark } from './marks';
import { button, iconButton, screen, toned } from './parts';
import { READY_CSS } from './readyStyle';
import { plural } from './words';

export interface ReadyOpts {
  desk: Desk<Game>;
  offer: Offer;
  /** Who is going, in the order they were picked. */
  ids: readonly string[];
  /** Who else will be there. */
  others: readonly Rider[];
  /** What anybody has been told so far. */
  asked: Asked;
  onAsked(asked: Asked): void;
  onBack(): void;
  onRide(): void;
}

const PLACES: Readonly<Record<Place, { name: string; ask: string }>> = {
  horse: { name: 'Horse', ask: 'Which horse?' }, armour: { name: 'Armour', ask: 'Which armour?' }, shield: { name: 'Shield', ask: 'Which shield?' },
  lance: { name: 'Lances', ask: 'Which lances?' }, saddle: { name: 'Saddle', ask: 'Which saddle?' }, treasure: { name: 'For luck', ask: 'Something odd, for luck?' }, spare: { name: 'Spare', ask: 'One spare thing, to swap between jousts' },
};
const pictures = new Map<string, HTMLCanvasElement>();
/** A thing on its own, in the house's colours. */
function picture({ slot, kind, coat, find, step }: Choice, house: HouseId, { emblem, pattern }: Figure['look']): HTMLElement {
  if (!kind) return el('span', { class: 'kh-thing', attrs: { 'aria-hidden': 'true' } });
  const what = coat ?? find ?? kind, key = `${slot} ${what} ${step} ${house} ${emblem} ${pattern ?? ''}`, from = pictures.get(key) ?? toCanvas(gearArt(slot, what, step, livery(house, pattern), emblem));
  pictures.set(key, from);
  const copy = from.cloneNode() as HTMLCanvasElement;
  copy.getContext('2d')!.drawImage(from, 0, 0);
  return el('span', { class: 'kh-thing', attrs: { 'aria-hidden': 'true' } }, copy);
}

export function readyPage({ desk, offer, ids, others, asked: before, onAsked, onBack, onRide }: ReadyOpts): HTMLElement {
  const game = desk.game(), { colours } = game.house, places = dressPlaces(game, offer);
  /** With the house's own badge and pattern on. */
  const drawn = (c: Choice): HTMLElement => picture(c, colours, asDressed(game, offer, ids, {}, ids[0]!).look);
  let asked = before, rider = ids[0]!, place: Place | null = null;
  const choices = (id: string, at: Place): Choice[] => choicesFor(game, offer, ids, asked, id, at);
  const nameOf = (id: string): string => knightIn(game.house, id)?.name ?? '';

  const main = el('div', { class: 'kh-dressing' }), said = el('p', { class: 'kn-soft', attrs: { role: 'status' } }), risks = el('div', { class: 'kh-weary', attrs: { role: 'status' } });
  const tell = (next: Asked): void => { asked = next; onAsked(next); };
  /** Every risk to a horse, whoever is on show, because the button to ride is on this page. */
  const warn = (): void => risks.replaceChildren(...horseWarnings(game, offer, ids, asked).filter((n) => n.tone === 'bad').map((n) => toned('bad', n.text)));
  const show = (focus?: string): void => { warn(); main.replaceChildren(...(place ? options(place) : wardrobe())); if (focus) main.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true }); };

  /** One rider, and everything they have on. */
  function wardrobe(): HTMLElement[] {
    const missing = unready(game, offer, ids, asked, rider), knight = knightIn(game.house, rider)!, art = toCanvas(figureFrame(asDressed(game, offer, ids, asked, rider), { house: colours, state: 'idle', frame: 0, mode: 'mounted' }));
    const tabs = ids.length < 2 ? [] : [el('div', { class: 'kn-picker kh-riders', attrs: { role: 'group', 'aria-label': 'Who to dress' } }, ...ids.map((id) => el('button', { class: 'kn-btn kn-plain', attrs: { type: 'button', 'aria-pressed': String(id === rider), 'data-rider': id }, onClick: () => { rider = id; show(`[data-rider="${id}"]`); } }, el('span', { class: 'kn-label' }, mark('chosen'), nameOf(id)))))];
    return [...tabs, el('div', { class: 'kh-wardrobe' },
      el('div', { class: 'kh-mounted', attrs: { role: 'img', 'aria-label': `${knight.name}, dressed and mounted` } }, art),
      el('div', { class: 'kh-slots-worn', attrs: { role: 'group', 'aria-label': `What ${knight.name} takes` } }, ...places.map((at) => {
        const on = choices(rider, at).find((c) => c.chosen), why = missing[at];
        return el('button', { class: 'kn-btn kn-plain kh-worn', attrs: { type: 'button', 'data-place': at }, onClick: () => { place = at; show('.kh-options-head .kn-btn'); } },
          on ? drawn(on) : el('span', { class: 'kh-thing', attrs: { 'aria-hidden': 'true' } }), el('span', { class: 'kh-pick-words' }, el('small', { text: PLACES[at].name }), el('b', { text: on?.name ?? 'Nothing packed' }), ...(why ? [toned('bad', why)] : [])));
      })))];
  }

  /** Everything that could go there. */
  function options(at: Place): HTMLElement[] {
    const back = (): void => { place = null; show(`[data-place="${at}"]`); }, all = choices(rider, at), chosen = all.find((c) => c.chosen);
    const pick = (what: Choice | null): void => { tell(putOn(game, offer, ids, asked, rider, at, what)); said.textContent = what ? `${nameOf(rider)}: ${what.name}.` : ''; back(); };
    const card = (c: Choice): HTMLElement => el('button', { class: 'kn-btn kn-plain kh-choice', attrs: { type: 'button', 'aria-pressed': String(c.chosen), ...(c.why ? { 'aria-disabled': 'true' } : {}) }, onClick: () => { if (!c.why) pick(c); } },
      drawn(c), el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label' }, mark(c.why ? 'locked' : 'chosen'), c.name), ...(c.why ? [el('small', { text: c.why })] : []), el('small', { text: c.about }), ...c.notes.map((n) => (n.tone ? toned(n.tone, n.text) : el('small', { text: n.text })))));
    const grid = (cards: readonly Choice[]): HTMLElement => el('div', { class: 'kh-choices' }, ...cards.map(card));
    const slots: readonly Slot[] = SLOTS.filter((s) => all.some((c) => c.slot === s));
    return [el('div', { class: 'kh-options-head' }, iconButton('‹', `Back to ${nameOf(rider)}`, back), el('h2', { text: PLACES[at].ask }), ...(at === 'spare' && chosen ? [button('Pack nothing', () => pick(null)).node] : [])),
      ...(at === 'spare' ? slots.flatMap((s) => [el('h3', { text: PLACES[s].name }), grid(all.filter((c) => c.slot === s))]) : [grid(all)])];
  }

  /** What there is to answer. */
  function expected(r: Rider): HTMLElement {
    const tip = tipFor(game, offer);
    if (tip?.id === r.id) return el('li', {}, face(r, r.house, 40), el('div', {}, el('b', { text: r.name }), el('span', { text: `${kitWords(tip.kit)}.` }), toned('good', `${BRINGS_WORDS.finchOf(r.name)}.`), ...(tip.habit ? [el('small', { text: tip.habit })] : [])));
    const known = isPassing(r) ? null : lastSeen(game, r.id), since = known?.from === 'seen' ? gotText(gotSince(game, r.id, turnOf(game.house) - known.ago).slice(-3), `New at ${HOUSES[r.house].name} since`) : null;
    return el('li', {}, face(r, r.house, 40), el('div', {}, el('b', { text: r.name }), ...(known ? [el('span', { text: `${kitWords(known.kit)}.` }), el('small', { text: known.from === 'seen' ? `At ${lower(known.at)}, ${known.ago ? `${plural(known.ago, 'week')} ago` : 'this week'}` : `Not seen yet, but ${known.lord} likes these` }), ...(since ? [el('small', { class: 'kh-since', text: since })] : [])] : [el('small', { text: 'Nobody can say what they’ll bring' })])));
  }
  const alone = others.length === 1, them = el('section', { class: 'kh-expected' }, el('h2', { text: alone ? 'What they wore last time' : 'What the others wore last time' }), el('ul', {}, ...others.map(expected)));

  const squire = button('Get them ready', () => {
    // From what they usually wear, not from whatever has been tried on since.
    const next = getReady(game, offer, ids);
    tell(next); place = null; said.textContent = Object.keys(next).length ? 'Ready. Nothing clever, but nothing silly.' : 'They were as ready as they get.'; show();
  }, { note: 'The squire chooses' });
  const shop = SCREENS.some((s) => s.id === 'armoury') ? [button('The armoury', () => desk.go('armoury')).node] : [];
  show();
  return screen({
    title: `Ready for ${lower(textOf(offer).title)}`, back: { name: 'Back to who rides', go: onBack },
    body: [el('style', { text: READY_CSS }), el('div', { class: 'kh-getting-ready' }, main, them)],
    left: [squire.node, ...shop, el('div', {}, risks, said)], right: [button('Ride', onRide, { kind: 'main' }).node],
  });
}
/** "The Pig Fair" in the middle of a sentence. */
const lower = (s: string): string => s.replace(/^(The|A|An) /, (w) => w.toLowerCase());
