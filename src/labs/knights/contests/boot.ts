// src/labs/knights/contests/boot.ts — `/#contestlab`: enter a knight in an odd contest and make their moves.
//
// Saves nothing. The address carries the contest, the knight and the dice, so a good one can be sent to
// someone: #contestlab?contest=dragons&knight=iri&seed=12
import { KNIGHT_IDS, KNIGHTS, PORTRAITS } from '../../../art/knights';
import { CONTEST_IDS, CONTESTS, type ContestId } from '../../../knights/contest';
import { openContest, type ContestScreen } from '../../../knights/contest/screen';
import { COMPETITION_NUMBERS, COMPETITIONS, currentContest, isOver, makeMove, outlook, settle, suitability, type Competition } from '../../../knights/tourney';
import { iconButton } from '../../../knights/ui';
import { button, h, labLink, picture, reloadOnHop } from '../controls';
import { CONTEST_LAB_HASH, KNIGHTS_LAB_HASH } from '../route';
import { KNIGHTS_LAB_CSS } from '../style';
import { asEntrant, figuresIn, hashFor, nextSeed, open, stateFromHash, type LabState } from './state';
import { CONTEST_LAB_CSS } from './style';

const TABS: Readonly<Record<ContestId, string>> = { pies: 'Pies', dragons: 'Dragons', poetry: 'Poetry', hats: 'Hats' };
const PLACES = ['', '1st', '2nd', '3rd', '4th', '5th'];
const percent = (v: number): string => `${Math.round(v * 100)}%`;

export interface ContestLab { root: HTMLElement; state(): LabState; game(): Competition | null; screen(): ContestScreen | null; stop(): void }

export function bootContestLab(): ContestLab {
  document.title = 'Contest lab · Knights of Brackenford';
  let s = stateFromHash(location.hash, nextSeed(Date.now() % 99_991)), game: Competition | null = null, screen: ContestScreen | null = null;

  const title = h('h1');
  const tabs = CONTEST_IDS.map((id) => button(TABS[id], () => set({ contest: id }), { attrs: { 'data-contest': id } }));
  const top = h('header', { class: 'cl-top' }, labLink('Art lab', KNIGHTS_LAB_HASH, 'Go to the art lab'), title, h('div', { class: 'cl-tabs', attrs: { role: 'group', 'aria-label': 'Contest' } }, ...tabs));
  const main = h('section', { class: 'cl-main' }), side = h('section', { class: 'cl-side', attrs: { tabindex: '-1', 'aria-live': 'polite' } });
  const root = h('main', { class: 'kl cl' }, top, main, side), style = h('style', { text: KNIGHTS_LAB_CSS + CONTEST_LAB_CSS });
  document.head.append(style); document.body.append(root);

  function set(to: Partial<LabState>): void {
    shut(); s = { ...s, ...to }; game = null;
    history.replaceState(null, '', location.pathname + location.search + hashFor(s));
    sync();
  }
  /** Open the game's own screen over the lab. */
  function start(): void {
    shut(); game = open(s);
    screen = openContest(document.body, {
      contest: currentContest(game)!, figures: figuresIn(game), occasion: 'Contest lab',
      tools: { start: [iconButton('‹', 'Leave the contest', () => { shut(); game = null; sync(); })] },
      onCall: (move) => { const next = makeMove(game!, move); game = next.competition; return next.contest; },
      endings: [{ label: 'Go again', act: () => { set({ seed: nextSeed(s.seed) }); start(); } }, { label: 'Continue', act: () => { shut(); sync(); side.querySelector<HTMLElement>('.cl-go')?.focus({ preventScroll: true }); } }],
    });
  }
  function shut(): void { screen?.close(); screen = null; }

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

  /** What the house would be handed. */
  function showSpoils(g: Competition): void {
    const r = settle(g), at = r.finishes[0]!;
    side.replaceChildren(h('h2', { text: at.place === 1 ? `${KNIGHTS[s.knight].name} wins!` : `${KNIGHTS[s.knight].name} came ${PLACES[at.place]}` }), h('p', { text: `${at.for}.` }),
      h('ul', { class: 'cl-spoils', attrs: { 'aria-label': 'What you got' } }, h('li', { text: `${r.crowns} crowns` }), h('li', { text: `${r.renown} renown` }), h('li', { text: `${r.xp[s.knight]} experience` }), ...r.hurts.map(() => h('li', { class: 'is-hurt', text: 'Hurt for 1 week' }))),
      button('Choose again', () => set({ seed: nextSeed(s.seed) }), { class: 'cl-go' }));
  }

  function sync(): void {
    title.textContent = COMPETITIONS[s.contest].title;
    tabs.forEach((b, i) => b.setAttribute('aria-pressed', String(CONTEST_IDS[i] === s.contest)));
    showChoice();
    if (game && isOver(game)) showSpoils(game);
  }

  const unhop = reloadOnHop(CONTEST_LAB_HASH);
  set({});
  return { root, state: () => s, game: () => game, screen: () => screen, stop: () => { shut(); unhop(); root.remove(); style.remove(); } };
}
