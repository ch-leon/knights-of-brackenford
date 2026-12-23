// src/labs/knights/melee/boot.ts — `/#meleelab`: place four knights, then shout at them.
//
// Saves nothing. The address carries the teams, where yours stand and the seed, so a good one can be
// sent to someone: #meleelab?team=torra,cael,pip,osric&place=fbsf&seed=12
import { HOUSES, KNIGHT_IDS, KNIGHTS, PORTRAITS, STAT_IDS, type KnightId } from '../../../art/knights';
import {
  canShout, fightBeat, formOn, formWord, MELEE_TUNING, meleeInfo, POST_INFO, POSTS, SHOUT_INFO, SHOUTS, TEAM, whyItWent, type Melee, type Post, type Shout, type Side,
} from '../../../knights/melee';
import { button, choice, h, labLink, picture, reloadOnHop } from '../controls';
import { css } from '../joust/backdrop';
import { KNIGHTS_LAB_HASH, MELEE_LAB_HASH } from '../route';
import { KNIGHTS_LAB_CSS } from '../style';
import { MeleeScene } from './scene';
import { boutFromHash, hashFor, HOUSE, meleeFor, nextSeed, rivalsOf, rumourFor, suggested, type Bout } from './state';
import { MELEE_LAB_CSS } from './style';

/** Placing your four, watching them, then reading how it went. */
type Phase = 'place' | 'fight' | 'after';
const SPEEDS = [1, 1.5, 2] as const;
const SHORT: Readonly<Record<Post, string>> = { front: 'Front', flank: 'Side', banner: 'Banner' };

export interface MeleeLab { root: HTMLElement; melee(): Melee; phase(): Phase; stop(): void }

