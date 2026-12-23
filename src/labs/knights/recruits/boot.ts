// src/labs/knights/recruits/boot.ts — `/#recruitlab`: look through the knights for hire.
//
// Saves nothing and hires nobody. The address carries what is on screen, so a good one can be sent
// to someone: #recruitlab?view=board&seed=12&week=3&open=0
import { HOUSES, MODES, SIZES, STATE_NAMES, STATES, TEMPERS, type HouseId, type Mode, type State, type Temper } from '../../../art/knights';
import { ORDERS, type Order, type Recruit } from '../../../knights/people';
import { applyFit, fitPixels } from '../canvas';
import { button, choice, h, labLink, reloadOnHop } from '../controls';
import { hiredId } from '../folk';
import { JOUST_LAB_HASH, KNIGHTS_LAB_HASH, RECRUIT_LAB_HASH } from '../route';
import { Playback } from '../state';
import { KNIGHTS_LAB_CSS } from '../style';
import { boardSlip, facts, galleryTile, namedTiles, terms, weeks } from './cards';
import { Studio } from './paint';
import { boardFor, cast, CROWDS, crowdFor, hashFor, inRange, LAST_SEED, LAST_WEEK, PICTURES, stateFromHash, VIEWS, type Crowd, type LabState, type Picture, type View } from './state';
import { RECRUIT_LAB_CSS } from './style';

const VIEW_NAMES: Readonly<Record<View, string>> = { board: 'Board', gallery: 'Gallery' };
const CROWD_NAMES: Readonly<Record<Crowd, readonly [face: string, spoken: string]>> = { house: ['12', 'A house of twelve'], crowd: ['48', 'A crowd of forty-eight'], eight: ['The 8', 'The eight named knights'] };
const PICTURE_NAMES: Readonly<Record<Picture, string>> = { face: 'Face', foot: 'Foot', mounted: 'Horse' };
const TEMPER_NAMES: Readonly<Record<Temper, string>> = { bruised: 'Bruised', smug: 'Smug', nervous: 'Nervous', furious: 'Furious' };
/** What "one house's colours" means until there is a house. */
const HOME: HouseId = 'lastlight-teal';

export interface RecruitLab { root: HTMLElement; state(): LabState; stop(): void }

