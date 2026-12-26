// src/knights/siege/screen/screen.ts — the wooden castle as a screen: any ten knights, a job for each of
// yours, then a call for every beat.
//
// It shows a siege and asks for calls, exactly as the melee's screen does. It never fights a beat itself:
// each call goes to `onCall`, which plays it, saves it, and hands back the siege as it then stands. So a
// reload part way through opens on the same one, and nothing already shouted can be taken back.
import { withReaction } from '../../../art/knights/reaction';
import { HOUSES, type Figure, type HouseId } from '../../../art/knights';
import { el } from '../../../ui/dom';
import { css } from '../../joust/backdrop';
import { likeness, tap } from '../../joust/hud';
import { JOUST_CSS } from '../../joust/style';
import { formOn } from '../../melee';
import { SPEEDS, type Speed } from '../../melee/screen';
import { MELEE_CSS } from '../../melee/screen/style';
import {
  bestJobs, canShout, fit, formWord, JOB_INFO, JOBS, jobsCall, rumourAt, SHOUT_INFO, SHOUTS, SIEGE_TUNING, siegeInfo, startSiege, storm as stormed, stormCall, stormCalls, USUAL, WAIT, whyItWent,
  type Camp, type Job, type Jobs, type Man, type Shout, type Siege, type Storm,
} from '..';
import { SiegeScene } from './scene';
import { SIEGE_CSS } from './style';

export { SPEEDS, type Speed };
/** Giving out the jobs, watching them, then reading how it went. */
export type Phase = 'jobs' | 'fight' | 'after';

export interface SiegeScreenOptions {
  /** The siege to fight, fresh or picked up part way. The player is outside. Everyone wears their `house`. */
  storm: Storm;
  /** What each of the ten looks like, by id: named knights, hired ones and rivals will all do. */
  figures: Readonly<Record<string, Figure>>;
  /** Small print before the horn, such as the competition's name. */
  occasion?: string;
  /**
   * The player has given out the jobs, or it is time for the next beat. Play the call, save it, and return the
   * siege. Only then is it shown. Null if it could not be saved: the fight waits, and the call is asked for again.
   */
  onCall(call: string, storm: Storm): Storm | null;
  /** Who does what before the player changes it. The best use of them, two on the ram, unless told otherwise. */
  jobs?: Jobs;
  /** Told whenever the player changes somebody's job. */
  onJobs?(jobs: Jobs): void;
  /** What can be done once it is decided. The last one is the main button. */
  endings: readonly { label: string; act(storm: Storm): void }[];
  speed?: Speed;
  onSpeed?(speed: Speed): void;
  /** Extra buttons either end of the top strip. */
  tools?: { start?: readonly Node[]; end?: readonly Node[] };
}

export interface SiegeScreen {
  root: HTMLElement;
  storm(): Storm;
  phase(): Phase;
  /** Bring on another siege. */
  load(storm: Storm, figures: Readonly<Record<string, Figure>>, occasion?: string, jobs?: Jobs): void;
  /** Hold everything and clear the buttons away, while something is open over the field. */
  pause(on: boolean): void;
  close(): void;
}

const SHORT: Readonly<Record<Job, string>> = { ram: 'Ram', bow: 'Bow', aid: 'Bucket', flag: 'Ladder' };
const CAMPS: readonly Camp[] = ['storm', 'hold'];

/** Checked before anything is on the page, so a mistake leaves nothing behind. */
function fightable(s: Storm, figures: Readonly<Record<string, Figure>>): Storm {
  if (s.siege?.verdict) throw new Error('This siege is over: there is nothing left to storm');
  for (const { id, name, house } of [...s.yours, ...s.theirs]) {
    if (!figures[id]) throw new Error(`Nobody knows what ${name} looks like`);
    if (!(house in HOUSES)) throw new Error(`No such colours: ${house}`);
  }
  return s;
}
/** What `onCall` gave back, checked: the same siege, with this one call added. */
function played(before: Storm, call: string, after: Storm): Storm {
  const calls = stormCalls(after);
  if (after.seed !== before.seed || calls.length !== stormCalls(before).length + 1 || calls[calls.length - 1] !== call) throw new Error('onCall must play exactly the call that was made');
  return after;
}

