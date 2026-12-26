// src/knights/popinjay/screen.ts — the Popinjay as a screen: one parrot, six archers, and a stand to
// choose each time it comes round to yours.
//
// Like the joust's, it never shoots an arrow itself. Each call goes to `onCall`, which shoots it, saves
// it and hands back the contest at your next turn or its end. Only then does the film play: your arrow,
// then everybody's until it is you again. So no call can be taken back by reloading.
import { withReaction } from '../../art/knights/reaction';
import { HOUSES, type Figure } from '../../art/knights';
import { el } from '../../ui/dom';
import { ARCHERY_TUNING as T, feathersLeft, feathersTaken, nextTurn, POPINJAY_TEXT, STAND_INFO, STANDS, WINDS, type Popinjay, type Shot, type Stand, type Turn } from '../archery';
import { css } from '../joust/backdrop';
import { likeness } from '../joust/hud';
import { SPEEDS, type Speed } from '../joust/screen';
import { button, ensureHouseStyles, isCalm } from '../ui';
import { filmOf, type Film } from './film';
import { PopinjayScene } from './scene';
import { POPINJAY_CSS } from './style';

/** Choosing a stand, watching arrows, or reading how it ended. */
export type PopinjayPhase = 'call' | 'film' | 'over';

export interface PopinjayScreenOptions {
  /** The contest, at your knight's turn: fresh, or picked up part way. */
  game: Popinjay;
  /** Which archer is the player's. */
  me: string;
  /** What everybody looks like, by id: a named knight, a hired one or a rival will all do. */
  figures: Readonly<Record<string, Figure>>;
  /** Small print, such as "Week 3". */
  occasion?: string;
  /** The player has chosen. Shoot it, save it, and return the contest at their next turn or its end. Null if it could not be saved: they are asked again. */
  onCall(stand: Stand, game: Popinjay): Popinjay | null;
  /** What can be done once it is over. The last one is the main button. */
  endings: readonly { label: string; act(game: Popinjay): void }[];
  speed?: Speed;
  onSpeed?(speed: Speed): void;
  /** Extra buttons either end of the top bar. */
  tools?: { start?: readonly Node[]; end?: readonly Node[] };
}
export interface PopinjayScreen {
  root: HTMLElement;
  game(): Popinjay;
  phase(): PopinjayPhase;
  close(): void;
}

const PLACES = ['', '1st', '2nd', '3rd', '4th', '5th', '6th'];
const feathers = (n: number): string => (n === 1 ? '1 feather' : `${n} feathers`);
const percent = (v: number): string => `${Math.round(v * 100)}%`;

/** What a stand's button says: the honest chance, and what a hit would leave for whoever is next. */
export function standNote(turn: Pick<Turn, 'left' | 'chances'>, stand: Stand): { text: string; wins: boolean } {
  const { feathers: off } = T.stands[stand], chance = percent(turn.chances[stand]), wins = off >= turn.left;
  return { wins, text: wins ? `${chance} to win it` : `${chance} to hit, leaves ${turn.left - off}` };
}

/** The contest `onCall` gave back, checked: the same one, with the player's arrow next. */
function shot(before: Popinjay, me: string, stand: Stand, after: Popinjay): Popinjay {
  const mine = after.shots[before.shots.length];
  if (after.seed !== before.seed || mine?.archer !== me || mine.stand !== stand) throw new Error('onCall must shoot exactly the arrow that was called');
  if (!after.verdict && nextTurn(after)!.archer.id !== me) throw new Error("onCall must carry on to the player's next turn");
  return after;
}