export function bootMeleeLab(): MeleeLab {
  document.title = 'Melee lab · Knights of Brackenford';
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let bout: Bout = boutFromHash(location.hash, nextSeed(Date.now() % 99999)), melee = meleeFor(bout), shown = melee, phase: Phase = 'place';
  let speed: (typeof SPEEDS)[number] = 1, paused = false, next: Shout | null = null, script: (Shout | null)[] | null = null, stopped = false, told = false, wantsSize = true, raf = 0, last = performance.now();

  // ── Along the top ────────────────────────────────────────────────────────
  const badge = h('b', { class: 'ml-badge' }), sub = h('span', { class: 'ml-sub' });
  const teams = { left: h('div', { class: 'ml-team', attrs: { role: 'group', 'aria-label': 'Your knights' } }), right: h('div', { class: 'ml-team ml-right', attrs: { role: 'group', 'aria-label': 'The rivals' } }) };
  const speedButton = button('1×', () => { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!; sync(); });
  const pauseButton = button('Pause', () => { paused = !paused; sync(); }), teamsButton = button('Teams', () => showPanel(panel.hidden), { attrs: { 'aria-expanded': 'false', 'aria-controls': 'ml-panel' } });
  const top = h('header', { class: 'ml-top' }, labLink('Art lab', KNIGHTS_LAB_HASH, 'Go to the art lab'), teams.left, h('div', { class: 'ml-mid' }, badge, sub), teams.right, speedButton, pauseButton, teamsButton);
  const caller = h('p', { class: 'ml-caller', attrs: { 'aria-live': 'polite' } });

  // ── The dock: where they stand, what you shout, then why ─────────────────
  const cards = h('div', { class: 'ml-dock ml-place' });
  const prompt = h('b'), hint = h('span');
  const shoutButtons = SHOUTS.map((s, i) => {
    const { name, gain, risk } = SHOUT_INFO[s];
    return button(h('span', { class: 'ml-face' }, h('b', { text: name }), h('small', { class: 'ml-gain', text: gain }), h('small', { class: 'ml-risk', text: risk })), () => shout(s),
      { class: 'ml-shout', attrs: { 'data-shout': s, 'aria-pressed': 'false', 'aria-label': `${name} ${gain}. ${risk}.`, 'aria-keyshortcuts': String(i + 1) } });
  });
  const shoutDock = h('div', { class: 'ml-dock ml-shouts' }, h('p', { class: 'ml-prompt' }, prompt, hint), ...shoutButtons);
  const why = h('ul', { class: 'ml-why', attrs: { 'aria-label': 'Why it went that way' } });
  const afterDock = h('div', { class: 'ml-dock ml-after' }, why, h('div', { class: 'ml-buttons' }, button('Replay', () => replay()), button('Same again', () => rebook(bout)), button('New fight', () => rebook({ ...bout, seed: nextSeed(bout.seed) }), { class: 'ml-go' })));

  // ── Whose side everyone is on ────────────────────────────────────────────
  let draft: KnightId[] = [...bout.team];
  const count = h('span');
  const picks = KNIGHT_IDS.map((id) => {
    const k = KNIGHTS[id], stats = STAT_IDS.map((s) => `${{ strength: 'Str', speed: 'Spd', defense: 'Def', melee: 'Mel', archery: 'Arc', piety: 'Pie' }[s]} ${k.stats[s]}`).join(' · ');
    return { id, b: button(picture(PORTRAITS[id]), () => { draft = draft.includes(id) ? draft.filter((x) => x !== id) : draft.length < TEAM ? [...draft, id] : draft; showDraft(); }, { class: 'ml-pick', attrs: { 'aria-pressed': 'false', 'aria-label': `${k.name}, ${k.order}. ${stats}` } }), stats };
  });
  for (const { id, b, stats } of picks) b.append(h('span', {}, h('b', { text: KNIGHTS[id].name }), h('small', { text: KNIGHTS[id].order })), h('small', { class: 'ml-stats', text: stats }));
  const useTeam = button('Use this team', () => { showPanel(false); rebook({ ...bout, team: draft, placing: suggested(draft) }); }, { class: 'ml-go' });
  const panel = h('section', { class: 'ml-panel', attrs: { id: 'ml-panel', role: 'dialog', 'aria-label': 'Choose your four', tabindex: '-1' } },
    h('h2', { text: 'Choose your four. The rest are against you.' }), h('div', { class: 'ml-pool' }, ...picks.map((p) => p.b)), h('div', { class: 'ml-foot' }, count, button('Close', () => showPanel(false)), useTeam));
  panel.hidden = true;

  const canvas = h('canvas', { attrs: { role: 'img' } }), stage = h('div', { class: 'ml-stage' }, canvas), scene = new MeleeScene(canvas, still);
  const root = h('main', { class: 'kl ml' }, stage, top, caller, cards, shoutDock, afterDock, panel), style = h('style', { text: KNIGHTS_LAB_CSS + MELEE_LAB_CSS });
  document.head.append(style); document.body.append(root);

  // ── The fight ────────────────────────────────────────────────────────────
  const share = (): void => history.replaceState(null, '', location.pathname + location.search + hashFor(bout));
  function rebook(to: Bout): void {
    bout = to; melee = shown = meleeFor(bout); phase = 'place'; next = null; script = null; paused = false;
    share(); dress(); scene.ready(melee, true); sync();
  }
  /** Move one knight without losing the button under the finger. */
  function stand(i: number, post: Post): void {
    bout = { ...bout, placing: bout.placing.map((p, n) => (n === i ? post : p)) }; melee = shown = meleeFor(bout); share(); scene.ready(melee, true); sync();
  }
  function begin(): void { if (phase !== 'place') return; phase = 'fight'; paused = false; next = null; step(); }
  function step(): void {
    const at = melee.beats.length, called = script ? (script[at] ?? null) : next && canShout(melee, 'left', next) ? next : null;
    if (!script) next = null;
    shown = melee; melee = fightBeat(melee, { left: called }); scene.play(shown, melee); sync();
  }
  function shout(s: Shout): void {
    if (phase !== 'fight' || script || !panel.hidden || (next !== s && !canShout(melee, 'left', s))) return;
    next = next === s ? null : s; sync();
  }
  function replay(): void {
    if (phase !== 'after') return;
    // Rivals decide from the same dice, so your shouts are all a replay needs.
    script = melee.beats.map((b) => b.shouts.left); melee = shown = meleeFor(bout); phase = 'fight'; step();
  }

  // ── What the screen says ─────────────────────────────────────────────────
  const plates = new Map<string, HTMLElement>();
  function dress(): void {
    plates.clear();
    for (const side of ['left', 'right'] as const) {
      const made = melee.men.filter((k) => k.side === side).map((k) => {
        const node = h('span', { class: 'ml-man', attrs: { role: 'img', title: `${k.who.name}, ${k.who.order}` } }, picture(PORTRAITS[k.who.id as KnightId]), h('i'));
        node.style.setProperty('--cloth', css(HOUSES[HOUSE[side]].cloth)); plates.set(k.who.id, node); return node;
      });
      teams[side].replaceChildren(...made);
    }
    cards.replaceChildren(...bout.team.map((id, i) => {
      const word = formWord(formOn(bout.seed, id)), posts = choice(`Where ${KNIGHTS[id].name} stands`, POSTS, (p) => ({ face: SHORT[p], label: `${POST_INFO[p].name}. ${POST_INFO[p].job}. Wants ${POST_INFO[p].wants}.` }), (p) => { posts.show(p); stand(i, p); }, 'ml-posts');
      posts.show(bout.placing[i]!);
      return h('div', { class: 'ml-card' }, h('div', { class: 'ml-who' }, picture(PORTRAITS[id]), h('span', {}, h('b', { text: KNIGHTS[id].name }), h('small', { ...(word ? { class: formOn(bout.seed, id) > 0 ? 'is-good' : 'is-bad' } : {}), text: word ? `${KNIGHTS[id].order}. ${word}` : KNIGHTS[id].order }))), posts.node);
    }), h('div', { class: 'ml-go-stack' }, button('New seed', () => rebook({ ...bout, seed: nextSeed(bout.seed) })), button('Sound the horn', () => begin(), { class: 'ml-go' })));
  }
  function showDraft(): void {
    for (const { id, b } of picks) { b.setAttribute('aria-pressed', String(draft.includes(id))); b.disabled = !draft.includes(id) && draft.length >= TEAM; }
    count.textContent = draft.length === TEAM ? `Against ${rivalsOf(draft).map((id) => KNIGHTS[id].name).join(', ')}` : `Choose ${TEAM - draft.length} more`;
    useTeam.disabled = draft.length !== TEAM;
  }
  function showPanel(open: boolean): void {
    if (open) { draft = [...bout.team]; showDraft(); }
    const had = panel.contains(document.activeElement);
    panel.hidden = !open; teamsButton.setAttribute('aria-expanded', String(open)); sync();
    if (open) panel.focus({ preventScroll: true }); else if (had) teamsButton.focus({ preventScroll: true });
  }
  function sync(): void {
    const busy = !panel.hidden, info = meleeInfo(melee), v = melee.verdict, latest = melee.beats[melee.beats.length - 1];
    cards.hidden = busy || phase !== 'place'; shoutDock.hidden = busy || phase !== 'fight'; afterDock.hidden = busy || phase !== 'after'; caller.hidden = busy;
    badge.textContent = phase === 'after' && v ? (v.winner === 'left' ? 'You win!' : 'You lose') : phase === 'place' ? 'The melee' : script ? 'Replay' : 'Fight!'; badge.classList.toggle('is-hot', phase === 'after');
    sub.textContent = phase === 'place' ? `Seed ${bout.seed}` : `Beat ${info.number} of ${MELEE_TUNING.beats}`;
    caller.textContent = phase === 'place' ? rumourFor(bout).text : ((scene.told ? latest : shown.beats[shown.beats.length - 1])?.headline ?? 'Here we go.');
    speedButton.textContent = `${speed}×`; speedButton.setAttribute('aria-label', `Speed ${speed} times. Tap to change.`);
    pauseButton.textContent = paused ? 'Play' : 'Pause'; pauseButton.disabled = phase !== 'fight';
    const left = info.shouts.left - (next ? 1 : 0);
    prompt.textContent = script ? 'As it happened' : melee.verdict ? 'Nearly there' : left === 0 ? (next ? 'Last one!' : 'No shouts left') : `${left} ${left === 1 ? 'shout' : 'shouts'} left`;
    hint.textContent = script ? 'Your shouts, played again.' : melee.verdict ? 'Too late to shout now.' : next ? 'They will hear it next beat.' : left ? 'Pick your moment.' : 'They are on their own now.';
    shoutButtons.forEach((b, i) => { const s = SHOUTS[i]!; b.setAttribute('aria-pressed', String(script ? latest?.shouts.left === s : next === s)); b.disabled = script !== null || (next !== s && !canShout(melee, 'left', s)); });
    if (phase === 'after') why.replaceChildren(...whyItWent(melee).map((text) => h('li', { text })));
    told = scene.told;
    const from = phase === 'fight' && !told ? shown : melee, winner = (side: Side): number => from.men.filter((k) => k.side === side && k.wind > 0).length;
    for (const k of from.men) {
      const node = plates.get(k.who.id)!, wind = k.wind / k.full;
      node.style.setProperty('--wind', String(wind)); node.classList.toggle('is-low', wind < 0.35); node.classList.toggle('is-down', wind <= 0);
      node.setAttribute('aria-label', `${k.who.name}, ${k.who.order}, ${wind <= 0 ? 'on the floor' : wind < 0.35 ? 'nearly done' : 'still going'}`);
    }
    canvas.setAttribute('aria-label', `The field. ${winner('left')} of yours standing, ${winner('right')} of theirs. ${caller.textContent}`);
    wantsSize = true;
  }

  function resize(): void {
    wantsSize = false;
    const dock = [cards, shoutDock, afterDock].find((d) => !d.hidden);
    if (dock) scene.resize(stage.clientWidth, stage.clientHeight, top.getBoundingClientRect().bottom, dock.getBoundingClientRect().top, window.devicePixelRatio || 1);
  }
  function loop(now: number): void {
    if (stopped) return;
    raf = requestAnimationFrame(loop);
    // Coming back to a sleeping tab picks up where it left off.
    const real = Math.min(100, Math.max(0, now - last)); last = now;
    if (wantsSize) resize();
    scene.tick(!panel.hidden || (paused && phase === 'fight') ? 0 : real * (phase === 'fight' ? speed : 1));
    if (scene.told !== told) sync();
    if (phase === 'fight' && scene.done) { if (melee.verdict) { phase = 'after'; script = null; sync(); } else step(); }
    scene.draw();
  }

  const onResize = (): void => { wantsSize = true; };
  const onKey = (e: KeyboardEvent): void => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape' && !panel.hidden) showPanel(false);
    const at = SHOUTS[Number(e.key) - 1];
    if (at) shout(at);
  };
  window.addEventListener('resize', onResize); window.addEventListener('keydown', onKey);
  const unhop = reloadOnHop(MELEE_LAB_HASH);
  share(); dress(); scene.ready(melee, true); sync();
  raf = requestAnimationFrame(loop);
  return { root, melee: () => melee, phase: () => phase, stop: () => {
    stopped = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); window.removeEventListener('keydown', onKey); unhop(); root.remove(); style.remove();
  } };
}
