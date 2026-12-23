// src/labs/knights/joust/boot.ts — `/#joustlab`: ride a joust, one call at a time.
//
// Saves nothing. The address carries the bout, so a good one can be sent to someone:
// #joustlab?left=torra&right=bram&seed=12, and &view=iso for the isometric camera.
import { HOUSES, KNIGHTS, type HouseId } from '../../../art/knights';
import { CALL_INFO, callEdge, CALLS, habitsOf, jouster, other, passInfo, ridePass, SIDES, tellOf, type Call, type Habits, type Jouster, type JoustMatch, type Side } from '../../../match/joust';
import { button, h, knightPicker, labLink, reloadOnHop } from '../controls';
import { JOUST_LAB_HASH, KNIGHTS_LAB_HASH } from '../route';
import { KNIGHTS_LAB_CSS } from '../style';
import { css } from './backdrop';
import { plate } from './hud';
import { JoustScene } from './scene';
import { openCalls } from './script';
import { boutFromHash, hashFor, matchFor, nextSeed, seat, SPEEDS, type Bout, type Speed } from './state';
import { JOUST_LAB_CSS } from './style';
import { VIEWS, type ViewId } from './view';

/** Choosing a call, watching the pass, then reading how it went. */
type Phase = 'call' | 'ride' | 'after';
const CALLED: Readonly<Record<Call, string>> = { high: 'aims high', brace: 'sets the shield', spur: 'spurs on' };
const TRUMPS: Readonly<Record<Call, string>> = { high: 'beats a set shield', brace: 'beats a spur', spur: 'beats a high aim' };
const LIKES: Readonly<Record<Call, string>> = { high: 'Likes to aim high', brace: 'Likes to set the shield', spur: 'Likes to spur on' };
const READS: Readonly<Record<Habits['face'], string>> = { open: 'Easy to read', fair: 'Bluffs now and then', poker: 'Bluffs a lot' };
const knownFor = (r: Jouster): string => { const { favourite, face } = habitsOf(r); return `${LIKES[favourite]}. ${READS[face]}.`; };
/** How long the first shot stays on the player's rider before the rival's tell is read out. */
const INTRO = 1100;

export interface JoustLab { root: HTMLElement; match(): JoustMatch; phase(): Phase; stop(): void }

