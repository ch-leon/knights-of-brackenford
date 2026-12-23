// src/knights/ui/screens/lodgers.ts — who is at the gate, who lives here, and what each one is good and bad for.
// `about` is a lodger's id, and only decides who is shown first.
import { el } from '../../../ui/dom';
import { findHome, placesFor, sendOn, takeIn, type Desk, type Game, type OpenScreen } from '../../game';
import { turnOf } from '../../house';
import { LODGER_TEXT, LODGER_WORDS, type LodgerId } from '../../lodgers';
import { nameOf } from '../../village';
import { lodgerFrame } from '../haunts';
import { isCalm } from '../motion';
import { button, screen, toned } from '../parts';
import { plural } from '../words';

const FRAME_MS = 90;

export function open(desk: Desk<Game>, about?: string): OpenScreen {
  const list = el('div', { class: 'kh-lodgers' }), count = el('span'), pictures = new Map<LodgerId, HTMLCanvasElement>(), began = performance.now();
  let sure: LodgerId | null = null, main: LodgerId | null = null;

  function paint(): void {
    for (const [id, c] of pictures) {
      const from = lodgerFrame(id, performance.now() - began), g = c.getContext('2d')!;
      if (c.width !== from.width) { c.width = from.width; c.height = from.height; }
      g.clearRect(0, 0, c.width, c.height); g.drawImage(from, 0, 0);
    }
  }
  function act(done: ReturnType<typeof takeIn>, said: string): void {
    sure = null;
    if (!done.ok) { desk.say(done.message); draw(); return; }
    // Setting the game redraws this page.
    desk.set(done.game); desk.say(said);
  }
  function card(id: LodgerId, waiting: boolean, words: string): HTMLElement {
    const t = LODGER_TEXT[id], game = desk.game(), full = game.lodgers.here.length >= placesFor(game), missing = t.needs && !game.village.buildings.some((b) => b.id === t.needs);
    const picture = el('canvas', { attrs: { 'aria-hidden': 'true' } });
    pictures.set(id, picture);
    const stay = button('Let them in', () => act(takeIn(desk.game(), id), `${LODGER_WORDS.movesIn(t.short)}. Nobody tell the neighbours.`), { kind: id === main ? 'main' : 'plain' });
    if (full) stay.block('No room. Find one a home');
    return el('article', { class: 'kn-card kh-lodger' }, picture, el('div', {},
      el('h2', { text: t.name }), el('p', { class: 'kn-soft', text: words }), el('p', { text: waiting ? t.gate : t.home }),
      el('p', {}, toned('good', `${t.helps}.`)), ...(missing ? [el('p', { class: 'kn-soft', text: `You have no ${nameOf(t.needs!).toLowerCase()} yet, so that will have to wait.` })] : []), el('p', {}, toned('bad', `${t.nuisance}.`)),
      el('div', { class: 'kh-row' }, ...(waiting ? [button('Send them on', () => act(sendOn(desk.game(), id), 'They took it well, considering.')).node, stay.node]
        : [button(sure === id ? 'Sure? They will pack today' : 'Find them a home', () => { if (sure === id) act(findHome(desk.game(), id), t.leaves); else { sure = id; draw(); } }, { kind: 'careful' }).node]))));
  }
  function draw(): void {
    const { lodgers: { here, gate }, house } = desk.game(), turn = turnOf(house), first = <T extends { id: LodgerId }>(l: readonly T[]): T[] => [...l].sort((a, b) => Number(b.id === about) - Number(a.id === about));
    count.textContent = `${here.length} of ${placesFor(desk.game())} places taken`;
    pictures.clear(); main = first(gate)[0]?.id ?? null;
    list.replaceChildren(
      ...first(gate).map((l) => card(l.id, true, l.until > turn ? `At the gate. Will wait ${plural(l.until - turn, 'more week')}.` : 'At the gate, until this week ends.')),
      ...first(here).map((l) => card(l.id, false, turn === l.since ? 'Moved in this week.' : `Has lived here for ${plural(turn - l.since, 'week')}.`)),
      ...(here.length + gate.length ? [] : [el('p', { text: 'Nobody strange lives here. Apart from the knights.' })]));
    paint();
  }
  draw();
  const clock = isCalm() ? 0 : window.setInterval(paint, FRAME_MS);
  return {
    node: screen({ title: 'Strange lodgers', back: { name: 'Back to the village', go: () => desk.home() }, status: [count], body: [list] }),
    changed: draw, close: () => clearInterval(clock),
  };
}
