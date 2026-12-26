// src/knights/joust/screen.ts — the joust as a screen: any two riders, one call before each pass.
//
// It shows a joust and asks for calls. It never rides a pass itself: each call goes to `onCall`,
// which rides it, saves it, and hands back the joust as it then stands. So a reload part way
// through opens on the same joust, with the same tell, and no call can be taken back.
import { withReaction } from '../../art/knights/reaction';
import { HOUSES, type Figure, type HouseId } from '../../art/knights';
import { allowedCalls, askable, CALL_INFO, callEdge, CALLS, effectsOn, fullCallOf, habitsOf, isSplit, other, passInfo, SIDES, tellOf, withAsk, type Call, type Habits, type Jouster, type JoustMatch, type Side } from '../../match/joust';
import { moveOf } from '../people/moves';
import type { CompetitionId } from '../tourney/content';
import { el } from '../../ui/dom';
import { css } from './backdrop';
import { salutes } from './salute';
import { plate, tap } from './hud';
import { JoustScene } from './scene';
import { gearPops, gearSummary, type GearPop } from './gearTalk';
import { landingTime, openCalls, type Script } from './script';
import { JOUST_CSS } from './style';
import { lesson, showing } from './tells';
import type { ViewId } from './view';

export const SPEEDS = [1, 1.5, 2] as const;
export type Speed = (typeof SPEEDS)[number];

/** Choosing a call, watching the pass, then reading how it went. */
export type Phase = 'call' | 'ride' | 'after';

/** Told what the film is about to do and where it has got to, so sound can be planned ahead and stay in step. */
export interface JoustAudio {
  /** A pass sets off, or a replay of one. The seed is the same both times. */
  play(film: Script, seed: number): void;
  /** Every frame: film time in ms, and how fast it is running. Not called while paused. Runs on past the film's end. */
  tick(time: number, rate: number): void;
  /** Both riders are back at their ends, waiting for a call. */
  ready(): void;
  /** The screen has closed. */
  leave(): void;
}

/** Read and move the film of the last resolved pass. Only the lab requests this. */
export interface FilmControls {
  readonly script: Script | null;
  readonly time: number;
  readonly landing: number | null;
  readonly held: boolean;
  match(): JoustMatch;
  pause(): void;
  resume(): void;
  seek(ms: number): void;
  replay(): void;
}

export interface JoustScreenOptions {
  /** The joust to ride, fresh or picked up part way. The player is on the left. Riders wear their `house`. */
  joust: JoustMatch;
  /** What each rider and their horse look like: a named knight, a hired one or a rival will all do. */
  figures: Readonly<Record<Side, Figure>>;
  /** Small print under the pass, such as "Semi-final". */
  occasion?: string;
  /** The competition it is part of, which decides the field. The ordinary tiltyard unless told otherwise. */
  field?: CompetitionId;
  /** The player has made a call, and asked for `move` with it if they are spending one. Ride the pass, save it, and return the joust. Only then does it play. Null if it could not be saved: the call is asked for again. */
  onCall(call: Call, joust: JoustMatch, move?: string): JoustMatch | null;
  /** What can be done once it is decided. The last one is the main button. */
  endings: readonly { label: string; act(joust: JoustMatch): void }[];
  /** Follows the film, for sound. */
  audio?: JoustAudio;
  speed?: Speed;
  onSpeed?(speed: Speed): void;
  /** Isometric unless told otherwise. */
  view?: ViewId;
  /** Print what the rival gives away, as well as showing it. Off unless told otherwise; tellsInWords() has the rule. A screen reader always gets the words. */
  words?: boolean;
  /** Follow the picture in the development lab. */
  inspect?(film: FilmControls): void;
  /** Extra buttons either end of the scoreboard. */
  tools?: { start?: readonly Node[]; end?: readonly Node[] };
}

