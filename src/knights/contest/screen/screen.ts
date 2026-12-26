// src/knights/contest/screen/screen.ts — an odd contest as a screen: five riders, one move each round.
//
// Shaped like the joust's (src/knights/joust/screen.ts), so the house game opens both the same way. It
// never plays a round itself: each move goes to `onCall`, which plays it, saves it, and hands back the
// contest as it then stands. So a reload opens on the same contest, and no move can be taken back.
import { STAT_NAMES, type Figure, type HouseId } from '../../../art/knights';
import { el } from '../../../ui/dom';
import { COMPETITIONS } from '../../tourney/content';
import { button, ensureHouseStyles, isCalm, mark } from '../../ui';
import { contestOver, omenAt, prospect, ranking } from '../contest';
import { CONTESTS } from '../content';
import { CONTEST_NUMBERS } from '../tuning';
import { MOVES, type Contest, type Move, type Standing } from '../types';
import { beatAt, FILM, filmOf, follows, shownAt, type Film } from './film';
import { ContestStage, type Pose } from './stage';
import { CONTEST_CSS } from './style';

/** Choosing a move, watching everybody's turn, then reading how it went. */
export type Phase = 'call' | 'play' | 'after';

export interface ContestScreenOptions {
  /** The contest, fresh or picked up part way. The player is the first rider. */
  contest: Contest;
  /** What each rider looks like and whose colours they wear, by id. */
  figures: Readonly<Record<string, Figure & { house: HouseId }>>;
  /** Small print under the name of the contest, such as "Week 5". */
  occasion?: string;
  /** The player has picked a move. Play the round, save it, and return the contest. Only then is it shown. Null if it could not be saved: the move is asked for again. */
  onCall(move: Move, contest: Contest): Contest | null;
  /** What can be done once it is over. The last one is the main button. */
  endings: readonly { label: string; act(contest: Contest): void }[];
  /** Extra buttons either end of the bar. */
  tools?: { start?: readonly Node[]; end?: readonly Node[] };
}

export interface ContestScreen {
  root: HTMLElement;
  contest(): Contest;
  phase(): Phase;
  /** Hold everything and clear the moves away, while something is open over it. */
  pause(on: boolean): void;
  close(): void;
}

const PLACES = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const percent = (v: number): string => `${Math.round(v * 100)}%`;

