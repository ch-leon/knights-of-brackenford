// src/labs/knights/boot.ts — `/#knightslab`: the Knights of Brackenford art gallery.
//
// Opens before any career is read, like #artlab, and saves nothing. The address can carry a
// starting point: #knightslab?knight=iri&house=emerald&state=lanceCharge&mode=mounted&frame=4
import { beatAt, frameCount, HOUSES } from '../../art/knights';
import { isGesture } from '../../art/knights/gesture';
import { BRAND } from '../../brand';
import { FrameCache } from './canvas';
import { button, choice, h, housePicker, knightCard, knightPicker, labLink, modePicker, reloadOnHop, statePicker } from './controls';
import { RosterView } from './rosterView';
import { JOUST_LAB_HASH, KNIGHTS_LAB_HASH } from './route';
import { KnightStage } from './stage';
import { change, Playback, SHEETS, SPEEDS, stateFromHash, VIEWS, type Change, type LabState } from './state';
import { KNIGHTS_LAB_CSS } from './style';
import { VILLAGE_CSS } from './villageStyle';
import { VillageView } from './villageView';

const VIEW_NAMES = { knights: 'Knights', village: 'Village', roster: 'Roster' } as const;
const SHEET_NAMES = { cast: 'Cast', frames: 'Frames', horses: 'Horses', imported: 'Imported', prepare: 'Prepare', victory: 'Victory', defeat: 'Defeat' } as const;

export interface KnightsLab { root: HTMLElement; state(): LabState; send(c: Change): void; stop(): void }