export interface JoustScreen {
  root: HTMLElement;
  joust(): JoustMatch;
  phase(): Phase;
  /** Bring on another joust. False if the curtain is already moving, and nothing changes. */
  load(joust: JoustMatch, figures: Readonly<Record<Side, Figure>>, occasion?: string, field?: CompetitionId): boolean;
  /** Change camera where the film stands. */
  look(view: ViewId): void;
  /** Print tells in words, or leave them to be seen. */
  words(on: boolean): void;
  /** Hold everything and clear the calls away, while something is open over the lists. */
  pause(on: boolean): void;
  close(): void;
}

const CALLED: Readonly<Record<Call, string>> = { high: 'aims high', brace: 'sets the shield', spur: 'spurs on' };
const TRUMPS: Readonly<Record<Call, string>> = { high: 'beats a set shield', brace: 'beats a spur', spur: 'beats a high aim' };
const LIKES: Readonly<Record<Call, string>> = { high: 'Likes to aim high', brace: 'Likes to set the shield', spur: 'Likes to spur on' };
const READS: Readonly<Record<Habits['face'], string>> = { open: 'Easy to read', fair: 'Bluffs now and then', poker: 'Bluffs a lot' };
const likes = (r: Jouster): string => `${LIKES[habitsOf(r).favourite]}.`;
export const knownFor = (r: Jouster): string => `${likes(r)} ${READS[habitsOf(r).face]}.`;
/** What stops the player making this call now, by name, such as "Wet Paint". Null if nothing does. */
export function barredBy(m: JoustMatch, call: Call): string | null {
  if (allowedCalls(m, 'left').includes(call)) return null;
  return effectsOn(m, 'left').find((e) => e.rules.some((r) => r.kind === 'bar' && r.call === call))!.name;
}
/** How long the first shot stays on the player's rider before the rival's tell is read out. */
const INTRO = 1100;
/** How long after the lances meet a trait is named, so the hit is seen first. */
const POP = 350;

/** The joust `onCall` gave back, checked: one more pass, and the call and move the player made, unless the rider refuses the call. */
function ridden(before: JoustMatch, call: Call, move: string | undefined, after: JoustMatch): JoustMatch {
  if (after.seed !== before.seed || after.passes.length !== before.passes.length + 1 || (fullCallOf(after.passes[before.passes.length]!, 'left') !== withAsk(call, move) && allowedCalls(before, 'left').includes(call))) throw new Error('onCall must ride exactly the pass that was called');
  return after;
}
const rideable = (m: JoustMatch): JoustMatch => { if (m.verdict) throw new Error('This joust is over: there is nothing left to ride'); return m; };