export function openContest(host: HTMLElement, o: ContestScreenOptions): ContestScreen {
  let contest = o.contest;
  if (contestOver(contest)) throw new Error('This contest is over: there is nothing left to play');
  const { id, riders } = contest, me = riders[0]!, text = CONTESTS[id], numbers = CONTEST_NUMBERS[id];
  const cast = riders.map((r) => { const f = o.figures[r.id]; if (!f) throw new Error(`Nobody said what ${r.name} looks like`); return f; });
  let phase: Phase = 'call', film: Film | null = null, time = 0, clock = 0, paused = false, closed = false, wantsSize = true, last = performance.now(), raf = 0, said = '';

  // ── The bar, the caller and the riders' plates ───────────────────────────
  const badge = el('span', { class: 'oc-badge' }), caller = el('p', { class: 'oc-caller', attrs: { 'aria-live': 'polite' } });
  const top = el('header', { class: 'oc-top' }, ...(o.tools?.start ?? []),
    el('div', { class: 'oc-name' }, el('h1', { text: COMPETITIONS[id].title }), ...(o.occasion ? [el('small', { text: o.occasion })] : [])), badge, ...(o.tools?.end ?? []));
  const plates = riders.map((r) => {
    const place = el('span', { class: 'oc-place' }), score = el('span', { class: 'oc-score' }), gained = el('span', { class: 'oc-gained' }), bar = el('i');
    const node = el('li', { class: `oc-plate${r === me ? ' is-mine' : ''}` }, el('div', { class: 'oc-line', attrs: { 'aria-hidden': 'true' } }, place, el('b', { text: r.name }), gained, score), el('div', { class: 'oc-strain', attrs: { 'aria-hidden': 'true' } }, bar));
    return { node, place, score, gained, bar };
  });

  // ── The dock ─────────────────────────────────────────────────────────────
  const strainNow = el('small');
  const moves = MOVES.map((m) => {
    const gain = el('span'), risk = el('small'), node = el('button', { class: 'kn-btn oc-move', attrs: { type: 'button', 'data-move': m }, onClick: () => pick(m) },
      el('b', { text: text.moves[m].name }), gain, risk, el('small', { text: text.moves[m].hint }));
    return { m, node, gain, risk };
  });
  const callDock = el('div', { class: 'oc-dock oc-calls' }, el('p', { class: 'oc-prompt' }, el('b', { text: `Your move, ${me.name}` }), strainNow), ...moves.map((b) => b.node));
  const turnOf = el('span', { class: 'oc-turn' });
  const skipper = button('Skip', () => skip()).node, playDock = el('div', { class: 'oc-dock oc-playing' }, turnOf, skipper);
  const told = el('ul', { class: 'oc-told', attrs: { 'aria-label': 'What everybody did', tabindex: '0' } });
  const onward = button('Next round', () => { if (phase === 'after' && !contestOver(contest)) ask(); }, { kind: 'main' }).node;
  const endings = o.endings.map(({ label, act }, i) => button(label, () => { if (phase === 'after' && contestOver(contest)) act(contest); }, { kind: i === o.endings.length - 1 ? 'main' : 'plain' }).node);
  const afterDock = el('div', { class: 'oc-dock oc-after' }, told, el('div', { class: 'oc-buttons' }, onward, ...endings));

  const canvas = el('canvas', { attrs: { role: 'img', 'aria-label': `${COMPETITIONS[id].title}. ${text.how}` } }), box = el('div', { class: 'oc-stage' }, canvas);
  const stage = new ContestStage(canvas, id, cast, isCalm()), field = el('div', { class: 'oc-field' });
  const root = el('main', { class: 'kn oc' }, box, top, caller, el('ol', { class: 'oc-riders', attrs: { 'aria-label': 'The riders' } }, ...plates.map((p) => p.node)), field, callDock, playDock, afterDock);
  const style = el('style', { text: CONTEST_CSS });

  // ── The contest ──────────────────────────────────────────────────────────
  function ask(): void { phase = 'call'; film = null; sync(); }
  function pick(move: Move): void {
    if (phase !== 'call' || paused) return;
    const after = o.onCall(move, contest);
    // Whoever was asked may have closed the screen.
    if (!after || closed) return;
    film = filmOf(contest, follows(contest, move, after)); contest = after; time = 0; phase = 'play'; sync();
  }
  function skip(): void { if (phase === 'play' && !paused && film) { time = film.length; settle(); } }
  let winner = -1;
  function settle(): void {
    phase = 'after';
    if (contestOver(contest)) {
      const first = ranking(contest)[0]!.id;
      winner = riders.findIndex((r) => r.id === first);
      stage.finish(winner);
    }
    sync();
  }

  // ── What the screen says ─────────────────────────────────────────────────
  const shown = (rider: string): Standing & { gained: number | null } => (film ? shownAt(film, time, rider) : { ...contest.standings[rider]!, gained: null });
  const over = (): boolean => phase === 'after' && contestOver(contest);

  function line(): string {
    if (phase === 'play') return beatAt(film!, time)?.turn.line ?? '';
    if (phase === 'call') return text.omens[omenAt(contest)]!;
    if (!contestOver(contest)) return `${riders.find((r) => r.id === ranking(contest)[0]!.id)!.name} is in front.`;
    const { place } = ranking(contest).find((r) => r.id === me.id)!;
    return place === 1 ? `${me.name} wins!` : `${me.name} comes ${PLACES[place]}.`;
  }

  /** Bring the words up to date. Called every frame, so it only touches the page when something has changed. */
  function speak(): void {
    const beat = phase === 'play' ? beatAt(film!, time) : null, key = `${phase} ${beat ? `${beat.round} ${beat.turn.id} ${time >= beat.lands}` : ''}`;
    if (key === said) return;
    said = key;
    const words = line();
    if (caller.textContent !== words) caller.textContent = words;
    const round = beat ? beat.round + 1 : phase === 'after' ? contest.rounds.length : contest.rounds.length + 1;
    badge.textContent = over() ? 'All done' : `Round ${round} of ${numbers.rounds}`;
    if (beat) turnOf.textContent = `${riders.find((r) => r.id === beat.turn.id)!.name}: ${text.moves[beat.turn.move].name.toLowerCase()}`;
    const order = over() ? ranking(contest) : null;
    riders.forEach((r, i) => {
      const now = shown(r.id), p = plates[i]!, place = order?.find((x) => x.id === r.id)!.place;
      p.place.textContent = place ? PLACES[place]! : ''; p.score.textContent = String(now.score); p.gained.textContent = now.gained && !place ? `+${now.gained}` : '';
      p.bar.style.setProperty('--full', String(now.strain / 100)); p.node.classList.toggle('is-out', now.out);
      p.node.setAttribute('aria-label', `${place ? `${PLACES[place]}, ` : ''}${r.name}: ${now.score} ${text.unit}, ${now.out ? 'out of it' : `${text.strain.toLowerCase()} ${now.strain}`}`);
    });
  }

  function sync(): void {
    const onIt = document.activeElement, held = [...moves.map((b) => b.node), skipper, onward, ...endings].some((b) => b === onIt);
    callDock.hidden = paused || phase !== 'call'; playDock.hidden = paused || phase !== 'play'; afterDock.hidden = paused || phase !== 'after'; caller.hidden = paused;
    if (phase === 'call') {
      strainNow.textContent = `${text.strain} ${contest.standings[me.id]!.strain} of 100`;
      for (const { m, node, gain, risk } of moves) {
        const p = prospect(contest, me.id, m);
        gain.textContent = `${p.gain[0]} to ${p.gain[1]} ${text.unit}`;
        risk.replaceChildren(mark('bad'), ` ${percent(p.risk)} trouble · ${STAT_NAMES[p.stat]}`);
        node.setAttribute('aria-label', `${text.moves[m].name}. ${p.gain[0]} to ${p.gain[1]} ${text.unit}, ${percent(p.risk)} chance of trouble. Uses ${STAT_NAMES[p.stat]}. ${text.moves[m].hint}.`);
      }
    }
    if (phase === 'after') {
      const { turns } = contest.rounds[film!.beats[0]!.round]!;
      // Once you are out, the rest went by without you: start from the round you fell in.
      told.replaceChildren(...turns.map((t) => el('li', { ...(t.id === me.id ? { class: 'is-mine' } : {}), text: `${t.line} ${t.gained ? `+${t.gained}` : 'Nothing'}.` })));
      onward.hidden = contestOver(contest);
      for (const b of endings) b.hidden = !contestOver(contest);
    }
    wantsSize = true; said = ''; speak();
    // Its button has gone: leave a keyboard somewhere useful, on the move it made last if it is choosing again.
    if (!held || paused) return;
    const next = phase === 'play' ? skipper : phase === 'after' ? (contestOver(contest) ? endings[endings.length - 1] : onward) : moves.find((b) => b.m === contest.standings[me.id]!.last)?.node ?? moves[0]!.node;
    next?.focus({ preventScroll: true });
  }

  let settledSize = '';
  function resize(): void {
    wantsSize = false;
    if (paused) return;
    const dock = [callDock, playDock, afterDock].find((d) => !d.hidden)!, w = box.clientWidth, h = box.clientHeight;
    // Room for the longest joke, which takes two lines on an upright phone, so nobody hops about when it comes up.
    const from = top.getBoundingClientRect().bottom + (w < h ? 50 : 30), to = dock.getBoundingClientRect().top - 4, tall = plates[0]!.node.offsetHeight || 34, { left, right } = field.getBoundingClientRect(), key = [w, h, from, to, tall, left, right].join();
    if (key === settledSize) return;
    settledSize = key;
    stage.resize(w, h, from, to, tall + 4, left, right).forEach((s, i) => { const { style: at } = plates[i]!.node; at.left = `${s.x}px`; at.top = `${s.y + 4}px`; at.setProperty('--w', `${s.w}px`); });
  }

  function pose(i: number): Pose {
    const r = riders[i]!, now = shown(r.id), beat = phase === 'play' ? beatAt(film!, time) : null, mine = beat?.turn.id === r.id;
    const best = Math.max(1, ...riders.map((x) => shown(x.id).score));
    const round = beat?.round ?? contest.rounds.length - 1;
    const latest = now.gained !== null ? film?.beats.find((b) => b.round === round && b.turn.id === r.id) : undefined;
    return {
      strain: now.strain, last: latest?.turn.move ?? null, cue: mine ? beat.cue : latest?.cue ?? null,
      out: now.out, fell: latest?.turn.mishap ?? false, scored: latest ? !latest.turn.mishap : false, lead: now.score / best, won: winner === i,
      act: mine ? { move: beat.turn.move, mishap: beat.turn.mishap, at: time === beat.lands ? FILM.lands : (time - beat.from) / (beat.to - beat.from) } : null,
    };
  }

  function loop(now: number): void {
    if (closed) return;
    raf = requestAnimationFrame(loop);
    // Coming back to a sleeping tab picks up where it left off.
    const real = Math.min(100, Math.max(0, now - last)); last = now;
    if (wantsSize) resize();
    if (!paused) { clock += real; if (phase === 'play' && (time += real) >= film!.length) settle(); }
    speak(); stage.draw(clock, riders.map((_, i) => pose(i)));
  }

  const onResize = (): void => { wantsSize = true; };
  const onKey = (e: KeyboardEvent): void => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const at = ['1', '2', '3'].indexOf(e.key);
    if (at >= 0) pick(MOVES[at]!);
  };

  ensureHouseStyles(); document.head.append(style); host.append(root);
  window.addEventListener('resize', onResize); window.addEventListener('keydown', onKey);
  ask();
  // The pixel face can arrive after the first layout, and it is not the size of what stood in for it.
  void document.fonts?.ready.then(onResize);
  raf = requestAnimationFrame(loop);
  return {
    root, contest: () => contest, phase: () => phase,
    pause(on) { paused = on; sync(); },
    close() {
      if (closed) return;
      closed = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); window.removeEventListener('keydown', onKey); root.remove(); style.remove();
    },
  };
}
