// src/labs/knights/letters/boot.ts — `/#letterlab`: the seven neighbours, their letters, and a Next week button.
//
// Saves nothing. The address carries the seed, so a good run can be sent to someone: #letterlab?seed=12
import { HOUSES, type HouseId } from '../../../art/knights';
import {
  answerLetter, cantAnswer, crownsFor, FEELING_LIMITS, FEELING_NAMES, feelingOf, fill, letterOf, LETTERS_TUNING, neighbourAt, NEIGHBOURS,
  type Answer, type Feeling, type HasNeighbours, type Neighbour, type Post,
} from '../../../knights/neighbours';
import { turnOf } from '../../../knights/house';
import { button, h, labLink, reloadOnHop } from '../controls';
import { KNIGHTS_LAB_HASH, LETTER_LAB_HASH } from '../route';
import { KNIGHTS_LAB_CSS } from '../style';
import { hashFor, nextSeed, pretendMet, seedFromHash, startLab, turnWeek } from './state';
import { LETTER_LAB_CSS } from './style';

export interface LetterLab { root: HTMLElement; state(): HasNeighbours; stop(): void }
/** An answered letter, kept on the table until the week turns. */
interface Reply { post: Post; said: string; then: string; was: Feeling; now: Feeling }

const css = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
const weeks = (n: number): string => (n === 1 ? 'Last week to answer' : `${n} weeks to answer`);
const signed = (n: number, what: string): string => `${n > 0 ? '+' : '−'}${Math.abs(n)} ${what}`;
const cost = (post: Post, a: Answer): string => [[crownsFor(post, a), 'crowns'], [a.renown ?? 0, 'renown']].flatMap(([n, what]) => (n ? [signed(n as number, what as string)] : [])).join(', ');

function shield(n: Neighbour): HTMLElement {
  const { cloth, trim } = HOUSES[n.house];
  return h('span', { class: 'll-shield', attrs: { 'aria-hidden': 'true', style: `--cloth:${css(cloth)};--trim:${css(trim)}` } }, h('i'));
}