export function openJoust(host: HTMLElement, o: JoustScreenOptions): JoustScreen {
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let match = rideable(o.joust), before = match, { figures, occasion = '', field } = o, speed: Speed = o.speed ?? 1;
  let phase: Phase = 'call', wordy = o.words ?? false, replaying = false, paused = false, wantsSize = true, last = performance.now(), raf = 0, closed = false, said = '';
  /** What anybody's gear did in the pass being shown. */
  let geared: readonly GearPop[] = [];
  /** The signature move going with the next call, if any. */
  let spending: string | undefined;

  // ── Scoreboard ───────────────────────────────────────────────────────────
  const plates = { left: plate('left'), right: plate('right') }, badge = el('b', { class: 'jl-badge' }), sub = el('span', { class: 'jl-sub' });
  const speedButton = tap('1×', () => { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!; o.onSpeed?.(speed); sync(); });
  const top = el('header', { class: 'jl-top' }, ...(o.tools?.start ?? []), plates.left.node, el('div', { class: 'jl-mid' }, badge, sub), plates.right.node, speedButton, ...(o.tools?.end ?? []));
  /** What bent the rules this pass, each under the rider it belongs to. */
  const bent = { left: el('div', { class: 'jl-bent' }), right: el('div', { class: 'jl-bent' }) };
  const portraits = salutes(still);
  const head = el('div', { class: 'jl-head' }, top, el('div', { class: 'jl-fired', attrs: { 'aria-live': 'polite' } }, bent.left, bent.right), portraits.node);
  // Two copies of the caller: one to look at, and one for a screen reader, which can't watch the rider.
  const caller = el('p', { class: 'jl-caller', attrs: { 'aria-hidden': 'true' } }), spoken = el('p', { class: 'jl-spoken', attrs: { 'aria-live': 'polite' } });

  // ── The dock: calls, then the two calls as ridden, then why ──────────────
  const prompt = el('b'), read = el('span');
  const callButtons = CALLS.map((c) => {
    const { name, gain, risk } = CALL_INFO[c];
    return tap(el('span', { class: 'jl-face-of' }, el('b', {}, name, el('i', { text: TRUMPS[c] })), el('small', { class: 'jl-gain', text: gain }), el('small', { class: 'jl-risk', text: risk })), () => ride(c), { class: 'jl-call', attrs: { 'data-call': c, 'aria-label': `${name}. It ${TRUMPS[c]}. ${gain}. ${risk}.` } });
  });
  const moveName = el('b'), promise = el('span'), moveButton = tap(el('span', { class: 'jl-move-of' }, moveName, promise), () => arm(), { class: 'jl-move', attrs: { 'aria-pressed': 'false' } });
  const callDock = el('div', { class: 'jl-dock jl-calls' }, el('p', { class: 'jl-prompt' }, prompt, read), moveButton, ...callButtons);
  const chips = { left: el('span', { class: 'jl-chip' }), right: el('span', { class: 'jl-chip' }) };
  const versus = el('span', { class: 'jl-vs' });
  const rideDock = el('div', { class: 'jl-dock jl-ride' }, chips.left, versus, chips.right);
  const why = el('ul', { class: 'jl-why' });
  const again = tap('Replay', () => replay()), onward = tap('Next pass', () => advance(), { class: 'jl-go' });
  const endings = o.endings.map(({ label, act }, i) => tap(label, () => { if (phase === 'after' && !scene.cutting) act(match); }, i === o.endings.length - 1 ? { class: 'jl-go' } : {}));
  const afterDock = el('div', { class: 'jl-dock jl-after' }, why, el('div', { class: 'jl-buttons' }, again, onward, ...endings));

  const canvas = el('canvas', { attrs: { role: 'img' } }), stage = el('div', { class: 'jl-stage' }, canvas), scene = new JoustScene(canvas, still, o.view, !!o.inspect);
  const root = el('main', { class: 'jl' }, stage, head, spoken, el('div', { class: 'jl-foot' }, caller, callDock, rideDock, afterDock)), style = el('style', { text: JOUST_CSS });

  // ── The joust ────────────────────────────────────────────────────────────
  const name = (side: Side): string => match.riders[side].name;
  let reactingTo: Side | undefined;
  function dress(winner?: Side): void {
    reactingTo = winner;
    const rider = (side: Side): Figure => withReaction(figures[side], !winner ? undefined : winner === side ? 'victory' : 'defeat');
    const cast = { left: rider('left'), right: rider('right') };
    scene.dress(match, cast, field);
    for (const side of SIDES) { plates[side].dress(match, cast[side]); root.style.setProperty(`--${side}-cloth`, css(HOUSES[match.riders[side].house as HouseId].cloth)); }
  }
  /** A shield in two pieces isn't coming back for the next pass. */
  function dropShields(): void {
    const bare = (side: Side): Figure => { const f = figures[side], { shield, ...look } = f.look; return shield && match.riders[side].kit && isSplit(match.condition[side]) ? { ...f, look } : f; };
    const now = { left: bare('left'), right: bare('right') };
    if (SIDES.some((s) => now[s] !== figures[s])) { figures = now; dress(); }
  }
  function wait(): void { review = 'live'; dropShields(); before = match; spending = undefined; phase = 'call'; replaying = false; scene.ready(match, match.seed, showing(match, 'right')); o.audio?.ready(); sync(); }
  /** What the player could spend now. A knight has one signature move at most. */
  const offered = () => askable(match, 'left')[0];
  function arm(): void {
    const move = offered();
    if (phase !== 'call' || paused || scene.cutting || !move) return;
    spending = spending ? undefined : move.effect.id; sync();
  }
  /** The calls that can be tapped: what the knight will do, and what goes with the move if one is armed. */
  const open = (): readonly Call[] => (spending ? offered()!.calls : allowedCalls(match, 'left'));
  function ride(call: Call): void {
    if (phase !== 'call' || paused || scene.cutting || !open().includes(call)) return;
    const after = o.onCall(call, match, spending);
    // Whoever was asked may have closed the screen.
    if (!after || closed) return;
    before = match; match = ridden(match, call, spending, after); geared = gearPops(before, match); roll();
  }
  function roll(): void { phase = 'ride'; scene.play(match); o.audio?.play(scene.film!, match.seed + match.passes.length); sync(); }
  function replay(): void {
    if (phase !== 'after' || scene.cutting) return;
    if (film) film.replay();
    else scene.cut(() => { replaying = true; roll(); });
  }
  function advance(): void { if (phase === 'after' && !match.verdict && !scene.cutting) scene.cut(wait); }

  // Reviewing a pass leaves its HUD up. The Riders panel's pause is separate.
  // Cancel cues already booked with the audio clock once, then stay silent until the next call.
  let review: 'live' | 'held' | 'silent' = 'live';
  function reviewAt(ms: number, hold: boolean): void {
    if (!scene.film || closed || paused || scene.cutting || !Number.isFinite(ms)) return;
    if (review === 'live') o.audio?.leave();
    review = hold ? 'held' : 'silent';
    scene.seek(ms);
    phase = scene.time >= scene.film.length ? 'after' : 'ride';
    last = performance.now();
    sync();
    if (wantsSize) resize();
    scene.draw();
  }
  const film: FilmControls | null = o.inspect ? {
    get script() { return scene.film; },
    get time() { return scene.time; },
    get landing() { return scene.film && landingTime(scene.film); },
    get held() { return review === 'held'; },
    match: () => match,
    pause: () => reviewAt(scene.time, true),
    resume() { if (review === 'held') reviewAt(scene.time, false); },
    seek: (ms) => reviewAt(ms, true),
    replay: () => reviewAt(0, false),
  } : null;

  // ── What the screen says ─────────────────────────────────────────────────
  /** Has the pass been settled on screen yet? Until it has, the scoreboard keeps the old score. */
  const settled = (): boolean => phase !== 'ride' || replaying || (scene.film !== null && scene.time >= scene.film.contact);
  /** Did the rival's tell for the pass just called point the wrong way? */
  const bluffed = (): boolean => tellOf(before, 'right')?.suggests !== match.passes[match.passes.length - 1]!.calls.right;

  /** What the caller says. `full` puts the tell in words. */
  function line(full: boolean): string {
    const pass = match.passes[match.passes.length - 1];
    if (phase === 'call' || !pass || !scene.film) {
      if (match.passes.length === 0 && !still && scene.time < INTRO) return `${name('left')} of ${HOUSES[match.riders.left.house as HouseId].name} against ${name('right')}.`;
      return full ? tellOf(match, 'right')!.line : `Watch ${name('right')}: the lance, the seat, the horse.`;
    }
    if (phase === 'after') return match.verdict?.text ?? pass.headline;
    if (scene.time >= scene.film.contact) return pass.headline;
    const spoken = openCalls(scene.time), side = spoken[spoken.length - 1]!;
    return scene.time > 2200 ? 'Here they come!' : `${name(side)} ${CALLED[pass.calls[side]]}${side === 'left' ? '.' : bluffed() ? '. That was a bluff!' : ', just as it looked.'}`;
  }

  /** Bring the words up to date. Called every frame, so it only touches what has changed. */
  function speak(): void {
    const opening = phase === 'call' && !match.passes.length && scene.time < INTRO;
    // The verdict is saved before the charge. Wait for the result pennants, including on a replay or seek.
    const result = phase === 'after' ? match.verdict : null;
    if (reactingTo !== result?.winner) dress(result?.winner);
    portraits.show(match, figures, paused ? null : opening ? 'prepare' : result ? 'result' : null, scene.time - (scene.film?.length ?? 0));
    const pops = phase !== 'call' && scene.film !== null && (phase === 'after' || scene.time >= scene.film.contact + POP);
    const text = line(wordy), aloud = line(true), shown = scene.film ? openCalls(scene.time) : [], key = `${text}|${aloud}|${shown.length}|${settled()}|${phase}|${pops}`;
    if (key === said) return;
    said = key;
    caller.textContent = text; spoken.textContent = aloud;
    const m = settled() ? match : before, pass = match.passes[match.passes.length - 1];
    for (const side of SIDES) bent[side].replaceChildren(...(pops ? pass!.fired : []).filter((f) => f.side === side).map((f) => el('p', { class: 'jl-pop' }, el('b', { text: f.name }), el('span', { text: f.text }))),
      ...(pops ? geared : []).filter((g) => g.side === side).map((g) => el('p', { class: `jl-pop ${g.good ? 'is-good' : 'is-bad'}` }, el('b', { text: g.name }), el('span', { text: g.text }))));
    const decided = settled() ? match.verdict : null;
    for (const side of SIDES) {
      plates[side].show(m, decided?.winner === side);
      const call = pass && phase !== 'call' && shown.includes(side) ? pass.calls[side] : null, move = pass?.asked?.[side], spent = move && match.riders[side].effects?.find((e) => e.id === move)?.name;
      chips[side].textContent = call ? `${name(side)}: ${CALL_INFO[call].name.toLowerCase()}${spent ? `, with ${spent}` : ''}` : `${name(side)}: ...`;
    }
    const beat = pass && shown.length === 2 ? callEdge(pass.calls.left, pass.calls.right) : null;
    versus.textContent = beat === null ? 'against' : beat > 0 ? 'beats' : beat < 0 ? 'loses to' : 'matches';
    canvas.setAttribute('aria-label', `The lists. ${aloud}`);
  }

  function sync(): void {
    const info = passInfo(phase === 'call' ? match : before), { verdict } = match;
    callDock.hidden = paused || phase !== 'call'; rideDock.hidden = paused || phase !== 'ride'; afterDock.hidden = paused || phase !== 'after'; caller.hidden = spoken.hidden = paused;
    badge.textContent = replaying && phase === 'ride' ? 'Replay' : verdict && phase === 'after' ? `${name(verdict.winner)} wins` : info.label;
    badge.classList.toggle('is-hot', info.suddenDeath || (verdict !== null && phase === 'after'));
    sub.textContent = occasion; sub.hidden = !occasion;
    speedButton.textContent = `${speed}×`; speedButton.setAttribute('aria-label', `Speed ${speed} times. Tap to change.`);
    const move = phase === 'call' ? offered()?.effect : undefined;
    moveButton.hidden = !move;
    if (move) {
      moveName.textContent = move.name; promise.textContent = moveOf(move.id)?.promise ?? '';
      moveButton.setAttribute('aria-pressed', String(spending === move.id));
      moveButton.setAttribute('aria-label', `${move.name}, once a competition. ${promise.textContent} ${spending ? 'Goes with your next call. Tap to keep it.' : 'Tap to use it with your next call.'}`);
    }
    if (phase === 'call') CALLS.forEach((c, i) => {
      const b = callButtons[i]!, why = barredBy(match, c) ?? (open().includes(c) ? null : "Doesn't suit the move"), { name: called, gain, risk } = CALL_INFO[c];
      b.disabled = why !== null; b.querySelector('.jl-gain')!.textContent = why ? 'Not now' : gain; b.querySelector('.jl-risk')!.textContent = why ?? risk;
      b.setAttribute('aria-label', why ? `${called}. Not now: ${why}.` : `${called}. It ${TRUMPS[c]}. ${gain}. ${risk}.`);
    });
    prompt.textContent = `Your call, ${name('left')}`;
    // How far to trust them is there to be seen, so it is only printed for someone who wants words.
    read.replaceChildren(el('span', { text: `${name('right')}: ${(wordy ? knownFor(match.riders.right) : likes(match.riders.right)).replace(/^L/, 'l')}`, attrs: { 'aria-hidden': 'true' } }), el('span', { class: 'jl-spoken', text: `${name('right')}: ${knownFor(match.riders.right)}` }));
    if (phase === 'after') {
      const pass = match.passes[match.passes.length - 1]!, side = verdict?.winner ?? pass.edge;
      why.replaceChildren(...pass.reasons.map((r, i) => el('li', { text: i ? r.text : `${r.text} ${lesson(before, 'right', bluffed())}`, attrs: { 'data-for': r.favours ?? 'none' } })), ...(verdict ? gearSummary(match) : []).map((g) => el('li', { class: g.good ? 'is-good' : 'is-bad', text: g.text, attrs: { 'data-for': g.side } })));
      why.setAttribute('aria-label', side ? `Why it went to ${name(side)} and not ${name(other(side))}` : 'Why it was even');
    }
    onward.textContent = passInfo(match).suddenDeath ? 'Sudden death' : 'Next pass';
    onward.hidden = verdict !== null;
    for (const b of endings) b.hidden = verdict === null;
    said = ''; speak();
    if (!paused && phase !== 'after') wantsSize = true;
    if (film) o.inspect!(film);
  }

  let band = { top: 82, foot: 290 };
  function resize(): void {
    wantsSize = false;
    const shown = [callDock, rideDock, afterDock].find((d) => !d.hidden);
    // The riders fill the gap between scoreboard and caller. While paused neither caller nor dock shows, so they stay put.
    // Retain the landing clearance below the horse for the ride-out.
    if (shown) band = { top: top.getBoundingClientRect().bottom, foot: caller.getBoundingClientRect().top - 24 };
    scene.resize(stage.clientWidth, stage.clientHeight, band.top, band.foot, window.devicePixelRatio || 1);
  }

  function loop(now: number): void {
    if (closed) return;
    raf = requestAnimationFrame(loop);
    // Coming back to a sleeping tab picks up where it left off.
    const real = Math.min(100, Math.max(0, now - last)); last = now;
    if (wantsSize) resize();
    const rate = phase === 'call' ? 1 : speed;
    scene.tick(paused || review === 'held' ? 0 : real * rate, real);
    if (!paused && review === 'live') o.audio?.tick(scene.time, rate);
    if (phase === 'ride' && scene.film && scene.time >= scene.film.length) { phase = 'after'; replaying = false; sync(); }
    speak(); scene.draw();
    if (film) o.inspect!(film);
  }

  const onResize = (): void => { wantsSize = true; };
  const onKey = (e: KeyboardEvent): void => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const at = ['1', '2', '3'].indexOf(e.key);
    if (at >= 0) ride(CALLS[at]!);
    if (e.key === '4') arm();
  };

  // Dress first: a rider in colours that don't exist fails here, with nothing left on the page.
  dress();
  document.head.append(style); host.append(root);
  // Font loading, text size and wrapped calls can change the clear band without a viewport resize.
  const hud = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    if (!paused && phase !== 'after') wantsSize = true;
  }) : null;
  hud?.observe(top); hud?.observe(caller); hud?.observe(rideDock); hud?.observe(callDock);
  window.addEventListener('resize', onResize); window.addEventListener('keydown', onKey);
  wait();
  raf = requestAnimationFrame(loop);
  return {
    root, joust: () => match, phase: () => phase,
    load(joust, looks, now = occasion, at = field) {
      if (scene.cutting) return false;
      rideable(joust);
      scene.cut(() => { match = before = joust; figures = looks; occasion = now; field = at; dress(); wait(); });
      return true;
    },
    look(view) {
      scene.look(view);
      if (film && phase === 'ride') scene.seek(scene.time);
    },
    words(on) { wordy = on; sync(); },
    pause(on) { paused = on; sync(); },
    close() {
      if (closed) return;
      closed = true; hud?.disconnect(); cancelAnimationFrame(raf); o.audio?.leave(); window.removeEventListener('resize', onResize); window.removeEventListener('keydown', onKey); root.remove(); style.remove();
    },
  };
}
