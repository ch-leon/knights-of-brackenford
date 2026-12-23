// src/labs/knights/contests/boot.ts — `/#contestlab`: enter a knight in an odd contest and make their moves.
//
// Saves nothing. The address carries the contest, the knight and the dice, so a good one can be sent to
// someone: #contestlab?contest=dragons&knight=iri&seed=12
import { KNIGHT_IDS, KNIGHTS, portraitArt, PORTRAITS, STAT_NAMES, type KnightId } from '../../../art/knights';
import { CONTEST_IDS, CONTEST_NUMBERS, CONTESTS, contestOver, MOVES, omenAt, prospect, ranking, type Contest, type ContestId, type Move } from '../../../knights/contest';
import { COMPETITION_NUMBERS, COMPETITIONS, currentContest, makeMove, outlook, settle, suitability, type Competition, type Entrant } from '../../../knights/tourney';
import { toCanvas } from '../canvas';
import { button, h, labLink, picture, reloadOnHop } from '../controls';
import { CONTEST_LAB_HASH, KNIGHTS_LAB_HASH } from '../route';
import { KNIGHTS_LAB_CSS } from '../style';
import { asEntrant, hashFor, nextSeed, open, RIVALS, stateFromHash, type LabState } from './state';
import { CONTEST_LAB_CSS } from './style';

const TABS: Readonly<Record<ContestId, string>> = { pies: 'Pies', dragons: 'Dragons', poetry: 'Poetry', hats: 'Hats' };
const PLACES = ['', '1st', '2nd', '3rd', '4th', '5th'];
/** How worried to look, in three steps. */
const high = (v: number): string => (v < 0.25 ? 'few' : v < 0.5 ? 'some' : 'lots');
const percent = (v: number): string => `${Math.round(v * 100)}%`;

export interface ContestLab { root: HTMLElement; state(): LabState; game(): Competition | null; stop(): void }