export function bootLetterLab(): LetterLab {
  document.title = 'Letter lab · Knights of Brackenford';
  let game = startLab(seedFromHash(location.hash, nextSeed(Date.now() % 99_991)));
  let chosen: HouseId = game.neighbours.neighbours[0]!.house, replies: Partial<Record<HouseId, Reply>> = {}, note = '';

  const week = h('h1'), season = h('span'), purse = h('ul', { class: 'll-purse', attrs: { 'aria-label': 'The house' } }), next = button('Next week', () => turn(), { class: 'll-go' });
  const top = h('header', { class: 'll-top' }, labLink('Art lab', KNIGHTS_LAB_HASH, 'Go to the art lab'), h('div', { class: 'll-when' }, week, season), purse,
    button('New game', () => begin(nextSeed(game.house.seed))), next);
  const list = h('nav', { class: 'll-list', attrs: { 'aria-label': 'Your neighbours' } });
  const page = h('section', { class: 'll-page', attrs: { tabindex: '-1', 'aria-live': 'polite' } });
  const root = h('main', { class: 'kl ll' }, top, list, page), style = h('style', { text: KNIGHTS_LAB_CSS + LETTER_LAB_CSS });
  document.head.append(style); document.body.append(root);

  const postFrom = (house: HouseId): Post | undefined => game.neighbours.post.find((p) => p.house === house);

  // ── What the buttons do ──────────────────────────────────────────────────
  function begin(seed: number): void {
    game = startLab(seed); replies = {}; note = '';
    history.replaceState(null, '', location.pathname + location.search + hashFor(seed));
    choose(game.neighbours.post[0]!.house);
  }
  function choose(house: HouseId): void { chosen = house; page.scrollTop = 0; sync(); }
  function turn(): void {
    game = turnWeek(game); replies = {};
    const now = turnOf(game.house), fresh = game.neighbours.post.find((p) => p.turn === now);
    note = game.house.lastWeek!.lines.filter((l) => l.what === 'news').map((l) => l.text).join(' ') || 'No letters this week.';
    choose(fresh?.house ?? game.neighbours.post[0]?.house ?? chosen);
  }
  function reply(post: Post, choice: number): void {
    const got = answerLetter(game, post.letter, choice);
    if (!got.ok) return;
    note = ''; game = got.game; replies[post.house] = { post, said: fill(letterOf(post.letter).answers[choice]!.say, post.details), then: got.then, was: got.was, now: got.now };
    sync(); page.focus({ preventScroll: true });
  }
  function met(youWon: boolean): void { game = pretendMet(game, chosen, youWon); sync(); page.querySelector<HTMLElement>(`[data-won="${youWon}"]`)?.focus({ preventScroll: true }); }

  // ── What the screen says ─────────────────────────────────────────────────
  function showList(): void {
    const focused = list.contains(document.activeElement), at = list.scrollTop;
    list.replaceChildren(...game.neighbours.neighbours.map((n) => {
      const mood = feelingOf(n), post = postFrom(n.house), { name } = NEIGHBOURS[n.who];
      return button(h('span', { attrs: { style: 'display:contents' } }, shield(n), h('b', { text: name }), h('small', { text: `${FEELING_NAMES[mood]}${post ? ' · Letter' : ''}` })), () => choose(n.house),
        { class: 'll-card', attrs: { 'data-mood': mood, 'data-post': String(!!post), 'aria-pressed': String(n.house === chosen) } });
    }));
    list.scrollTop = at;
    const on = list.querySelector<HTMLElement>('[aria-pressed="true"]');
    on?.scrollIntoView({ block: 'nearest' });
    if (focused) on?.focus({ preventScroll: true });
  }
  function meter(n: Neighbour): HTMLElement {
    const [low, high] = FEELING_LIMITS, steps = high - low;
    return h('div', { class: 'll-meter', attrs: { role: 'img', 'aria-label': `They feel: ${FEELING_NAMES[feelingOf(n)]}`, 'data-mood': feelingOf(n) } },
      h('span', { text: 'Feud' }), h('i', { attrs: { style: `--at:${((n.feeling - low) / steps) * 100}%` } }), h('span', { text: 'Friend' }));
  }
  function letter(post: Post): HTMLElement[] {
    const l = letterOf(post.letter), left = post.turn + LETTERS_TUNING.open - turnOf(game.house);
    return [
      h('article', { class: 'll-paper' }, h('p', { text: fill(l.text, post.details) }), h('footer', { text: NEIGHBOURS[l.from].name })),
      h('div', { class: 'll-answers', attrs: { role: 'group', 'aria-label': 'Your answer' } }, ...l.answers.map((a, i) => {
        const why = cantAnswer(game.house, post, a), small = why ?? cost(post, a);
        const b = button(h('span', { attrs: { style: 'display:contents' } }, h('span', { text: fill(a.say, post.details) }), ...(small ? [h('small', { text: small })] : [])), () => reply(post, i), { class: 'll-answer' });
        b.disabled = !!why;
        return b;
      })),
      h('p', { class: 'll-hint', text: `${weeks(left)}. No answer is an answer too, and they won't like it.` }),
    ];
  }
  function answered(r: Reply): HTMLElement[] {
    return [h('article', { class: 'll-paper is-reply' }, h('p', { text: `You wrote: “${r.said}”` }), h('p', { text: r.then })),
      h('p', { class: 'll-hint', text: r.was === r.now ? `They still feel the same: ${FEELING_NAMES[r.now]}.` : `${FEELING_NAMES[r.was]} before. ${FEELING_NAMES[r.now]} now.` })];
  }
  function quiet(n: Neighbour): HTMLElement[] {
    const m = game.neighbours.met.find((x) => x.house === n.house);
    return [
      h('p', { class: 'll-hint', text: 'Nothing from them this week. In the main game, jousts set them off. Here you can pretend.' }),
      h('div', { class: 'll-met', attrs: { role: 'group', 'aria-label': 'Pretend you met them this week' } }, ...([[true, 'We beat them'], [false, 'They beat us']] as const).map(([won, text]) =>
        button(text, () => met(won), { attrs: { 'data-won': String(won), 'aria-pressed': String(m?.youWon === won) } }))),
      ...(m ? [h('p', { class: 'll-hint', text: 'Turn the week. They may well write.' })] : []),
    ];
  }
  function sync(): void {
    const { house, neighbours } = game, n = neighbourAt(neighbours, chosen)!, post = postFrom(chosen), r = replies[chosen], who = NEIGHBOURS[n.who];
    week.textContent = `Week ${house.week}`; season.textContent = `Season ${house.season}`;
    purse.replaceChildren(...([['Crowns', house.crowns], ['Renown', house.renown], ['Knights', house.knights.length], ['Letters', neighbours.post.length]] as const).map(([name, x]) => h('li', {}, h('b', { text: String(x) }), name)));
    page.replaceChildren(
      h('header', { class: 'll-head' }, shield(n), h('div', {}, h('h2', { text: who.name }), h('p', { text: `${HOUSES[n.house].name} · ${who.opinion}` })), meter(n)),
      ...(post ? letter(post) : r ? answered(r) : quiet(n)), ...(note ? [h('p', { class: 'll-note', text: note })] : []));
    showList();
  }

  const unhop = reloadOnHop(LETTER_LAB_HASH);
  begin(game.house.seed);
  return { root, state: () => game, stop: () => { unhop(); root.remove(); style.remove(); } };
}
