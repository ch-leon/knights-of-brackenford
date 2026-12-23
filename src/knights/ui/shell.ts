// src/knights/ui/shell.ts — a house while it is being played. The village is always there underneath; every
// other screen comes up over it. This is the Desk that screens talk to (src/knights/game/system.ts).
import { el } from '../../ui/dom';
import { setBackLayer } from '../../ui/back';
import { ROTATE_ON_CLASS } from '../../ui/orientation';
import { hear, LINES, nextWeek, saveOf, SCREENS, type Desk, type Game, type LineId, type OpenScreen } from '../game';
import { makeRecruit } from '../people';
import { startAutosave, type OpenHouse } from '../save';
import { face } from './faces';
import { oneTapAtATime } from './oneTap';
import { button } from './parts';
import { openVillage } from './screens/village';

/** The steward's face: an old hand from the same dice as everybody else's. */
const GRUDGE = makeRecruit(4021, { order: 'Commander' });
/** A line stays up at least this long, so the tap that brought it doesn't take it away. */
const HEARD_MS = 900, SAY_MS = 4200;

export function openGame(host: HTMLElement, saved: OpenHouse, first: Game, left: () => void): void {
  let game = first, up: { id: string; view: OpenScreen } | null = null, asked = 0, closed = false, leaving = false, raf = 0, last = performance.now(), saying = 0, heardAt = 0;
  const over = el('div', { class: 'kh-over' }), said = el('div', { class: 'kh-say', attrs: { role: 'status', 'aria-live': 'polite' } });
  const steward = el('div', { class: 'kn kh-steward', attrs: { role: 'status', 'aria-live': 'polite' } });
  const trouble = el('div', { class: 'kn kh-trouble', attrs: { role: 'alert' } });
  trouble.hidden = true;
  const out = button('Close without saving', () => close()).node;
  /** Opening a page or starting a week is staying: the way out without saving goes, until they ask to leave again. */
  const stay = (): void => { leaving = false; out.remove(); };
  const autosave = startAutosave(saved, () => saveOf(game), (problem) => {
    console.error('House not saved:', problem.reason, problem.detail ?? '');
    const again = problem.reason === 'changed' || problem.reason === 'closed';
    trouble.replaceChildren(el('span', { text: problem.message }), again ? button('Open it again', () => location.reload()).node : button('Try again', () => { desk.saveNow(); }).node,
      // They asked to go and couldn't. Nobody is kept in a house because their phone is full.
      ...(leaving && !again ? [out] : []));
    trouble.hidden = false;
  }, undefined, () => { trouble.hidden = true; leaving = false; });

  /** Shut the house as it was last saved. */
  function close(): void {
    if (closed) return;
    closed = true; asked++; drop(); autosave.stop(); saved.close(); clearTimeout(saying); room?.disconnect();
    cancelAnimationFrame(raf); removeEventListener('pointerdown', heard, true); removeEventListener('keydown', heard, true); root.remove(); left();
  }
  function drop(): void { const was = up; up = null; over.replaceChildren(); was?.view.close?.(); }
  /** What the steward said about one page is no use on the next. */
  const hush = (): void => steward.classList.remove('is-on');
  const desk: Desk<Game> = {
    game: () => game,
    set(next) { if (next === game) return; game = next; autosave.changed(); village.changed(); up?.view.changed?.(); },
    keep(next) { game = next; },
    saveNow() { return autosave.now().ok; },
    go(id, about) {
      stay();
      const def = SCREENS.find((s) => s.id === id), turn = ++asked;
      if (!def) throw new Error(`No screen called ${id}`);
      void def.load().then((file) => {
        // Another tap got there first, or the house has been closed.
        if (turn !== asked || closed) return;
        drop(); hush();
        const view = file.open(desk, about);
        // It may have sent us straight on somewhere else as it opened.
        if (turn !== asked) { view.close?.(); return; }
        if (def.hello) desk.tell(def.hello);
        // What was said in the village would cover the top of the page.
        said.classList.remove('is-on');
        up = { id, view }; over.replaceChildren(view.node); village.cover(true);
        setBackLayer(view.node, () => desk.home());
        view.node.querySelector<HTMLElement>('.kn-body')?.focus({ preventScroll: true });
      }).catch((error: unknown) => { console.error(error); if (!closed) { desk.home(); desk.say('That page wouldn’t open. Try it again.'); } });
    },
    home() { asked++; drop(); hush(); village.cover(false); village.changed(); },
    // The village is covered at once: the paper takes a moment to load, and a second tap would turn another week.
    nextWeek() { stay(); desk.set(nextWeek(game)); desk.saveNow(); village.cover(true); desk.go('crier'); },
    say(text) { said.textContent = text; said.classList.add('is-on'); clearTimeout(saying); saying = window.setTimeout(() => said.classList.remove('is-on'), SAY_MS); },
    tell(line) {
      if (!(line in LINES)) throw new Error(`The steward has no line called ${line}`);
      const heard = hear(game, line as LineId);
      if (!heard) return;
      desk.keep(heard.game); autosave.changed();
      steward.replaceChildren(face(GRUDGE, game.house.colours, 40), el('p', { text: heard.text })); steward.classList.add('is-on'); heardAt = performance.now();
    },
    // Closing before it is saved would lose whatever the last save missed. A save that fails says so itself.
    leave() { if (closed) return; leaving = true; if (desk.saveNow()) close(); },
  };
  // The steward's line goes at the next tap, wherever it lands, and never takes the tap for itself.
  const heard = (): void => { if (performance.now() - heardAt > HEARD_MS) hush(); };
  addEventListener('pointerdown', heard, true); addEventListener('keydown', heard, true);

  const village = openVillage(desk), root = el('main', { class: 'kn kh', attrs: { 'aria-label': game.house.name } }, village.node, over, said, steward, trouble);
  oneTapAtATime(root);
  // The message about saving has a strip of its own along the foot, and everything else makes room for it.
  const room = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
    root.style.setProperty('--kh-trouble', `${trouble.offsetHeight}px`);
    // The contests lay their pictures out again when the window changes size.
    dispatchEvent(new Event('resize'));
  });
  room?.observe(trouble);
  setBackLayer(root, () => desk.leave());
  host.append(root);
  const loop = (now: number): void => {
    if (closed) return;
    raf = requestAnimationFrame(loop);
    // Nothing moves in the village while another page, or the card for a phone held upright, is over it.
    const passed = Math.min(250, Math.max(0, now - last)); last = now;
    if (!up && !document.documentElement.classList.contains(ROTATE_ON_CLASS)) village.frame(passed);
  };
  raf = requestAnimationFrame(loop);
  desk.tell('village');
}
