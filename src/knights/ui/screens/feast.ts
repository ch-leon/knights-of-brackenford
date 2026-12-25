// src/knights/ui/screens/feast.ts — a feast: what to eat, who sits beside whom, and the story of it afterwards.
import { livery, type HouseId } from '../../../art/knights/palette';
import { feastArt } from '../../../art/knights/village';
import { el } from '../../../ui/dom';
import { FEAST, MANNERS, renownFor, SPREAD_IDS, SPREAD_TEXT, SPREADS, type Beat, type Guest, type Report, type Sitting, type SpreadId } from '../../feast';
import { helps, spreadCost, asSeen, chooseFood, comesTo, feastHeld, fullName, guestList, ringBell, seat, tableNow, whyNoFeast, whyNotRing, type Desk, type Game, type OpenScreen } from '../../game';
import { BRINGS_WORDS } from '../../families';
import { knightIn } from '../../house';
import { toCanvas } from '../../joust/canvas';
import type { LodgerId } from '../../lodgers';
import type { NeighbourId } from '../../neighbours';
import { makeRecruit, type Order } from '../../people';
import { crowns, face } from '../faces';
import { lodgerFrame } from '../haunts';
import { button, change, screen, toned } from '../parts';
import { plural } from '../words';

export const FEAST_CSS = `
.kn .ft-foods { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.kn .ft-food { display: grid; grid-template-columns: minmax(0, 1fr) auto; justify-content: stretch; align-items: start; align-content: start; gap: 4px 10px; padding: 0 0 8px; text-align: left; overflow: hidden; }
.kn .ft-food > :not(canvas) { margin: 0 12px; } .kn .ft-food canvas { grid-column: 1 / -1; width: 100%; height: 46px; padding-top: 4px; object-fit: cover; image-rendering: pixelated; background: var(--kn-ink); }
.kn .ft-food .kn-label { justify-content: flex-start; font: 400 var(--kn-text-name)/1.05 var(--kn-pixel); } .kn .ft-food small { grid-column: 1 / -1; } .kn .ft-food .ft-rule { color: var(--kn-text); font-weight: 600; }
.kn .ft-why { margin-bottom: 10px; }
.kn .ft-hall { position: sticky; z-index: 1; top: -10px; margin-top: -10px; padding: 8px 0 6px; background: var(--kn-ink); }
.kn .ft-table { position: relative; display: grid; grid-template-columns: repeat(${FEAST.chairs}, minmax(0, 1fr)); }
.kn .ft-table > canvas { position: absolute; z-index: 1; top: 40px; left: 0; width: 100%; height: 52px; object-fit: cover; image-rendering: pixelated; pointer-events: none; }
.kn .ft-chair { min-width: 0; padding: 0 2px; border: 0; border-radius: 8px; background: none; color: inherit; font: inherit; display: grid; grid-template-rows: 60px 32px auto; justify-items: center; align-content: start; cursor: pointer; touch-action: manipulation; -webkit-user-select: none; user-select: none; }
.kn .ft-chair > .ft-seat { grid-row: 1; } .kn .ft-chair > .ft-card { grid-row: 3; display: grid; justify-items: center; gap: 1px; width: 100%; min-height: 34px; padding-top: 3px; font-size: var(--kn-text-small); line-height: 1.2; font-weight: 600; }
.kn .ft-chair[aria-pressed="true"] { background: var(--kn-raised); box-shadow: 0 0 0 2px var(--kn-gold); } .kn .ft-chair:focus-visible { outline: 3px solid var(--kn-text); outline-offset: -1px; }
.kn .ft-seat { display: grid; place-items: end center; width: 54px; height: 60px; } .kn .ft-seat.is-empty { width: 40px; height: 46px; border: 2px solid var(--kn-edge); border-bottom: 0; border-radius: 14px 14px 0 0; background: var(--kn-panel); }
.kn .ft-beast { display: block; width: 52px; height: 52px; object-fit: contain; object-position: bottom; image-rendering: pixelated; }
.kn .ft-says { min-height: 38px; margin-top: 4px; }
.kn .ft-guests { display: grid; grid-template-columns: repeat(auto-fill, minmax(236px, 1fr)); gap: 8px; }
.kn .ft-guest { flex-direction: row; justify-content: flex-start; gap: 10px; padding: 4px 10px 4px 4px; text-align: left; } .kn .ft-guest .ft-beast { width: 44px; height: 44px; }
.kn .ft-words { display: grid; justify-items: start; min-width: 0; } .kn .ft-guest[aria-pressed="true"] { background: none; border: 2px solid var(--kn-gold); padding: 3px 9px 3px 3px; color: var(--kn-text); }
.kn .ft-after { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 3fr); gap: 14px; align-items: start; }
.kn .ft-story { display: grid; gap: 10px; } .kn .ft-story li { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 10px; align-items: center; } .kn .ft-story .ft-beast { width: 44px; height: 44px; } .kn .ft-story .ft-plain { grid-column: 1 / -1; font-weight: 600; }
.kn .ft-sums { display: grid; gap: 6px; } .kn .ft-sums .ft-close { margin-top: 6px; }
/* On a short screen the table would cover its own guests, so it scrolls away with them. */
@media (max-height: 350px) { .kn .ft-hall { position: static; } }
@media (max-width: 640px) { .kn .ft-after { grid-template-columns: minmax(0, 1fr); } .kn .ft-guests { grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); } }
`;
const STYLE_ID = 'kn-feast-styles';