export function bootRecruitLab(): RecruitLab {
  document.title = 'Recruit lab · Knights of Brackenford';
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let s = stateFromHash(location.hash), frame = 0, last = performance.now(), raf = 0, stopped = false, drawn = '', opener: HTMLElement | null = null;
  const studio = new Studio(), clock = new Playback();

  function set(to: Partial<LabState>): void {
    const was = s;
    s = { ...s, ...to };
    // A different set of people: whoever was open is not in it.
    if (!('open' in to) && (['view', 'seed', 'week', 'crowd', 'order'] as const).some((k) => s[k] !== was[k])) s.open = null;
    if (s.open !== was.open || s.action !== was.action || s.mode !== was.mode) { frame = 0; clock.reset(); }
    history.replaceState(null, '', location.pathname + location.search + hashFor(s));
    const people = (x: LabState): string => [x.view, x.seed, x.view === 'board' ? x.week : [x.crowd, x.order, x.picture, x.matching, x.temper]].join();
    if (people(s) !== people(was)) showPeople();
    sync();
    if (s.open !== null && was.open === null) card.focus({ preventScroll: true });
    if (s.open === null && was.open !== null) { if (opener?.isConnected) opener.focus({ preventScroll: true }); opener = null; }
  }

  // ── The bar: which view, which week, which seed ──────────────────────────
  const stepper = (name: string, get: () => number, put: (n: number) => void, low: number, high: number) => {
    const field = h('input', { attrs: { type: 'number', inputmode: 'numeric', min: String(low), max: String(high), 'aria-label': name } });
    field.addEventListener('change', () => { put(inRange(Number(field.value), low, high)); field.value = String(get()); });
    const down = button('−', () => put(Math.max(low, get() - 1)), { attrs: { 'aria-label': `${name} down` } }), up = button('+', () => put(Math.min(high, get() + 1)), { attrs: { 'aria-label': `${name} up` } });
    return { node: h('div', { class: 'rl-step', attrs: { role: 'group', 'aria-label': name } }, down, h('label', {}, h('span', { text: name }), field), up), show: () => { field.value = String(get()); down.disabled = get() <= low; up.disabled = get() >= high; } };
  };
  const tabs = choice('View', VIEWS, (v) => ({ face: VIEW_NAMES[v], label: VIEW_NAMES[v] }), (view) => set({ view }), 'kl-tabs');
  const week = stepper('Week', () => s.week, (n) => set({ week: n }), 1, LAST_WEEK), seed = stepper('Seed', () => s.seed, (n) => set({ seed: n }), 0, LAST_SEED);
  const fresh = button('New seed', () => set({ seed: Math.floor(Math.random() * (LAST_SEED + 1)), week: 1 }));
  const top = h('header', { class: 'kl-top' }, h('h1', { text: 'For hire' }), tabs.node, week.node, seed.node, fresh, labLink('Art lab', KNIGHTS_LAB_HASH, 'Go to the art lab'));

  // ── The people ───────────────────────────────────────────────────────────
  const slips = h('div', { class: 'rl-board' }), tiles = h('div', { class: 'rl-tiles' });
  const crowd = choice('Who', CROWDS, (c) => ({ face: CROWD_NAMES[c][0], label: CROWD_NAMES[c][1] }), (to) => set({ crowd: to }), 'kl-grid rl-three');
  const show = choice('Picture', PICTURES, (p) => ({ face: PICTURE_NAMES[p], label: PICTURE_NAMES[p] }), (to) => set({ picture: to }), 'kl-grid rl-three');
  const order = h('select', { attrs: { 'aria-label': 'Class' } }, ...(['all', ...ORDERS] as const).map((o) => h('option', { text: o === 'all' ? 'Every class' : o, attrs: { value: o } })));
  order.addEventListener('change', () => set({ order: order.value as Order | 'all' }));
  const temper = h('select', { attrs: { 'aria-label': 'Mood' } }, h('option', { text: 'Usual faces', attrs: { value: '' } }), ...TEMPERS.map((t) => h('option', { text: TEMPER_NAMES[t], attrs: { value: t } })));
  temper.addEventListener('change', () => set({ temper: (temper.value || null) as Temper | null }));
  const matching = button('Same colours', () => set({ matching: !s.matching }), { attrs: { 'aria-label': `Everyone in ${HOUSES[HOME].name}` } });
  const sheet = h('div', { class: 'rl-sheet' }, tiles);
  const gallery = h('div', { class: 'rl-gallery' }, h('aside', { class: 'kl-side' }, h('h3', { text: 'Who' }), crowd.node, h('h3', { text: 'Picture' }), show.node, order, temper, matching), sheet);

  const houseOf = (r: Recruit): HouseId => (s.view === 'gallery' && s.matching ? HOME : r.house);
  const openAt = (i: number) => (): void => { opener = document.activeElement instanceof HTMLElement ? document.activeElement : null; set({ open: i }); };
  function showPeople(): void {
    studio.clear(); drawn = '';
    if (s.view === 'board') {
      const board = boardFor(s);
      slips.replaceChildren(...board.candidates.map((c, i) => boardSlip(c, board.week, studio, openAt(i))));
      return;
    }
    tiles.className = `rl-tiles rl-of-${s.crowd === 'eight' ? 'face' : s.picture}`;
    tiles.replaceChildren(...(s.crowd === 'eight' ? namedTiles() : crowdFor(s).map((r, i) => galleryTile(r, houseOf(r), s.picture, studio, openAt(i)))));
    sheet.scrollTop = 0;
  }

  // ── The full card ────────────────────────────────────────────────────────
  const side = h('div', { class: 'rl-left' }), about = h('div', { class: 'rl-about' }), canvas = h('canvas', { attrs: { role: 'img' } }), stage = h('div', { class: 'rl-stage' }, canvas);
  const mode = choice('Pose', MODES, (m) => ({ face: m === 'foot' ? 'On foot' : 'Mounted', label: m === 'foot' ? 'On foot' : 'Mounted' }), (to: Mode) => set({ mode: to }), 'kl-grid kl-two');
  const action = button('', () => set({ action: STATES[(STATES.indexOf(s.action) + 1) % STATES.length]! }));
  const hop = (by: number) => (): void => { const n = cast(s).length; if (s.open !== null) set({ open: (s.open + by + n) % n }); };
  const joust = labLink('Joust', JOUST_LAB_HASH, 'Ride a joust with this knight');
  const card = h('section', { class: 'rl-full', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'About this knight', tabindex: '-1' } }, side, about,
    h('div', { class: 'rl-right' }, h('div', { class: 'rl-hop' }, button('‹', hop(-1), { attrs: { 'aria-label': 'Knight before' } }), button('›', hop(1), { attrs: { 'aria-label': 'Next knight' } }), button('Close', () => set({ open: null }), { class: 'rl-close' })), stage, mode.node, h('div', { class: 'kl-grid kl-two' }, action, joust)));

  const main = h('div', { class: 'rl-main' }, slips, gallery);
  const root = h('main', { class: 'kl rl' }, top, main, card), style = h('style', { text: KNIGHTS_LAB_CSS + RECRUIT_LAB_CSS });
  document.head.append(style); document.body.append(root);

  let shown = '';
  function sync(): void {
    tabs.show(s.view); week.show(); seed.show(); crowd.show(s.crowd); show.show(s.crowd === 'eight' ? 'face' : s.picture); order.value = s.order; temper.value = s.temper ?? '';
    week.node.hidden = s.view !== 'board'; slips.hidden = s.view !== 'board'; gallery.hidden = s.view !== 'gallery';
    order.disabled = temper.disabled = matching.disabled = s.crowd === 'eight'; for (const b of show.node.querySelectorAll('button')) b.disabled = s.crowd === 'eight';
    matching.setAttribute('aria-pressed', String(s.matching));
    const r = s.open === null ? undefined : cast(s)[s.open];
    card.hidden = !r; top.inert = main.inert = !!r;
    if (!r) { shown = ''; return; }
    mode.show(s.mode); action.textContent = STATE_NAMES[s.action]; action.setAttribute('aria-label', `Animation: ${STATE_NAMES[s.action]}. Tap for the next one.`);
    canvas.setAttribute('aria-label', `${r.name}, ${s.mode === 'foot' ? 'on foot' : 'mounted'}`);
    joust.href = `${JOUST_LAB_HASH}?left=${hiredId(r)}`;
    const key = `${r.id}/${houseOf(r)}/${s.view}/${s.week}`;
    if (key === shown) return;
    shown = key;
    const waiting = s.view === 'board' ? weeks(boardFor(s).candidates[s.open!]!.weeksLeft) : '';
    side.replaceChildren(studio.portrait(r, houseOf(r)), ...terms(r, waiting)); about.replaceChildren(...facts(r)); about.scrollTop = 0;
  }

  function draw(r: Recruit, state: State): void {
    const size = SIZES[s.mode], fit = fitPixels(stage.clientWidth, stage.clientHeight, window.devicePixelRatio || 1, s.mode === 'foot' ? { w: 80, h: 84 } : { w: 116, h: 108 });
    const key = [r.id, s.temper, houseOf(r), s.mode, state, frame, fit.w, fit.h, fit.zoom].join();
    if (key === drawn) return;
    drawn = key; applyFit(canvas, fit);
    const ctx = canvas.getContext('2d'), ground = fit.h - 8;
    if (!ctx) return;
    ctx.fillStyle = '#8fb8cf'; ctx.fillRect(0, 0, fit.w, ground - 6); ctx.fillStyle = '#6b9c52'; ctx.fillRect(0, ground - 6, fit.w, fit.h); ctx.fillStyle = '#5a8745'; ctx.fillRect(0, ground - 6, fit.w, 1);
    ctx.fillStyle = 'rgb(20 26 44 / .28)'; ctx.beginPath(); ctx.ellipse(Math.round(fit.w / 2), ground, s.mode === 'foot' ? 17 : 38, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(studio.frame(r, houseOf(r), s.mode, state, frame), Math.round(fit.w / 2) - size.x, ground - size.y);
  }

  function loop(now: number): void {
    if (stopped) return;
    raf = requestAnimationFrame(loop);
    const ms = Math.max(0, now - last); last = now;
    studio.work();
    const r = s.open === null ? undefined : cast(s)[s.open];
    if (!r) return;
    frame = clock.tick({ state: s.action, frame, speed: 1, playing: !still }, ms).frame;
    draw(r, s.action);
  }

  const onKey = (e: KeyboardEvent): void => {
    if (s.open === null || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape') set({ open: null });
    if (e.key === 'ArrowLeft') hop(-1)();
    if (e.key === 'ArrowRight') hop(1)();
  };
  window.addEventListener('keydown', onKey);
  const unhop = reloadOnHop(RECRUIT_LAB_HASH);
  showPeople(); set({});
  raf = requestAnimationFrame(loop);
  return { root, state: () => s, stop: () => { stopped = true; cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey); unhop(); root.remove(); style.remove(); } };
}