export function openPopinjay(host: HTMLElement, o: PopinjayScreenOptions): PopinjayScreen {
  const { me } = o, calm = isCalm();
  if (o.game.verdict) throw new Error('This contest is over: there is nothing left to shoot');
  if (nextTurn(o.game)!.archer.id !== me) throw new Error("Open the Popinjay at the player's turn");
  const houses = Object.fromEntries(o.game.archers.map((a) => [a.id, a.house])), names = Object.fromEntries(o.game.archers.map((a) => [a.id, a.name]));
  for (const id in names) if (!o.figures[id]) throw new Error(`Nobody knows what ${names[id]} looks like`);

  // Opened before the player has shot, it shows the arrows that came first. Picked up later, it doesn't repeat them.
  let game = o.game, settled = game.shots.some((s) => s.archer === me) ? game.shots.length : 0, film: Film | null = null, t = 0;
  let phase: PopinjayPhase = 'call', speed: Speed = o.speed ?? 1, last = performance.now(), raf = 0, closed = false, wantsSize = true, said = '';

  // ── Top: six plates in the order they shoot ──────────────────────────────
  // The stage and the plates share this screen's copy, never the caller's cast.
  const figures = { ...o.figures };
  const plates = game.archers.map(({ id, name, house }) => {
    const face = el('span', { class: 'pj-face' }, likeness(figures[id]!, house));
    const took = el('span', { class: 'pj-took' }), node = el('li', { class: `pj-plate${id === me ? ' is-mine' : ''}` }, face, el('span', { class: 'pj-who' }, el('b', { text: name }), took));
    node.style.setProperty('--cloth', css(HOUSES[house].cloth)); node.style.setProperty('--trim', css(HOUSES[house].trim));
    return { id, node, took, face, house };
  });
  const pace = el('button', { class: 'kn-btn kn-plain kn-icon', attrs: { type: 'button' }, onClick: () => { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!; o.onSpeed?.(speed); showPace(); } });
  const showPace = (): void => { pace.textContent = `${speed}×`; pace.setAttribute('aria-label', `Speed ${speed} times. Tap to change.`); };
  const top = el('header', { class: 'pj-top' }, ...(o.tools?.start ?? []), el('ol', { class: 'pj-plates', attrs: { 'aria-label': 'The archers, in the order they shoot' } }, ...plates.map((p) => p.node)), pace, ...(o.tools?.end ?? []));

  // ── The caller, with what is left and the wind either side ───────────────
  const leftOn = el('b'), breeze = el('b'), caller = el('p', { class: 'pj-caller', attrs: { 'aria-live': 'polite' } });
  const line = el('div', { class: 'pj-line' }, el('div', { class: 'pj-tag' }, leftOn, 'on the parrot'), caller, el('div', { class: 'pj-tag' }, breeze, o.occasion ? `Wind · ${o.occasion}` : 'Wind'));

  const dock = el('footer', { class: 'pj-dock' }), room = el('div', { class: 'pj-room' }), canvas = el('canvas', { attrs: { role: 'img' } }), stage = el('div', { class: 'pj-stage' }, canvas);
  const root = el('main', { class: 'kn pj', attrs: { 'aria-label': 'The Popinjay' } }, stage, top, line, room, dock), style = el('style', { text: POPINJAY_CSS });
  const scene = new PopinjayScene(canvas, calm, me, figures, houses);

  // ── What happens ─────────────────────────────────────────────────────────
  const at = (): Popinjay => ({ ...game, shots: game.shots.slice(0, settled), verdict: settled < game.shots.length ? null : game.verdict });
  function roll(): void {
    const next = game.shots[settled];
    t = 0; film = next ? filmOf(next, settled, calm) : null;
    phase = film ? 'film' : game.verdict ? 'over' : 'call';
    showDock();
  }
  function call(stand: Stand): void {
    if (phase !== 'call') return;
    const after = o.onCall(stand, game);
    // Whoever was asked may have closed the screen.
    if (!after || closed) return;
    game = shot(game, me, stand, after); roll();
  }
  /** Past everyone else's arrows, to the player's next turn or the end. */
  function skip(): void { if (phase !== 'film') return; settled = game.shots.length; roll(); }

  function showDock(): void {
    const had = dock.contains(document.activeElement);
    if (phase === 'call') {
      const turn = nextTurn(game)!, after = game.archers[(game.shots.length + 1) % game.archers.length]!;
      dock.replaceChildren(
        el('p', { class: 'pj-prompt' }, el('b', { text: `Your arrow, ${names[me]!}` }), game.shots.length < T.archers ? POPINJAY_TEXT.how : `${after.name} shoots next.`),
        el('div', { class: 'pj-stands', attrs: { role: 'group', 'aria-label': 'Where to stand' } }, ...STANDS.map((stand) => {
          const { text, wins } = standNote(turn, stand), b = button(STAND_INFO[stand].name, () => call(stand), { note: text, class: `pj-stand${wins ? ' is-win' : ''}` }).node;
          b.setAttribute('data-stand', stand);
          return b;
        })));
    } else if (phase === 'film') {
      const { shot: s } = film!, more = game.shots.length > settled + 1;
      dock.replaceChildren(el('div', { class: 'pj-after' }, el('div', { class: 'pj-why' }), el('div', { class: 'pj-buttons' }, button(more ? (game.verdict ? 'Skip to the end' : 'Skip to my turn') : 'Next', skip).node)));
      why(s, false);
    } else {
      const { places } = game.verdict!, mine = places.find((p) => p.id === me)!.place;
      dock.replaceChildren(el('div', { class: 'pj-after' },
        el('div', { class: 'pj-why' }, el('p', { class: 'pj-prompt' }, el('b', { text: mine === 1 ? `${names[me]!} wins!` : `${names[me]!} came ${PLACES[mine]}` }), `Took ${feathers(feathersTaken(game, me))}.`),
          el('p', { text: places.slice(0, 3).map((p) => `${PLACES[p.place]} ${names[p.id]!}`).join(', ') })),
        el('div', { class: 'pj-buttons' }, ...o.endings.map(({ label, act }, i) => button(label, () => act(game), i === o.endings.length - 1 ? { kind: 'main' } : {}).node))));
    }
    // The buttons were made again: keep a keyboard in the dock.
    if (had) dock.querySelector('button')?.focus({ preventScroll: true });
    said = ''; wantsSize = true; speak();
  }
  /** Before it lands, what they are trying. After, why it went that way. */
  function why(s: Shot, landed: boolean): void {
    const box = dock.querySelector('.pj-why');
    box?.replaceChildren(...(landed ? s.reasons.map((r) => el('p', { text: r.text })) : [el('p', { text: `${STAND_INFO[s.stand].name}: ${percent(s.chance)} to hit.` })]));
  }

  /** Bring the words up to date. Called every frame, so it only touches what has changed. */
  function speak(): void {
    const landed = film !== null && t >= film.strike, key = `${phase}|${settled}|${landed}`;
    if (key === said) return;
    said = key;
    const now = landed ? { ...game, shots: game.shots.slice(0, settled + 1) } : at(), who = film?.shot.archer ?? (phase === 'call' ? me : null);
    const text = phase === 'over' ? game.verdict!.text : !film ? `${!game.shots.length ? `${names[me]!} shoots first.` : game.shots.some((s) => s.archer === me) ? `Round to ${names[me]!} again.` : `${names[me]!} to shoot.`} Near, back or far?` : landed ? film.shot.headline : `${names[film.shot.archer]!} steps up.`;
    caller.textContent = text;
    leftOn.textContent = feathers(feathersLeft(now)); breeze.textContent = WINDS[wind()]!;
    const placed = phase === 'over' ? game.verdict!.places : null;
    for (const { id, node, took, face, house } of plates) {
      const n = feathersTaken(now, id), place = placed?.find((p) => p.id === id)?.place;
      if (place) {
        figures[id] = withReaction(figures[id]!, place === 1 ? 'victory' : 'defeat');
        face.replaceChildren(likeness(figures[id]!, house));
      }
      node.classList.toggle('is-now', id === who); node.classList.toggle('is-winner', place === 1);
      took.textContent = place ? PLACES[place]! : `Took ${n}`;
      if (id === who) node.setAttribute('aria-current', 'true'); else node.removeAttribute('aria-current');
    }
    if (film && landed) why(film.shot, true);
    canvas.setAttribute('aria-label', `The shooting field. ${feathers(feathersLeft(now))} on the parrot. ${text}`);
  }
  const wind = (): number => film?.shot.wind ?? nextTurn(game)?.wind ?? game.shots[game.shots.length - 1]!.wind;

  function loop(now: number): void {
    if (closed) return;
    raf = requestAnimationFrame(loop);
    // Coming back to a sleeping tab picks up where it left off.
    const ms = Math.min(100, Math.max(0, now - last)) * (phase === 'film' ? speed : 1); last = now;
    if (wantsSize) { wantsSize = false; const r = room.getBoundingClientRect(); scene.resize(stage.clientWidth, stage.clientHeight, r.top, r.bottom, window.devicePixelRatio || 1); }
    t += ms;
    if (film && t >= film.length) { settled++; roll(); }
    const view = { game, settled, film, t, shooter: film?.shot.archer ?? (phase === 'call' ? me : null), wind: wind(), choosing: phase === 'call' };
    scene.tick(ms); speak(); scene.draw(view);
  }

  const onResize = (): void => { wantsSize = true; };
  const onKey = (e: KeyboardEvent): void => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const i = ['1', '2', '3'].indexOf(e.key);
    if (i >= 0) call(STANDS[i]!);
  };
  ensureHouseStyles(); document.head.append(style); host.append(root);
  window.addEventListener('resize', onResize); window.addEventListener('keydown', onKey);
  showPace(); roll();
  raf = requestAnimationFrame(loop);
  return {
    root, game: () => game, phase: () => phase,
    close() {
      if (closed) return;
      closed = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); window.removeEventListener('keydown', onKey); root.remove(); style.remove();
    },
  };
}