/** The neighbours have never had portraits. Each gets one from the same dice as everybody else, and keeps it. */
const LORD_FACES: Readonly<Record<NeighbourId, readonly [seed: number, order: Order]>> = {
  soup: [147, 'Cleric'], hedge: [1108, 'Archer'], cows: [2114, 'Squire'], noon: [3153, 'Paladin'], bills: [4118, 'Templar'], moon: [5134, 'Cleric'], blunt: [6136, 'Berserker'],
};
const lordly = new Map<string, ReturnType<typeof makeRecruit>>();
function likenessOf([seed, order]: readonly [number, Order]): ReturnType<typeof makeRecruit> {
  const key = `${seed}/${order}`, known = lordly.get(key) ?? makeRecruit(seed, { order });
  lordly.set(key, known);
  return known;
}
const LIEGE: { face: readonly [number, Order]; house: HouseId } = { face: [7170, 'Commander'], house: 'royal-guard' };

/** Whoever this is, or nothing if they have left since. */
function pictureOf(game: Game, id: string, size: number): HTMLElement | null {
  const [kind, who = ''] = id.split(':');
  if (kind === 'knight') { const k = knightIn(game.house, who); return k ? face(asSeen(game, k), game.house.colours, size) : null; }
  if (kind === 'lord') { const n = game.neighbours.neighbours.find((o) => o.who === who); return n ? face(likenessOf(LORD_FACES[n.who]), n.house, size) : null; }
  if (kind === 'liege') return face(likenessOf(LIEGE.face), LIEGE.house, size);
  const from = lodgerFrame(who as LodgerId, 0), c = el('canvas', { class: 'ft-beast', attrs: { width: String(from.width), height: String(from.height), 'aria-hidden': 'true' } });
  c.getContext('2d')!.drawImage(from, 0, 0);
  return c;
}
const capital = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
const MOODS = { good: ['Happy', 'Merry'], bad: ['Cross', 'Livid'] } as const;
const moodOf = ({ points: n }: Sitting): HTMLElement => (n ? toned(n > 0 ? 'good' : 'bad', MOODS[n > 0 ? 'good' : 'bad'][Math.abs(n) > 1 ? 1 : 0]) : el('span', { class: 'kn-soft', text: 'Fine' }));
const tasteOf = (g: Guest): string => `${MANNERS[g.manner].name}. Likes ${g.likes}, can’t stand ${g.dislikes}.`;

