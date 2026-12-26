// src/knights/melee/screen/screen.ts — the melee as a screen: any eight knights, a placing, then a call for every beat.
//
// It shows a melee and asks for calls. It never fights a beat itself: each call goes to `onCall`, which
// plays it, saves it, and hands back the melee as it then stands. So a reload part way through opens on
// the same fight, and nothing already shouted can be taken back.
import { withReaction } from '../../../art/knights/reaction';
import { HOUSES, type Figure, type HouseId } from '../../../art/knights';
import { el } from '../../../ui/dom';
import {
  bestPlacing, canShout, formOn, formWord, MELEE_TUNING, meleeInfo, muster as mustered, musterCall, musterCalls, placingCall, POST_INFO, POSTS, rumourAt, SHOUT_INFO, SHOUTS, startMelee, WAIT, whyItWent,
  type Melee, type Muster, type Placing, type Post, type Shout, type Side,
} from '..';
import { css } from '../../joust/backdrop';
import { likeness, tap } from '../../joust/hud';
import { JOUST_CSS } from '../../joust/style';
import { MeleeScene } from './scene';
import { MELEE_CSS } from './style';

export const SPEEDS = [1, 1.5, 2] as const;
export type Speed = (typeof SPEEDS)[number];
/** Placing your four, watching them, then reading how it went. */
export type Phase = 'place' | 'fight' | 'after';

export interface MeleeScreenOptions {
  /** The melee to fight, fresh or picked up part way. The player is on the left. Everyone wears their `house`. */
  muster: Muster;
  /** What each of the eight looks like, by id: named knights, hired ones and rivals will all do. */
  figures: Readonly<Record<string, Figure>>;
  /** Small print before the horn, such as the competition's name. */
  occasion?: string;
  /**
   * The player has placed their four, or it is time for the next beat. Play the call, save it, and return the
   * melee. Only then is it shown. Null if it could not be saved: the fight waits, and the call is asked for again.
   */
  onCall(call: string, muster: Muster): Muster | null;
  /** Where the four start out before the player moves them. The best use of them, two at the front, unless told otherwise. */
  placing?: Placing;
  /** Told whenever the player moves somebody. */
  onPlacing?(placing: Placing): void;
  /** What can be done once it is decided. The last one is the main button. */
  endings: readonly { label: string; act(muster: Muster): void }[];
  speed?: Speed;
  onSpeed?(speed: Speed): void;
  /** Extra buttons either end of the top strip. */
  tools?: { start?: readonly Node[]; end?: readonly Node[] };
}

export interface MeleeScreen {
  root: HTMLElement;
  muster(): Muster;
  phase(): Phase;
  /** Bring on another melee. */
  load(muster: Muster, figures: Readonly<Record<string, Figure>>, occasion?: string, placing?: Placing): void;
  /** Hold everything and clear the buttons away, while something is open over the field. */
  pause(on: boolean): void;
  close(): void;
}

const SHORT: Readonly<Record<Post, string>> = { front: 'Front', flank: 'Side', banner: 'Banner' };
const SIDES: readonly Side[] = ['left', 'right'];

/** Checked before anything is on the page, so a mistake leaves nothing behind. */
function fightable(m: Muster, figures: Readonly<Record<string, Figure>>): Muster {
  if (m.melee?.verdict) throw new Error('This melee is over: there is nothing left to fight');
  for (const { id, name, house } of [...m.yours, ...m.theirs]) {
    if (!figures[id]) throw new Error(`Nobody knows what ${name} looks like`);
    if (!(house in HOUSES)) throw new Error(`No such colours: ${house}`);
  }
  return m;
}
/** What `onCall` gave back, checked: the same melee, with this one call added. */
function played(before: Muster, call: string, after: Muster): Muster {
  const calls = musterCalls(after);
  if (after.seed !== before.seed || calls.length !== musterCalls(before).length + 1 || calls[calls.length - 1] !== call) throw new Error('onCall must play exactly the call that was made');
  return after;
}