export function bootContestLab(): ContestLab {
  document.title = 'Contest lab · Knights of Brackenford';
  let s = stateFromHash(location.hash, nextSeed(Date.now() % 99_991)), game: Competition | null = null;

  const title = h('h1');
  const tabs = CONTEST_IDS.map((id) => button(TABS[id], () => set({ contest: id }), { attrs: { 'data-contest': id } }));
  const top = h('header', { class: 'cl-top' }, labLink('Art lab', KNIGHTS_LAB_HASH, 'Go to the art lab'), title, h('div', { class: 'cl-tabs', attrs: { role: 'group', 'aria-label': 'Contest' } }, ...tabs));
  const main = h('section', { class: 'cl-main' }), side = h('section', { class: 'cl-side', attrs: { tabindex: '-1', 'aria-live': 'polite' } });
  const root = h('main', { class: 'kl cl' }, top, main, side), style = h('style', { text: KNIGHTS_LAB_CSS + CONTEST_LAB_CSS });
  document.head.append(style); document.body.append(root);

  function set(to: Partial<LabState>): void {
    s = { ...s, ...to }; game = null;
    history.replaceState(null, '', location.pathname + location.search + hashFor(s));
    sync();
  }
  function start(): void { game = open(s); sync(); side.querySelector('button')?.focus({ preventScroll: true }); }
  function go(move: Move): void {
    if (!game) return;
    game = makeMove(game, move).competition; sync();
    // The buttons were made again: keep a keyboard where it was.
    (side.querySelector<HTMLElement>(`[data-move="${move}"]`) ?? side.querySelector('button'))?.focus({ preventScroll: true });
  }

  // ── Faces ────────────────────────────────────────────────────────────────
  const drawn = new Map<string, HTMLElement>();
  function face(e: Entrant): HTMLElement {
    let node = drawn.get(e.id);
    if (!node) {
      const rival = RIVALS.flatMap((r) => r.riders).find((r) => r.id === e.id);
      node = e.id in PORTRAITS ? picture(PORTRAITS[e.id as KnightId]) : rival ? toCanvas(portraitArt(rival.look, rival.house)) : h('span', { text: e.name[0]! });
      node.classList.add('cl-face'); node.setAttribute('aria-hidden', 'true');
      // Passers-by are different people in every game, so they are not kept.
      if (rival || e.id in PORTRAITS) drawn.set(e.id, node);
    }
    return node;
  }

  // ── Choosing a knight ────────────────────────────────────────────────────
  function showChoice(): void {
    const numbers = COMPETITION_NUMBERS[s.contest], text = CONTESTS[s.contest], chances = outlook(open(s), 150);
    main.replaceChildren(h('div', { class: 'cl-omen' }, h('span', { text: COMPETITIONS[s.contest].pitch })),
      h('div', { class: 'cl-pick', attrs: { role: 'group', 'aria-label': 'Your knights' } }, ...KNIGHT_IDS.map((id) =>
        button(h('span', { attrs: { style: 'display:contents' } }, picture(PORTRAITS[id]), h('b', { text: KNIGHTS[id].name }), h('small', { text: `Suits it: ${suitability(numbers, asEntrant(id))}` })), () => { set({ knight: id }); main.querySelector<HTMLElement>(`[data-knight="${id}"]`)?.focus({ preventScroll: true }); },
          { class: 'cl-knight', attrs: { 'data-knight': id, 'aria-pressed': String(id === s.knight) } }))));
    side.replaceChildren(h('h2', { text: `Send ${KNIGHTS[s.knight].name}?` }), h('p', { text: text.how }),
      h('p', { text: `${percent(chances.win)} to win if left to themselves. Your calls should beat that.` }),
      h('ul', { class: 'cl-spoils', attrs: { 'aria-label': 'Prizes' } }, ...numbers.prizes.map((p) => h('li', { text: `${PLACES[p.place]}: ${[p.crowns && `${p.crowns} crowns`, p.renown && `${p.renown} renown`].filter(Boolean).join(', ')}` }))),
      button(numbers.fee ? `Enter for ${numbers.fee} crowns` : 'Enter for free', start, { class: 'cl-go' }));
  }

  // ── The contest ──────────────────────────────────────────────────────────
  function rowFor(c: Contest, e: Entrant, place: number | null): HTMLElement {
    const now = c.standings[e.id]!, last = c.rounds[c.rounds.length - 1]?.turns.find((t) => t.id === e.id), mine = e.id === s.knight, full = now.strain / 100;
    const line = last?.line ?? (now.out ? 'Out of it. The score stands.' : mine ? 'Yours. Pick a move.' : 'Limbering up.');
    return h('li', { class: `cl-row${mine ? ' is-mine' : ''}${now.out ? ' is-out' : ''}` }, face(e),
      h('div', {}, h('b', { text: `${place ? `${PLACES[place]} · ` : ''}${e.name}` }), h('p', { ...(last?.mishap ? { class: 'is-wrong' } : {}), text: line })),
      h('div', { class: 'cl-strain', attrs: { 'data-high': high(full), style: `--full:${full}` } }, h('span', { text: now.out ? 'Out' : `${CONTESTS[c.id].strain} ${now.strain}` }), h('i')),
      h('div', { class: 'cl-score' }, String(now.score), h('small', { text: last ? `+${last.gained}` : '' })));
  }
  function showGame(g: Competition): void {
    const c = currentContest(g)!, text = CONTESTS[c.id], rounds = CONTEST_NUMBERS[c.id].rounds, over = contestOver(c), order = ranking(c);
    const rows = over ? order.map(({ id, place }) => rowFor(c, g.entrants.find((e) => e.id === id)!, place)) : g.entrants.map((e) => rowFor(c, e, null));
    const banner = over ? [h('b', { text: 'All done' }), h('span', { text: `Counted in ${text.unit}. The judge is lying down.` })] : [h('b', { text: `${c.rounds.length + 1} of ${rounds}` }), h('span', { text: text.omens[omenAt(c)]! })];
    main.replaceChildren(h('div', { class: 'cl-omen' }, ...banner), h('ol', { class: 'cl-rows', attrs: { 'aria-label': 'The riders' } }, ...rows));
    if (over) {
      const r = settle(g), at = r.finishes[0]!, won = at.place === 1;
      side.replaceChildren(h('h2', { text: won ? `${KNIGHTS[s.knight].name} wins!` : `${KNIGHTS[s.knight].name} came ${PLACES[at.place]}` }), h('p', { text: `${at.for}.` }),
        h('ul', { class: 'cl-spoils', attrs: { 'aria-label': 'What you got' } }, h('li', { text: `${r.crowns} crowns` }), h('li', { text: `${r.renown} renown` }), h('li', { text: `${r.xp[s.knight]} experience` }), ...r.hurts.map(() => h('li', { class: 'is-hurt', text: 'Hurt for 1 week' }))),
        h('div', { class: 'cl-two' }, button('Change knight', () => set({ seed: nextSeed(s.seed) })), button('Go again', () => { set({ seed: nextSeed(s.seed) }); start(); }, { class: 'cl-go' })));
      return;
    }
    side.replaceChildren(...MOVES.map((m) => {
      const p = prospect(c, s.knight, m), words = text.moves[m];
      return button(h('span', { attrs: { style: 'display:contents' } }, h('b', { text: words.name }), h('span', { class: 'cl-gain', text: `${p.gain[0]} to ${p.gain[1]} ${text.unit}` }), h('span', { text: `${STAT_NAMES[p.stat]} · ${words.hint}` }),
        h('em', { attrs: { 'data-high': high(p.risk) } }, percent(p.risk), h('small', { text: 'trouble' }))), () => go(m), { class: 'cl-move', attrs: { 'data-move': m } });
    }), h('p', { text: text.how }));
  }

  function sync(): void {
    title.textContent = COMPETITIONS[s.contest].title;
    tabs.forEach((b, i) => b.setAttribute('aria-pressed', String(CONTEST_IDS[i] === s.contest)));
    if (game) showGame(game); else showChoice();
  }

  const unhop = reloadOnHop(CONTEST_LAB_HASH);
  set({});
  return { root, state: () => s, game: () => game, stop: () => { unhop(); root.remove(); style.remove(); } };
}