/** Why their evening is going as it is: "Beside Torra, who is loud." */
function whyWords({ guest, reasons, points }: Sitting): string {
  // A friend can still be a trial to sit beside, and that is one thing to say about them, not two.
  const both = (id: string): Sitting['reasons'][number] | undefined => { const own = reasons.filter((r) => r.other.id === id); return own.length > 1 ? own.find((r) => r.why === 'likes' || r.why === 'dislikes') : undefined; };
  const parts = reasons.filter((r) => both(r.other.id) !== r).map((r) => { const more = both(r.other.id); return `${say(r)}${more ? `, who is otherwise ${more.why === 'likes' ? 'just their sort' : 'not their sort'}` : ''}`; });
  return `${capital(guest.name)} is ${parts.length ? parts.join(', and ') : 'having a perfectly ordinary time'}${reasons.length && !points ? '. It evens out' : ''}.`;
}
const say = ({ other, why }: Sitting['reasons'][number]): string => (why === 'likes' ? `enjoying ${other.name}` : why === 'dislikes' ? `stuck with ${other.name}` : why === 'friends' ? `beside a friend, ${other.name}`
  : why === 'rivals' ? `trying to outdo ${other.name}` : `Not Speaking to ${other.name}`);
/** What this food changes about who comes. */
function ruleOf(id: SpreadId): string {
  const s = SPREADS[id];
  return s.sweetens ? 'Everybody will come, and nobody can stay as cross.' : s.liege ? 'Your liege will come for this.' : s.feuding ? 'Even neighbours who are feuding with you will come.' : 'For your own, and neighbours on speaking terms.';
}