export function bootKnightsLab(): KnightsLab {
  document.title = 'Knights lab · Knights of Brackenford';
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let s = stateFromHash(location.hash, !still);
  let dirty = true, wantsSize = true, villageHomed = false, last = performance.now(), raf = 0, stopped = false;
  const clock = new Playback(), frames = new FrameCache();
  const send = (c: Change): void => {
    const before = s;
    s = change(s, c);
    if (c.set === 'step') knights.travel(s, c.to);
    if (s.state !== before.state || c.set === 'step') clock.reset();
    if (s.view !== before.view || s.mode !== before.mode) wantsSize = true;
    sync();
  };

  // ── Knights ──────────────────────────────────────────────────────────────
  const views = choice('View', VIEWS, (v) => ({ face: VIEW_NAMES[v], label: VIEW_NAMES[v] }), (to) => send({ set: 'view', to }), 'kl-tabs');
  const who = [knightPicker((to) => send({ set: 'knight', to })), knightCard()] as const;
  const pose = modePicker((to) => send({ set: 'mode', to })), states = statePicker((to) => send({ set: 'state', to }));
  const colours = housePicker((to) => send({ set: 'house', to })), houseName = h('h3');
  const stageCanvas = h('canvas', { attrs: { role: 'img' } }), stageBox = h('div', { class: 'kl-box' }, stageCanvas);
  const knights = new KnightStage(stageCanvas, frames, () => { dirty = true; });
  const play = button('Pause', () => send({ set: 'playing', to: !s.playing }), { class: 'kl-play' });
  const speeds = choice('Speed', SPEEDS, (v) => ({ face: `${v}×`, label: `${v} times speed` }), (to) => send({ set: 'speed', to }), 'kl-tabs');
  const beat = h('b'), count = h('span'), readout = h('div', { class: 'kl-count' }, beat, count);
  for (const b of Array.from(speeds.node.children)) (b as HTMLElement).style.minWidth = '36px';
  const knightsView = h('div', { class: 'kl-view kl-knights' },
    h('div', { class: 'kl-side' }, who[0].node, who[1].node),
    h('div', { class: 'kl-centre' }, stageBox, h('div', { class: 'kl-transport' },
      button('‹', () => send({ set: 'step', to: -1 }), { attrs: { 'aria-label': 'Previous frame' } }), play,
      button('›', () => send({ set: 'step', to: 1 }), { attrs: { 'aria-label': 'Next frame' } }), readout, speeds.node)),
    h('div', { class: 'kl-side' }, pose.node, h('h3', { text: 'Animation' }), states.node, houseName, colours.node));

  // ── Village ──────────────────────────────────────────────────────────────
  const town = new VillageView(s.house, (to) => send({ set: 'house', to }), still), villageView = town.node;

  // ── Roster ───────────────────────────────────────────────────────────────
  const sheetNode = h('div', { class: 'kl-sheet', attrs: { tabindex: '0', role: 'region', 'aria-label': 'Roster and sprite sheets' } });
  const roster = new RosterView(sheetNode, frames, send);
  const sheets = choice('Sheet', SHEETS, (v) => ({ face: SHEET_NAMES[v], label: SHEET_NAMES[v] }), (to) => send({ set: 'sheet', to }), 'kl-grid kl-two');
  const rosterPose = modePicker((to) => send({ set: 'mode', to })), rosterWho = knightPicker((to) => send({ set: 'knight', to }));
  const rosterStates = statePicker((to) => send({ set: 'state', to })), rosterHouse = housePicker((to) => send({ set: 'house', to })), rosterHouseName = h('h3');
  const rosterView = h('div', { class: 'kl-view kl-roster' }, h('div', { class: 'kl-side' }, sheets.node, rosterPose.node, rosterWho.node, rosterStates.node, rosterHouseName, rosterHouse.node), sheetNode);

  // ── Shell ────────────────────────────────────────────────────────────────
  const back = h('a', { class: 'kl-back', text: 'Exit', attrs: { href: location.pathname, 'aria-label': `Back to ${BRAND.name}` } });
  back.addEventListener('click', (e) => {
    // Dropping only the hash is not a navigation, so boot the game afresh.
    e.preventDefault(); history.replaceState(null, '', location.pathname + location.search); location.reload();
  });
  const root = h('main', { class: 'kl' }, h('header', { class: 'kl-top' }, h('h1', { text: 'Knights lab' }), views.node, labLink('Joust', JOUST_LAB_HASH, 'Go to the joust'), back), knightsView, villageView, rosterView);
  const style = h('style', { text: KNIGHTS_LAB_CSS + VILLAGE_CSS });
  document.head.append(style); document.body.append(root);

  function sync(): void {
    knightsView.hidden = s.view !== 'knights'; villageView.hidden = s.view !== 'village'; rosterView.hidden = s.view !== 'roster';
    rosterStates.node.hidden = isGesture(s.sheet);
    views.show(s.view); sheets.show(s.sheet); speeds.show(s.speed);
    for (const p of [who[0], rosterWho]) p.show(s.knight);
    for (const p of [pose, rosterPose]) p.show(s.mode);
    for (const p of [states, rosterStates]) p.show(s.state);
    for (const p of [colours, rosterHouse]) p.show(s.house);
    for (const n of [houseName, rosterHouseName]) n.textContent = HOUSES[s.house].name;
    if (shownKnight !== s.knight) { shownKnight = s.knight; who[1].show(s.knight); }
    play.textContent = s.playing ? 'Pause' : 'Play';
    town.setHouse(s.house);
    if (s.view === 'roster') roster.show(s, density());
    readFrame(); dirty = true;
  }
  let shownKnight = '';
  function readFrame(): void {
    beat.textContent = beatAt(s.state, s.frame); count.textContent = `${s.frame + 1} of ${frameCount(s.state)}`;
    stageCanvas.setAttribute('aria-label', `${s.knight}, ${s.state}, ${s.mode === 'foot' ? 'on foot' : 'mounted'}, ${HOUSES[s.house].name}`);
  }
  function density(): number { return Math.max(1, window.devicePixelRatio || 1); }
  function resize(): void {
    wantsSize = false;
    if (s.view === 'knights') knights.resize(stageBox.clientWidth, stageBox.clientHeight, density(), s.mode);
    if (s.view === 'village') town.resize(density());
    dirty = true;
  }

  function loop(now: number): void {
    if (stopped) return;
    raf = requestAnimationFrame(loop);
    const ms = Math.max(0, now - last); last = now;
    if (wantsSize) { const first = s.view === 'village' && !villageHomed; resize(); if (first) { villageHomed = true; town.home(); } }
    if (s.view === 'knights') {
      const { frame, passed } = clock.tick(s, ms);
      if (passed) { s = { ...s, frame }; knights.travel(s, passed); readFrame(); dirty = true; }
      if (dirty) knights.draw(s);
    } else if (s.view === 'village') {
      // It has its own clock and speed, and its flags never stop, so it draws every frame.
      town.frame(ms);
    } else roster.tick(s, ms);
    dirty = false;
  }

  const onResize = (): void => { wantsSize = true; };
  const onKey = (e: KeyboardEvent): void => {
    if (s.view !== 'knights' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowLeft') send({ set: 'step', to: -1 });
    else if (e.key === 'ArrowRight') send({ set: 'step', to: 1 });
    else if (e.key === ' ' && (e.target as HTMLElement | null)?.tagName !== 'BUTTON') { e.preventDefault(); send({ set: 'playing', to: !s.playing }); }
  };
  window.addEventListener('resize', onResize); window.addEventListener('keydown', onKey);
  const unhop = reloadOnHop(KNIGHTS_LAB_HASH);
  sync();
  raf = requestAnimationFrame(loop);
  return { root, state: () => s, send, stop: () => {
    stopped = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); window.removeEventListener('keydown', onKey); unhop(); root.remove(); style.remove();
  } };
}