export function openMelee(host: HTMLElement, o: MeleeScreenOptions): MeleeScreen {
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const usual = (m: Muster): Placing => bestPlacing(m.yours, { front: 2, flank: 1, banner: 1 });
  let now = fightable(o.muster, o.figures), { figures, occasion = '' } = o, placing = o.placing ?? usual(now), speed: Speed = o.speed ?? 1;
  /** `melee` is the beat on screen as it ends, and `shown` as it began. In a replay both run behind `now`. */
  let melee: Melee, shown: Melee, phase: Phase = 'place';
  let paused = false, covered = false, unsaved = false, next: Shout | null = null, replaying: { muster: Muster; calls: readonly string[] } | null = null;
  let told = false, wantsSize = true, closed = false, raf = 0, last = performance.now();

  // ── Along the top ────────────────────────────────────────────────────────
  const badge = el('b', { class: 'ml-badge' }), sub = el('span', { class: 'ml-sub' });
  const teams = { left: el('div', { class: 'ml-team', attrs: { role: 'group' } }), right: el('div', { class: 'ml-team ml-right', attrs: { role: 'group' } }) };
  const speedButton = tap('1×', () => { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!; o.onSpeed?.(speed); sync(); });
  const pauseButton = tap('Pause', () => { if (phase !== 'fight') return; paused = !paused; unsaved = false; sync(); }, { class: 'ml-pause' });
  const top = el('header', { class: 'ml-top' }, ...(o.tools?.start ?? []), teams.left, el('div', { class: 'ml-mid' }, badge, sub), teams.right, speedButton, pauseButton, ...(o.tools?.end ?? []));
  const caller = el('p', { class: 'ml-caller', attrs: { 'aria-live': 'polite' } });

  // ── The dock: where they stand, what you shout, then why ─────────────────
  const cards = el('div', { class: 'ml-dock ml-place' }), prompt = el('b'), hint = el('span');
  const shoutButtons = SHOUTS.map((s, i) => {
    const { name, gain, risk } = SHOUT_INFO[s];
    return tap(el('span', { class: 'ml-face' }, el('b', { text: name }), el('small', { class: 'ml-gain', text: gain }), el('small', { class: 'ml-risk', text: risk })), () => shout(s),
      { class: 'ml-shout', attrs: { 'data-shout': s, 'aria-pressed': 'false', 'aria-label': `${name} ${gain}. ${risk}.`, 'aria-keyshortcuts': String(i + 1) } });
  });
  const shoutDock = el('div', { class: 'ml-dock ml-shouts' }, el('p', { class: 'ml-prompt' }, prompt, hint), ...shoutButtons);
  const why = el('ul', { class: 'ml-why', attrs: { 'aria-label': 'Why it went that way' } });
  const endings = o.endings.map(({ label, act }, i) => tap(label, () => { if (phase === 'after') act(now); }, i === o.endings.length - 1 ? { class: 'ml-go' } : {}));
  const afterDock = el('div', { class: 'ml-dock ml-after' }, why, el('div', { class: 'ml-buttons' }, tap('Replay', () => replay()), ...endings));

  const canvas = el('canvas', { attrs: { role: 'img' } }), stage = el('div', { class: 'ml-stage' }, canvas), scene = new MeleeScene(canvas, still);
  const root = el('main', { class: 'jl ml' }, stage, top, caller, cards, shoutDock, afterDock), style = el('style', { text: JOUST_CSS + MELEE_CSS });

  // ── The fight ────────────────────────────────────────────────────────────
  /** Everyone in their places, before anybody has swung. */
  const lineUp = (m: Muster, at: Placing): Melee => startMelee({ seed: m.seed, left: { team: m.yours, placing: at }, right: { team: m.theirs, placing: m.against } });

  function start(): void {
    phase = now.melee ? 'fight' : 'place'; next = null; replaying = null; unsaved = false;
    // One picked up part way waits, so nobody comes back to find it half over.
    paused = now.melee !== null;
    melee = shown = now.melee ?? lineUp(now, placing);
    dress(); scene.ready(melee, phase === 'place'); sync();
  }
  /** Move one knight without losing the button under the finger. */
  function stand(i: number, post: Post): void {
    if (phase !== 'place') return;
    placing = placing.map((p, n) => (n === i ? post : p)); o.onPlacing?.(placing);
    melee = shown = lineUp(now, placing); scene.ready(melee, true); sync();
  }
  /** Hand a call over. False if it wasn't saved, or whoever was asked closed the screen. */
  function make(call: string): boolean {
    const after = o.onCall(call, now);
    if (closed) return false;
    unsaved = !after;
    if (after) now = played(now, call, after);
    return after !== null;
  }
  function begin(): void {
    if (phase !== 'place' || covered) return;
    if (!make(placingCall(placing))) { if (!closed) sync(); return; }
    phase = 'fight'; paused = false; next = null; melee = shown = now.melee!; step();
  }
  function step(): void {
    if (replaying) {
      const { muster, calls } = replaying, [call, ...rest] = calls, after = musterCall(muster, call!);
      replaying = { muster: after, calls: rest }; shown = melee; melee = after.melee!;
    } else {
      if (!make(next && canShout(now.melee!, 'left', next) ? next : WAIT)) { if (!closed) { paused = true; sync(); } return; }
      next = null; shown = melee; melee = now.melee!;
    }
    scene.play(shown, melee); sync();
  }
  function shout(s: Shout): void {
    if (phase !== 'fight' || replaying || covered || (next !== s && !canShout(melee, 'left', s))) return;
    next = next === s ? null : s; sync();
  }
  function replay(): void {
    if (phase !== 'after' || covered) return;
    const [placed, ...calls] = musterCalls(now), muster = musterCall(mustered(now.seed, now.yours, now.theirs), placed);
    replaying = { muster, calls }; melee = shown = muster.melee!; phase = 'fight'; paused = false; dressTeams(); step();
  }

  // ── What the screen says ─────────────────────────────────────────────────
  const plates = new Map<string, HTMLElement>();
  function dressTeams(): void {
    const winner = phase === 'after' ? melee.verdict?.winner : undefined;
    const cast = winner ? Object.fromEntries(melee.men.map(({ who, side }) =>
      [who.id, withReaction(figures[who.id]!, winner === side ? 'victory' : 'defeat')])) : figures;
    scene.dress(melee, cast);
    plates.clear();
    for (const side of SIDES) {
      const men = melee.men.filter((k) => k.side === side), house = HOUSES[men[0]!.who.house as HouseId];
      teams[side].setAttribute('aria-label', side === 'left' ? 'Your knights' : `The rivals, ${house.name}`);
      teams[side].replaceChildren(...men.map(({ who }) => {
        const node = el('span', { class: 'ml-man', attrs: { role: 'img', title: `${who.name}, ${who.order}` } }, likeness(cast[who.id]!, who.house as HouseId), el('i'));
        node.style.setProperty('--cloth', css(house.cloth)); plates.set(who.id, node); return node;
      }));
    }
  }
  function dress(): void {
    dressTeams();
    cards.replaceChildren(...now.yours.map((who, i) => {
      const form = formOn(now.seed, who.id), word = formWord(form);
      const posts = POSTS.map((p) => tap(SHORT[p], () => { stand(i, p); press(); }, { attrs: { 'data-post': p, 'aria-label': `${POST_INFO[p].name}. ${POST_INFO[p].job}. Wants ${POST_INFO[p].wants}.` } }));
      const press = (): void => posts.forEach((b, n) => b.setAttribute('aria-pressed', String(placing[i] === POSTS[n])));
      press();
      return el('div', { class: 'ml-card' },
        el('div', { class: 'ml-who' }, likeness(figures[who.id]!, who.house as HouseId), el('span', {}, el('b', { text: who.name }), el('small', { ...(word ? { class: form > 0 ? 'is-good' : 'is-bad' } : {}), text: word ? `${who.order}. ${word}` : who.order }))),
        el('div', { class: 'ml-posts', attrs: { role: 'group', 'aria-label': `Where ${who.name} stands` } }, ...posts));
    }), tap('Sound the horn', () => begin(), { class: 'ml-go ml-horn' }));
  }

  function line(): string {
    if (unsaved) return 'That could not be saved, so nobody has moved. Try again.';
    if (phase === 'place') return rumourAt(now).text;
    const from = scene.told ? melee : shown;
    return from.beats[from.beats.length - 1]?.headline ?? 'Here we go.';
  }
  function sync(): void {
    const info = meleeInfo(melee), v = melee.verdict, latest = melee.beats[melee.beats.length - 1];
    cards.hidden = covered || phase !== 'place'; shoutDock.hidden = covered || phase !== 'fight'; afterDock.hidden = covered || phase !== 'after'; caller.hidden = covered;
    badge.textContent = phase === 'after' && v ? (v.winner === 'left' ? 'You win!' : 'You lose') : phase === 'place' ? 'The melee' : replaying ? 'Replay' : 'Fight!'; badge.classList.toggle('is-hot', phase === 'after');
    sub.textContent = phase === 'place' ? occasion : `Beat ${info.number} of ${MELEE_TUNING.beats}`;
    caller.textContent = line();
    speedButton.textContent = `${speed}×`; speedButton.setAttribute('aria-label', `Speed ${speed} times. Tap to change.`);
    pauseButton.textContent = paused ? 'Play' : 'Pause'; pauseButton.disabled = phase !== 'fight'; pauseButton.classList.toggle('ml-go', paused && phase === 'fight');
    const left = info.shouts.left - (next ? 1 : 0), over = v !== null;
    prompt.textContent = replaying ? 'As it happened' : over ? 'Nearly there' : left === 0 ? (next ? 'Last one!' : 'No shouts left') : `${left} ${left === 1 ? 'shout' : 'shouts'} left`;
    hint.textContent = replaying ? 'Your shouts, played again.' : over ? 'Too late to shout now.' : paused ? 'Tap Play to carry on.' : next ? 'They will hear it next beat.' : left ? 'Pick your moment.' : 'They are on their own now.';
    shoutButtons.forEach((b, i) => { const s = SHOUTS[i]!; b.setAttribute('aria-pressed', String(replaying ? latest?.shouts.left === s : next === s)); b.disabled = replaying !== null || (next !== s && !canShout(melee, 'left', s)); });
    if (phase === 'after') why.replaceChildren(...whyItWent(melee).map((text) => el('li', { text })));
    told = scene.told;
    showWind(true);
    wantsSize = true;
  }
  // A fall and a second wind can occur in the same beat. The headline alone cannot time the plates.
  const displayed: number[] = [];
  function showWind(force = false): void {
    const up = { left: 0, right: 0 };
    let changed = force;
    melee.men.forEach((k, i) => {
      const wind = scene.wind(i);
      if (wind > 0) up[k.side]++;
      if (!force && displayed[i] === wind) return;
      changed = true; displayed[i] = wind;
      const node = plates.get(k.who.id)!;
      node.style.setProperty('--wind', String(wind)); node.classList.toggle('is-low', wind < 0.35); node.classList.toggle('is-down', wind <= 0);
      node.setAttribute('aria-label', `${k.who.name}, ${k.who.order}, ${wind <= 0 ? 'on the floor' : wind < 0.35 ? 'nearly done' : 'still going'}`);
    });
    if (changed) canvas.setAttribute('aria-label', `The field. ${up.left} of yours standing, ${up.right} of theirs. ${caller.textContent}`);
  }

  function resize(): void {
    wantsSize = false;
    const dock = [cards, shoutDock, afterDock].find((d) => !d.hidden);
    if (dock) scene.resize(stage.clientWidth, stage.clientHeight, top.getBoundingClientRect().bottom, dock.getBoundingClientRect().top, window.devicePixelRatio || 1);
  }
  function loop(at: number): void {
    if (closed) return;
    raf = requestAnimationFrame(loop);
    // Coming back to a sleeping tab picks up where it left off.
    const real = Math.min(100, Math.max(0, at - last)), held = covered || (paused && phase === 'fight' && !scene.waiting); last = at;
    if (wantsSize) resize();
    scene.tick(held ? 0 : real * (phase === 'fight' ? speed : 1));
    if (scene.told !== told) sync();
    else if (phase === 'fight' && !held) showWind();
    if (phase === 'fight' && !covered && !paused && (scene.done || scene.waiting)) { if (melee.verdict) { phase = 'after'; replaying = null; dressTeams(); sync(); } else step(); }
    if (!closed) scene.draw();
  }

  const onResize = (): void => { wantsSize = true; };
  const onKey = (e: KeyboardEvent): void => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const at = SHOUTS[Number(e.key) - 1];
    if (at) shout(at);
  };

  document.head.append(style); host.append(root);
  window.addEventListener('resize', onResize); window.addEventListener('keydown', onKey);
  start();
  raf = requestAnimationFrame(loop);
  return {
    root, muster: () => now, phase: () => phase,
    load(to, looks, title = occasion, at) { now = fightable(to, looks); figures = looks; occasion = title; placing = at ?? usual(to); start(); },
    pause(on) { covered = on; sync(); },
    close() {
      if (closed) return;
      closed = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); window.removeEventListener('keydown', onKey); root.remove(); style.remove();
    },
  };
}