export function open(desk: Desk<Game>): OpenScreen {
  if (!document.getElementById(STYLE_ID)) document.head.append(el('style', { text: FEAST_CSS, attrs: { id: STYLE_ID } }));
  const node = el('div', { attrs: { style: 'display:contents' } }), colours = livery(desk.game().house.colours), back = { name: 'Back to the village', go: () => desk.home() };
  let chosen: number | null = null, page = '';
  const art = (id: SpreadId): HTMLCanvasElement => { const c = toCanvas(feastArt(id, colours)); c.setAttribute('aria-hidden', 'true'); return c; };

  /** The same page keeps its place as it is drawn again, and so does whatever had the focus. */
  function put(name: string, next: HTMLElement): void {
    const old = node.querySelector('.kn-body'), at = page === name ? old?.scrollTop ?? 0 : 0, key = page === name ? (document.activeElement as HTMLElement | null)?.dataset['key'] : undefined;
    page = name; node.replaceChildren(next);
    const body = next.querySelector<HTMLElement>('.kn-body')!;
    body.scrollTop = at;
    if (key) next.querySelector<HTMLElement>(`[data-key="${key}"]`)?.focus({ preventScroll: true }); else if (old) body.focus({ preventScroll: true });
  }

  // ── What to eat ──────────────────────────────────────────────────────────
  function foods(game: Game): void {
    const why = whyNoFeast(game);
    const cards = SPREAD_IDS.map((id) => {
      const { name, about } = SPREAD_TEXT[id], short = spreadCost(game, id) - game.house.crowns, no = why !== null || short > 0;
      return el('button', { class: 'kn-btn kn-plain ft-food', attrs: { type: 'button', 'data-key': id, ...(no ? { 'aria-disabled': 'true' } : {}) }, onClick: () => { if (!no) { chosen = null; desk.set(chooseFood(desk.game(), id)); } } },
        art(id), el('span', { class: 'kn-label', text: name }), crowns(spreadCost(game, id)), el('small', { text: about }),
        el('small', { class: 'ft-rule', text: `${ruleOf(id)} Up to ${SPREADS[id].renown} renown.${short > 0 && !why ? ` You are ${short} crowns short.` : ''}` }));
    });
    put('food', screen({ title: 'What shall we eat?', back, status: [crowns(game.house.crowns)], body: [
      el('p', { class: 'ft-why' }, why ? toned('bad', why) : helps(game, 'mossop') ? toned('good', BRINGS_WORDS.mossopFeast) : 'Once a season. You pay when you ring the bell, not before.'), el('div', { class: 'ft-foods' }, ...cards)] }));
  }

  // ── Who sits where ───────────────────────────────────────────────────────
  function tapChair(i: number): void {
    const game = desk.game(), { seats } = tableNow(game);
    // Two chairs in a row swap over, if there is anybody in the first.
    if (chosen !== null && chosen !== i && seats[chosen]) { const who = seats[chosen]!.id; chosen = null; desk.set(seat(game, i, who)); return; }
    chosen = chosen === i ? null : i; draw();
  }
  function tapGuest(id: string): void {
    const game = desk.game(), { seats } = tableNow(game), at = seats.findIndex((g) => g?.id === id);
    if (at >= 0) { chosen = chosen === at ? null : at; draw(); return; }
    const to = chosen ?? seats.findIndex((g) => !g);
    if (to < 0) { desk.say('Every chair is taken. Tap one first, and they will swap in.'); return; }
    chosen = null; desk.set(seat(game, to, id));
  }
  function says({ seats, sat, changes: { mended, friends, quarrel } }: ReturnType<typeof tableNow>, spread: SpreadId): HTMLElement[] {
    const who = chosen === null ? null : seats[chosen], s = who && sat.find((o) => o.guest === who);
    if (s) { const c = comesTo(s); return [el('p', {}, el('b', { text: `${fullName(s.guest)}. ` }), tasteOf(s.guest)), el('p', { class: 'kn-soft', text: `${whyWords(s)}${c ? ` ${c}.` : ''}${s.guest.peace ? ' Good at making people make up.' : ''}` })]; }
    if (chosen !== null) return [el('p', { text: 'Who sits here? Tap a guest below.' }), el('p', { class: 'kn-soft', text: 'An empty chair is a good way to keep two people apart.' })];
    if (!sat.length) return [el('p', { text: 'Everybody likes one sort of person and can’t stand another. They only notice whoever is right beside them.' }), el('p', { class: 'kn-soft', text: 'Tap a guest and they sit down. Tap two chairs to swap them.' })];
    const happy = sat.filter((o) => o.points > 0).length, cross = sat.filter((o) => o.points < 0).length, news = [
      ...mended.map(({ a, b, by }) => toned('good', `${capital(by.name)} will get ${a.name} and ${b.name} talking.`)), ...(friends ? [toned('good', `${friends[0].name} and ${friends[1].name} may leave as friends.`)] : []), ...(quarrel ? [toned('bad', `${quarrel[0].name} and ${quarrel[1].name} are going to fall out.`)] : [])];
    return [el('p', { text: `${happy} happy, ${cross} cross. Worth ${renownFor(sat, spread)} renown.` }), el('p', { class: 'kh-row' }, ...(news.length ? news : [el('span', { class: 'kn-soft', text: 'Tap anybody to see what they make of their neighbours.' })]))];
  }
  function table(game: Game, spread: SpreadId): void {
    const now = tableNow(game), { seats, sat } = now;
    const chairs = seats.map((g, i) => {
      const s = sat.find((o) => o.guest === g), name = g ? capital(g.name) : 'Empty';
      return el('button', { class: 'ft-chair', attrs: { type: 'button', 'data-key': `chair-${i}`, 'aria-pressed': String(chosen === i), 'aria-label': `Chair ${i + 1}: ${name}${s ? `, ${moodOf(s).textContent}` : ''}` }, onClick: () => tapChair(i) },
        g ? el('span', { class: 'ft-seat' }, pictureOf(game, g.id, 54) ?? '') : el('span', { class: 'ft-seat is-empty' }), el('span', { class: 'ft-card' }, el('span', { class: g ? '' : 'kn-soft', text: name }), ...(s ? [moodOf(s)] : [])));
    });
    const list = guestList(game, spread), guests = [...list.filter((g) => !g.why), ...list.filter((g) => g.why)].map(({ guest: g, why }) => {
      const at = seats.some((o) => o?.id === g.id);
      return el('button', { class: 'kn-btn kn-plain ft-guest', attrs: { type: 'button', 'data-key': g.id, 'aria-pressed': String(at), ...(why ? { 'aria-disabled': 'true' } : {}) }, onClick: () => { if (!why) tapGuest(g.id); } },
        pictureOf(game, g.id, 44) ?? '', el('span', { class: 'ft-words' }, el('span', { text: capital(g.name) }), el('small', { text: why ? `${why}.` : tasteOf(g) }), ...(g.peace && !why ? [el('small', { text: 'Peacemaker' })] : [])));
    });
    const empty = chosen !== null && seats[chosen] ? button('Leave it empty', () => { const i = chosen!; chosen = null; desk.set(seat(desk.game(), i, null)); }) : null;
    const bell = button('Ring the bell', ring, { kind: 'main', note: `${spreadCost(game, spread)} crowns` });
    bell.block(whyNotRing(game));
    put('table', screen({
      title: SPREAD_TEXT[spread].name, back, status: [crowns(game.house.crowns)],
      body: [el('div', { class: 'ft-hall' }, el('div', { class: 'ft-table', attrs: { role: 'group', 'aria-label': 'The table' } }, art(spread), ...chairs), el('div', { class: 'ft-says', attrs: { role: 'status' } }, ...says(now, spread))),
        el('div', { class: 'ft-guests', attrs: { role: 'group', 'aria-label': 'Who could come' } }, ...guests)],
      left: [button('Change the food', () => { chosen = null; desk.set(chooseFood(desk.game(), null)); }).node, ...(empty ? [empty.node] : [])], right: [bell.node],
    }));
  }
  function ring(): void {
    const old = desk.game(), done = ringBell(old);
    if (!done.ok) { desk.say(done.message); return; }
    chosen = null; desk.set(done.game);
    // Not saved, not eaten.
    if (!desk.saveNow()) desk.set(old);
  }

  // ── Afterwards ───────────────────────────────────────────────────────────
  function after(game: Game, r: Report): void {
    const row = ({ guest, text, tone, came }: Beat): HTMLElement => guest === null ? el('li', {}, el('p', { class: 'ft-plain', text }))
      : el('li', {}, pictureOf(game, guest, 44) ?? el('span'), el('div', {}, el('p', { text }), ...(came ? [tone ? toned(tone, came) : el('span', { text: came })] : [])));
    put('after', screen({
      title: 'The feast', back, status: [crowns(game.house.crowns)],
      body: [el('div', { class: 'ft-after' }, el('ul', { class: 'kn-card kn-paper ft-story' }, ...r.beats.map(row)),
        el('div', { class: 'kn-card ft-sums' }, el('h2', { text: SPREAD_TEXT[r.spread].name }), el('p', { text: `Week ${r.week}. ${plural(r.seated, 'guest')}.` }), ...(r.happy ? [el('p', {}, toned('good', `${r.happy} happy`))] : []), ...(r.cross ? [el('p', {}, toned('bad', `${r.cross} cross`))] : []), el('p', {}, change(r.renown, 'renown')),
          el('small', { class: 'ft-close', text: 'You can hold another next season.' })))],
      right: [button('Back to the village', () => desk.home(), { kind: 'main' }).node],
    }));
  }

  function draw(): void {
    const game = desk.game(), held = feastHeld(game), { spread } = game.feast;
    if (held) after(game, held); else if (spread && !whyNoFeast(game)) table(game, spread); else foods(game);
  }
  draw();
  return { node, changed: draw };
}