export function bootJoustLab(): JoustLab {
  document.title = 'Joust lab · Knights of Brackenford';
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = boutFromHash(location.hash, nextSeed(Date.now() % 99999));
  let bout: Bout = start.bout, speed: Speed = start.speed, view: ViewId = start.view, match = matchFor(bout), before = match;
  let phase: Phase = 'call', replaying = false, wantsSize = true, last = performance.now(), raf = 0, stopped = false, said = '';

  // ── Scoreboard ───────────────────────────────────────────────────────────
  const plates = { left: plate('left'), right: plate('right') }, badge = h('b', { class: 'jl-badge' }), sub = h('span', { class: 'jl-sub' });
  const speedButton = button('1×', () => { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!; share(); sync(); });
  // Changes the camera where the film stands, so the same moment can be seen both ways.
  const viewFaces = { side: h('i', { text: 'Side' }), iso: h('i', { text: 'Iso' }) };
  const viewButton = button(h('span', { class: 'jl-views' }, viewFaces.side, viewFaces.iso), () => { view = view === 'side' ? 'iso' : 'side'; scene.look(view); share(); sync(); }, { class: 'jl-view' });
  const ridersButton = button('Riders', () => showPanel(panel.hidden), { attrs: { 'aria-expanded': 'false', 'aria-controls': 'jl-panel' } });
  const top = h('header', { class: 'jl-top' }, labLink('Art lab', KNIGHTS_LAB_HASH, 'Go to the art lab'), plates.left.node, h('div', { class: 'jl-mid' }, badge, sub), plates.right.node, viewButton, speedButton, ridersButton);
  const caller = h('p', { class: 'jl-caller', attrs: { 'aria-live': 'polite' } });

  // ── The dock: calls, then the two calls as ridden, then why ──────────────
  const prompt = h('b'), read = h('span');
  const callButtons = CALLS.map((c) => {
    const { name, gain, risk } = CALL_INFO[c];
    return button(h('span', { class: 'jl-face-of' }, h('b', {}, name, h('i', { text: TRUMPS[c] })), h('small', { class: 'jl-gain', text: gain }), h('small', { class: 'jl-risk', text: risk })), () => ride(c), { class: 'jl-call', attrs: { 'data-call': c, 'aria-label': `${name}. It ${TRUMPS[c]}. ${gain}. ${risk}.` } });
  });
  const callDock = h('div', { class: 'jl-dock jl-calls' }, h('p', { class: 'jl-prompt' }, prompt, read), ...callButtons);
  const chips = { left: h('span', { class: 'jl-chip' }), right: h('span', { class: 'jl-chip' }) };
  const versus = h('span', { class: 'jl-vs' });
  const rideDock = h('div', { class: 'jl-dock jl-ride' }, chips.left, versus, chips.right);
  const why = h('ul', { class: 'jl-why' });
  const again = button('Replay', () => replay()), onward = button('Next pass', () => advance(), { class: 'jl-go' }), fresh = button('New seed', () => rebook({ ...bout, seed: nextSeed(bout.seed) }));
  const afterDock = h('div', { class: 'jl-dock jl-after' }, why, h('div', { class: 'jl-buttons' }, again, fresh, onward));

  // ── Who rides ────────────────────────────────────────────────────────────
  const pick = { left: knightPicker((id) => { draft = seat(draft, 'left', id); showDraft(); }), right: knightPicker((id) => { draft = seat(draft, 'right', id); showDraft(); }) };
  const about = { left: h('p', { class: 'jl-about' }), right: h('p', { class: 'jl-about' }) }, seedText = h('span', { class: 'jl-seed' });
  let draft = bout;
  const panel = h('section', { class: 'jl-panel', attrs: { id: 'jl-panel', role: 'dialog', 'aria-label': 'Choose the riders', tabindex: '-1' } },
    h('div', { class: 'jl-corner' }, h('h2', { text: 'Your rider' }), pick.left.node, about.left), h('div', { class: 'jl-corner' }, h('h2', { text: 'Rival' }), pick.right.node, about.right),
    h('div', { class: 'jl-panel-foot' }, seedText, button('New seed', () => { draft = { ...draft, seed: nextSeed(draft.seed) }; showDraft(); }), button('Close', () => showPanel(false)), button('Ride', () => { showPanel(false); rebook(draft); }, { class: 'jl-go' })));
  panel.hidden = true;

  const canvas = h('canvas', { attrs: { role: 'img' } }), stage = h('div', { class: 'jl-stage' }, canvas), scene = new JoustScene(canvas, still, view);
  const root = h('main', { class: 'kl jl' }, stage, top, caller, callDock, rideDock, afterDock, panel);
  const style = h('style', { text: KNIGHTS_LAB_CSS + JOUST_LAB_CSS });
  document.head.append(style); document.body.append(root);

  // ── The match ────────────────────────────────────────────────────────────
  const name = (side: Side): string => match.riders[side].name;
  const share = (): void => history.replaceState(null, '', location.pathname + location.search + hashFor(bout, speed, view));
  function rebook(to: Bout): void {
    if (scene.cutting) return;
    bout = to; share();
    scene.cut(() => { match = before = matchFor(bout); dress(); wait(); });
  }
  function dress(): void {
    scene.dress(match);
    for (const side of SIDES) { plates[side].dress(match); root.style.setProperty(`--${side}-cloth`, css(HOUSES[match.riders[side].house as HouseId].cloth)); }
  }
  function wait(): void { before = match; phase = 'call'; replaying = false; scene.ready(match, bout.seed, tellOf(match, 'right')?.sign); sync(); }
  function ride(call: Call): void {
    if (phase !== 'call' || scene.cutting) return;
    before = match; match = ridePass(match, { left: call }); roll();
  }
  function roll(): void { phase = 'ride'; scene.play(match); sync(); }
  function replay(): void { if (phase !== 'after' || scene.cutting) return; scene.cut(() => { replaying = true; roll(); }); }
  function advance(): void {
    if (phase !== 'after' || scene.cutting) return;
    if (match.verdict) rebook(bout); else scene.cut(wait);
  }

  // ── What the screen says ─────────────────────────────────────────────────
  function showDraft(): void {
    for (const side of SIDES) {
      const k = KNIGHTS[draft[side]]; pick[side].show(k.id);
      about[side].textContent = `${k.title}, ${k.order}. Melee ${k.stats.melee}, strength ${k.stats.strength}, speed ${k.stats.speed}, defense ${k.stats.defense}, piety ${k.stats.piety}. ${knownFor(jouster(k.id))}`;
    }
    seedText.textContent = `Seed ${draft.seed}`;
  }
  function showPanel(open: boolean): void {
    if (open) { draft = bout; showDraft(); }
    const had = panel.contains(document.activeElement);
    panel.hidden = !open; ridersButton.setAttribute('aria-expanded', String(open)); ridersButton.setAttribute('aria-pressed', String(open)); sync();
    if (open) panel.focus({ preventScroll: true }); else if (had) ridersButton.focus({ preventScroll: true });
  }
  /** Has the pass been settled on screen yet? Until it has, the scoreboard keeps the old score. */
  const settled = (): boolean => phase !== 'ride' || replaying || (scene.film !== null && scene.time >= scene.film.contact);

  /** Did the rival's tell for the pass just called point the wrong way? */
  const bluffed = (): boolean => tellOf(before, 'right')?.suggests !== match.passes[match.passes.length - 1]!.calls.right;

  function line(): string {
    const pass = match.passes[match.passes.length - 1];
    if (phase === 'call' || !pass || !scene.film) {
      if (match.passes.length === 0 && !still && scene.time < INTRO) return `${name('left')} of ${HOUSES[KNIGHTS[bout.left].house].name} against ${name('right')}.`;
      return tellOf(match, 'right')!.line;
    }
    if (phase === 'after') return match.verdict?.text ?? pass.headline;
    if (scene.time >= scene.film.contact) return pass.headline;
    const spoken = openCalls(scene.time), side = spoken[spoken.length - 1]!;
    return scene.time > 2200 ? 'Here they come!' : `${name(side)} ${CALLED[pass.calls[side]]}${side === 'left' ? '.' : bluffed() ? '. That was a bluff!' : ', just as it looked.'}`;
  }

  /** Bring the words up to date. Called every frame, so it only touches what has changed. */
  function speak(): void {
    const text = line(), shown = scene.film ? openCalls(scene.time) : [], key = `${text}|${shown.length}|${settled()}|${phase}`;
    if (key === said) return;
    said = key;
    caller.textContent = text;
    const m = settled() ? match : before, pass = match.passes[match.passes.length - 1];
    const decided = settled() ? match.verdict : null;
    for (const side of SIDES) {
      plates[side].show(m, decided?.winner === side);
      const call = pass && phase !== 'call' && shown.includes(side) ? pass.calls[side] : null;
      chips[side].textContent = call ? `${name(side)}: ${CALL_INFO[call].name.toLowerCase()}` : `${name(side)}: ...`;
    }
    const beat = pass && shown.length === 2 ? callEdge(pass.calls.left, pass.calls.right) : null;
    versus.textContent = beat === null ? 'against' : beat > 0 ? 'beats' : beat < 0 ? 'loses to' : 'matches';
    canvas.setAttribute('aria-label', `The lists. ${text}`);
  }

  function sync(): void {
    const busy = !panel.hidden, info = passInfo(phase === 'call' ? match : before), { verdict } = match;
    callDock.hidden = busy || phase !== 'call'; rideDock.hidden = busy || phase !== 'ride'; afterDock.hidden = busy || phase !== 'after'; caller.hidden = busy;
    badge.textContent = replaying && phase === 'ride' ? 'Replay' : verdict && phase === 'after' ? `${name(verdict.winner)} wins` : info.label;
    badge.classList.toggle('is-hot', info.suddenDeath || (verdict !== null && phase === 'after'));
    sub.textContent = `Seed ${bout.seed}`;
    speedButton.textContent = `${speed}×`; speedButton.setAttribute('aria-label', `Speed ${speed} times. Tap to change.`);
    for (const v of VIEWS) viewFaces[v].classList.toggle('is-on', v === view);
    viewButton.setAttribute('aria-label', view === 'side' ? 'Side-on view. Tap for isometric.' : 'Isometric view. Tap for side-on.');
    prompt.textContent = `Your call, ${name('left')}`;
    read.textContent = `${name('right')}: ${knownFor(match.riders.right).replace(/^L/, 'l')}`;
    if (phase === 'after') {
      const pass = match.passes[match.passes.length - 1]!, side = verdict?.winner ?? pass.edge;
      why.replaceChildren(...pass.reasons.map((r, i) => h('li', { text: i ? r.text : `${r.text} ${name('right')}'s tell was ${bluffed() ? 'a bluff' : 'true'}.`, attrs: { 'data-for': r.favours ?? 'none' } })));
      why.setAttribute('aria-label', side ? `Why it went to ${name(side)} and not ${name(other(side))}` : 'Why it was even');
    }
    onward.textContent = verdict ? 'Rematch' : passInfo(match).suddenDeath ? 'Sudden death' : 'Next pass';
    fresh.hidden = verdict === null;
    said = ''; speak();
  }

  let band = { top: 82, foot: 290 };
  function resize(): void {
    wantsSize = false;
    const shown = [callDock, rideDock, afterDock].find((d) => !d.hidden);
    // The riders fill the gap between caller and dock. While the panel is up neither shows, so they stay put.
    if (shown) band = { top: caller.getBoundingClientRect().bottom, foot: shown.getBoundingClientRect().top - 24 };
    scene.resize(stage.clientWidth, stage.clientHeight, band.top, band.foot, window.devicePixelRatio || 1);
  }

  function loop(now: number): void {
    if (stopped) return;
    raf = requestAnimationFrame(loop);
    // Coming back to a sleeping tab picks up where it left off.
    const real = Math.min(100, Math.max(0, now - last)); last = now;
    if (wantsSize) resize();
    scene.tick(panel.hidden ? real * (phase === 'call' ? 1 : speed) : 0, real);
    if (phase === 'ride' && scene.film && scene.time >= scene.film.length) { phase = 'after'; replaying = false; sync(); }
    speak(); scene.draw();
  }

  const onResize = (): void => { wantsSize = true; };
  const onKey = (e: KeyboardEvent): void => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape' && !panel.hidden) showPanel(false);
    const at = ['1', '2', '3'].indexOf(e.key);
    if (at >= 0 && panel.hidden) ride(CALLS[at]!);
  };
  window.addEventListener('resize', onResize); window.addEventListener('keydown', onKey);
  const unhop = reloadOnHop(JOUST_LAB_HASH);
  share(); dress(); wait();
  raf = requestAnimationFrame(loop);
  return { root, match: () => match, phase: () => phase, stop: () => {
    stopped = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); window.removeEventListener('keydown', onKey); unhop(); root.remove(); style.remove();
  } };
}