export function openSiege(host: HTMLElement, o: SiegeScreenOptions): SiegeScreen {
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const usual = (s: Storm): Jobs => bestJobs(s.yours, USUAL);
  let now = fightable(o.storm, o.figures), { figures, occasion = '' } = o, jobs = o.jobs ?? usual(now), chosen = 0, speed: Speed = o.speed ?? 1;
  /** `siege` is the beat on screen as it ends, and `shown` as it began. In a replay both run behind `now`. */
  let siege: Siege, shown: Siege, phase: Phase = 'jobs';
  let paused = false, covered = false, unsaved = false, next: Shout | null = null, replaying: { storm: Storm; calls: readonly string[] } | null = null;
  let told = false, wantsSize = true, closed = false, raf = 0, last = performance.now();

  // ── Along the top ────────────────────────────────────────────────────────
  const badge = el('b', { class: 'ml-badge' }), sub = el('span', { class: 'ml-sub' });
  const teams = { storm: el('div', { class: 'ml-team', attrs: { role: 'group' } }), hold: el('div', { class: 'ml-team ml-right', attrs: { role: 'group' } }) };
  const speedButton = tap('1×', () => { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!; o.onSpeed?.(speed); sync(); });
  const pauseButton = tap('Pause', () => { if (phase !== 'fight') return; paused = !paused; unsaved = false; sync(); }, { class: 'ml-pause' });
  const top = el('header', { class: 'ml-top' }, ...(o.tools?.start ?? []), teams.storm, el('div', { class: 'ml-mid' }, badge, sub), teams.hold, speedButton, pauseButton, ...(o.tools?.end ?? []));
  const caller = el('p', { class: 'ml-caller', attrs: { 'aria-live': 'polite' } });

  // ── The dock: who does what, what you shout, then why ────────────────────
  const cards = el('div', { class: 'ml-dock ml-place' }), prompt = el('b'), hint = el('span');
  let whoButtons: { b: HTMLButtonElement; job: HTMLElement }[] = [];
  const jobButtons = JOBS.map((job) => {
    const suits = el('small', { class: 'sg-suits' }), { name, job: does } = JOB_INFO[job];
    return { job, suits, b: tap(el('span', { class: 'ml-face' }, el('b', { text: name }), el('small', { text: does }), suits), () => give(job), { class: 'sg-job', attrs: { 'data-job': job } }) };
  });
  const shoutButtons = SHOUTS.map((s, i) => {
    const { name, gain, risk } = SHOUT_INFO[s];
    return tap(el('span', { class: 'ml-face' }, el('b', { text: name }), el('small', { class: 'ml-gain', text: gain }), el('small', { class: 'ml-risk', text: risk })), () => shout(s),
      { class: 'ml-shout', attrs: { 'data-shout': s, 'aria-pressed': 'false', 'aria-label': `${name} ${gain}. ${risk}.`, 'aria-keyshortcuts': String(i + 1) } });
  });
  const shoutDock = el('div', { class: 'ml-dock ml-shouts' }, el('p', { class: 'ml-prompt' }, prompt, hint), ...shoutButtons);
  const why = el('ul', { class: 'ml-why', attrs: { 'aria-label': 'Why it went that way' } });
  const endings = o.endings.map(({ label, act }, i) => tap(label, () => { if (phase === 'after') act(now); }, i === o.endings.length - 1 ? { class: 'ml-go' } : {}));
  const afterDock = el('div', { class: 'ml-dock ml-after' }, why, el('div', { class: 'ml-buttons' }, tap('Replay', () => replay()), ...endings));

  const canvas = el('canvas', { attrs: { role: 'img' } }), stage = el('div', { class: 'ml-stage' }, canvas), scene = new SiegeScene(canvas, still);
  const root = el('main', { class: 'jl ml sg' }, stage, top, caller, cards, shoutDock, afterDock), style = el('style', { text: JOUST_CSS + MELEE_CSS + SIEGE_CSS });

  // ── The siege ────────────────────────────────────────────────────────────
  /** Everyone in their places, before anybody has knocked. */
  const lineUp = (s: Storm, so: Jobs): Siege => startSiege({ seed: s.seed, storm: { team: s.yours, jobs: so }, hold: { team: s.theirs, posts: s.against } });
  const waitForJobs = (): void => { siege = shown = lineUp(now, jobs); scene.ready(siege, true, now.yours[chosen]!.id); sync(); };

  function start(): void {
    phase = now.siege ? 'fight' : 'jobs'; next = null; replaying = null; unsaved = false;
    // One picked up part way waits, so nobody comes back to find it half over.
    paused = now.siege !== null;
    siege = shown = now.siege ?? lineUp(now, jobs);
    dress();
    if (now.siege) { scene.ready(siege, false); sync(); } else waitForJobs();
  }
  function choose(i: number): void { if (phase !== 'jobs') return; chosen = i; waitForJobs(); }
  function give(job: Job): void {
    if (phase !== 'jobs') return;
    jobs = jobs.map((j, n) => (n === chosen ? job : j)); o.onJobs?.(jobs); waitForJobs();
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
    if (phase !== 'jobs' || covered) return;
    if (!make(jobsCall(jobs))) { if (!closed) sync(); return; }
    phase = 'fight'; paused = false; next = null; siege = shown = now.siege!; step();
  }
  function step(): void {
    if (replaying) {
      const { storm, calls } = replaying, [call, ...rest] = calls, after = stormCall(storm, call!);
      replaying = { storm: after, calls: rest }; shown = siege; siege = after.siege!;
    } else {
      if (!make(next && canShout(now.siege!, next) ? next : WAIT)) { if (!closed) { paused = true; sync(); } return; }
      next = null; shown = siege; siege = now.siege!;
    }
    scene.play(shown, siege); sync();
  }
  function shout(s: Shout): void {
    if (phase !== 'fight' || replaying || covered || (next !== s && !canShout(siege, s))) return;
    next = next === s ? null : s; sync();
  }
  function replay(): void {
    if (phase !== 'after' || covered) return;
    const [given, ...calls] = stormCalls(now), storm = stormCall(stormed(now.seed, now.yours, now.theirs), given);
    replaying = { storm, calls }; siege = shown = storm.siege!; phase = 'fight'; paused = false; dressTeams(); step();
  }

  // ── What the screen says ─────────────────────────────────────────────────
  const plates = new Map<string, HTMLElement>();
  function dressTeams(): void {
    const winner = phase === 'after' ? siege.verdict?.winner : undefined;
    const cast = winner ? Object.fromEntries(siege.men.map(({ who, camp }) =>
      [who.id, withReaction(figures[who.id]!, winner === camp ? 'victory' : 'defeat')])) : figures;
    scene.dress(siege, cast);
    plates.clear();
    for (const camp of CAMPS) {
      const men = siege.men.filter((k) => k.camp === camp), house = HOUSES[men[0]!.who.house as HouseId];
      teams[camp].setAttribute('aria-label', camp === 'storm' ? 'Your knights' : `The rivals, ${house.name}`);
      teams[camp].replaceChildren(...men.map(({ who }) => {
        const node = el('span', { class: 'ml-man', attrs: { role: 'img', title: `${who.name}, ${who.order}` } }, likeness(cast[who.id]!, who.house as HouseId), el('i'));
        node.style.setProperty('--cloth', css(house.cloth)); plates.set(who.id, node); return node;
      }));
    }
  }
  function dress(): void {
    dressTeams();
    whoButtons = now.yours.map((who, i) => {
      const form = formOn(now.seed, who.id), word = formWord(form), job = el('em');
      const words = el('span', {}, el('b', { text: who.name }), job, el('small', { ...(word ? { class: form > 0 ? 'is-good' : 'is-bad' } : {}), text: word ? `${who.order}. ${word}` : who.order }));
      const b = tap(likeness(figures[who.id]!, who.house as HouseId), () => choose(i), { class: 'sg-who' }); b.append(words);
      return { b, job };
    });
    cards.replaceChildren(
      el('div', { class: 'sg-five', attrs: { role: 'group', 'aria-label': 'Whose job to pick' } }, ...whoButtons.map(({ b }) => b)),
      el('div', { class: 'sg-jobs' }, ...jobButtons.map(({ b }) => b), tap('Sound the horn', () => begin(), { class: 'ml-go ml-horn' })));
  }
  /** Both rows of the dock: everybody's job, and how the chosen one would be at each. */
  function syncJobs(): void {
    whoButtons.forEach(({ b, job }, i) => {
      const { name, order } = now.yours[i]!;
      b.setAttribute('aria-pressed', String(i === chosen)); job.textContent = SHORT[jobs[i]!];
      b.setAttribute('aria-label', `${name}, ${order}. ${JOB_INFO[jobs[i]!].name}.`);
    });
    const who = now.yours[chosen]!;
    for (const { b, job, suits } of jobButtons) {
      const { name, job: does, wants } = JOB_INFO[job], good = Math.round(fit(who, job));
      suits.textContent = `${wants}. ${who.name}: ${good}`; b.setAttribute('aria-pressed', String(jobs[chosen] === job));
      b.setAttribute('aria-label', `${name}. ${does}. Wants ${wants}, and ${who.name} is ${good} at it.`);
    }
  }

  function line(): string {
    if (unsaved) return 'That could not be saved, so nobody has moved. Try again.';
    if (phase === 'jobs') return rumourAt(now).text;
    const from = scene.told ? siege : shown;
    return from.beats[from.beats.length - 1]?.headline ?? 'Here we go.';
  }
  function sync(): void {
    const info = siegeInfo(siege), v = siege.verdict, latest = siege.beats[siege.beats.length - 1];
    if (phase === 'jobs') syncJobs();
    cards.hidden = covered || phase !== 'jobs'; shoutDock.hidden = covered || phase !== 'fight'; afterDock.hidden = covered || phase !== 'after'; caller.hidden = covered;
    badge.textContent = phase === 'after' && v ? (v.winner === 'storm' ? 'You took it!' : 'It still stands') : phase === 'jobs' ? 'The castle' : replaying ? 'Replay' : 'Storm it!'; badge.classList.toggle('is-hot', phase === 'after');
    sub.textContent = phase === 'jobs' ? occasion : `Beat ${info.number} of ${SIEGE_TUNING.beats}`;
    caller.textContent = line();
    speedButton.textContent = `${speed}×`; speedButton.setAttribute('aria-label', `Speed ${speed} times. Tap to change.`);
    pauseButton.textContent = paused ? 'Play' : 'Pause'; pauseButton.disabled = phase !== 'fight'; pauseButton.classList.toggle('ml-go', paused && phase === 'fight');
    const left = info.shouts - (next ? 1 : 0), over = v !== null;
    prompt.textContent = replaying ? 'As it happened' : over ? 'Nearly there' : left === 0 ? (next ? 'Last one!' : 'No shouts left') : `${left} ${left === 1 ? 'shout' : 'shouts'} left`;
    hint.textContent = replaying ? 'Your shouts, played again.' : over ? 'Too late to shout now.' : paused ? 'Tap Play to carry on.' : next ? 'They will hear it next beat.' : left ? 'Pick your moment.' : 'They are on their own now.';
    shoutButtons.forEach((b, i) => { const s = SHOUTS[i]!; b.setAttribute('aria-pressed', String(replaying ? latest?.shout === s : next === s)); b.disabled = replaying !== null || (next !== s && !canShout(siege, s)); });
    if (phase === 'after') why.replaceChildren(...whyItWent(siege).map((text) => el('li', { text })));
    told = scene.told;
    // The plates keep the old state until the beat has been seen.
    const men: readonly Man[] = (phase === 'fight' && !told ? shown : siege).men, up = (camp: Camp): number => men.filter((k) => k.camp === camp && k.wind > 0).length;
    for (const k of men) {
      const node = plates.get(k.who.id)!, wind = k.wind / k.full;
      node.style.setProperty('--wind', String(wind)); node.classList.toggle('is-low', wind < 0.35); node.classList.toggle('is-down', wind <= 0);
      node.setAttribute('aria-label', `${k.who.name}, ${k.who.order}, ${wind <= 0 ? 'out of it' : wind < 0.35 ? 'nearly done' : 'still going'}`);
    }
    canvas.setAttribute('aria-label', `The wooden castle. ${up('storm')} of yours still going, ${up('hold')} of theirs. Gate ${Math.round((told ? siege : shown).gate * 100)}% broken. ${caller.textContent}`);
    wantsSize = true;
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
    if (phase === 'fight' && !covered && !paused && (scene.done || scene.waiting)) { if (siege.verdict) { phase = 'after'; replaying = null; dressTeams(); sync(); } else step(); }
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
    root, storm: () => now, phase: () => phase,
    load(to, looks, title = occasion, so) { now = fightable(to, looks); figures = looks; occasion = title; jobs = so ?? usual(to); chosen = 0; start(); },
    pause(on) { covered = on; sync(); },
    close() {
      if (closed) return;
      closed = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); window.removeEventListener('keydown', onKey); root.remove(); style.remove();
    },
  };
}
