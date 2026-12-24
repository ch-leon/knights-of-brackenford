// src/knights/ui/screens/letters.ts — the Post page: the seven neighbours down the left, and the chosen one's
// letter with its answers beside them. Anyone else who writes has a row above them that opens their own page. `about` is a rival house's id, to open on that neighbour.
import { HOUSES, isHouseId, type HouseId } from '../../../art/knights/palette';
import { el, hintScroll } from '../../../ui/dom';
import { answerPost, brokenBySale, ifSold, postRows, rippleText, type Desk, type Game, type OpenScreen, type PostRow } from '../../game';
import { turnOf } from '../../house';
import {
  cantAnswer, crownsFor, FEELING_NAMES, feelingOf, fill, letterOf, LETTERS_TUNING, neighbourAt, NEIGHBOURS,
  type Answer, type Feeling, type Neighbour, type Post,
} from '../../neighbours';
import { LETTERS_CSS } from '../lettersStyle';
import { signed, type Tone } from '../marks';
import { button, screen, toned } from '../parts';
import { ensureHouseStyles } from '../style';

/** An answer just given, kept on the table until you leave or the week turns. */
interface Reply { said: string; then: string; was: Feeling; now: Feeling; turn: number }

const TONES: Readonly<Record<Feeling, Tone | null>> = { feud: 'bad', frosty: 'bad', civil: null, friendly: 'good', friend: 'good' };
const feeling = (f: Feeling): HTMLElement => { const tone = TONES[f]; return tone ? toned(tone, FEELING_NAMES[f]) : el('span', { text: FEELING_NAMES[f] }); };
const css = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
const shield = (house: HouseId): HTMLElement =>
  el('span', { class: 'kn-lt-shield', attrs: { 'aria-hidden': 'true', style: `--cloth:${css(HOUSES[house].cloth)};--trim:${css(HOUSES[house].trim)}` } }, el('i'));
/** "−10 crowns, +3 renown": all an answer costs or pays, so there are no surprises but their temper. */
export function priceOf(post: Post, a: Answer): string {
  const crowns = crownsFor(post, a), renown = a.renown ?? 0;
  return [...(crowns ? [`${signed(crowns)} crowns`] : []), ...(renown ? [`${signed(renown)} renown`] : []), ...(a.sell ? [`${post.details.knight} leaves`] : [])].join(', ');
}

export function open(desk: Desk<Game>, about?: string): OpenScreen {
  ensureHouseStyles();
  const style = el('style', { text: LETTERS_CSS });
  const replies: Partial<Record<HouseId, Reply>> = {}, list = el('nav', { class: 'kn-lt-list', attrs: { 'aria-label': 'Your neighbours' } }), page = el('div', { class: 'kn-lt-page', attrs: { tabindex: '-1' } });
  const status = el('span', { class: 'kn-soft' });
  const letters = (): readonly Post[] => desk.game().neighbours.post;
  const known = (id: string | undefined): id is HouseId => isHouseId(id) && neighbourAt(desk.game().neighbours, id) !== undefined;
  let chosen: HouseId = known(about) ? about : letters()[0]?.house ?? desk.game().neighbours.neighbours[0]!.house;

  function choose(house: HouseId): void { chosen = house; draw(); list.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true }); }
  function answer(post: Post, choice: number): void {
    const got = answerPost(desk.game(), post.letter, choice);
    if (!got.ok) { desk.say(got.message); return; }
    replies[post.house] = { said: fill(letterOf(post.letter).answers[choice]!.say, post.details), then: got.then, was: got.was, now: got.now, turn: turnOf(got.game.house) };
    desk.set(got.game);
    draw(); page.focus({ preventScroll: true });
  }

  function row(n: Neighbour): HTMLElement {
    const waiting = letters().some((p) => p.house === n.house);
    return el('button', { class: 'kn-btn kn-plain kn-lt-row', onClick: () => choose(n.house), attrs: { type: 'button', 'aria-pressed': String(n.house === chosen) } },
      shield(n.house), el('b', { text: NEIGHBOURS[n.who].name }), el('small', {}, feeling(feelingOf(n)), ...(waiting ? [el('strong', { text: 'Letter' })] : [])));
  }
  const other = (r: PostRow): HTMLElement => el('button', { class: 'kn-btn kn-plain kn-lt-row kn-lt-other', onClick: () => desk.go(r.screen), attrs: { type: 'button' } },
    el('b', { text: r.from }), el('small', {}, r.note, ...(r.waiting ? [el('strong', { text: 'Wants an answer' })] : [])));
  function letter(post: Post): HTMLElement[] {
    const { house } = desk.game(), l = letterOf(post.letter), left = post.turn + LETTERS_TUNING.open - turnOf(house);
    return [
      el('article', { class: 'kn-card kn-paper' }, el('p', { text: fill(l.text, post.details) }), el('p', { class: 'kn-lt-signed', text: NEIGHBOURS[l.from].name })),
      el('div', { class: 'kn-lt-answers', attrs: { role: 'group', 'aria-label': 'Your answer' } }, ...l.answers.map((a, i) => {
        const b = button(fill(a.say, post.details), () => answer(post, i), { note: [priceOf(post, a), ...(a.sell && brokenBySale(desk.game(), post.offer?.knightId) ? ['breaks your word to them'] : [])].join(', '), kind: a.sell ? 'careful' : 'plain' });
        b.block(cantAnswer(house, post, a));
        return b.node;
      })),
      // Selling somebody the others look up to costs more than the one knight.
      ...l.answers.flatMap((a, i) => { const felt = a.sell ? rippleText(ifSold(desk.game(), post.letter, i) ?? []) : ''; return felt ? [el('p', {}, toned('bad', `If ${post.details.knight} goes: ${felt}`))] : []; }),
      el('small', { text: left <= 1 ? 'Last week to answer. Saying nothing won\'t go down well.' : `${left} weeks to answer.` }),
    ];
  }
  function answered(r: Reply): HTMLElement[] {
    return [el('article', { class: 'kn-card kn-paper' }, el('p', { class: 'kn-soft', text: `You wrote: “${r.said}”` }), el('p', { text: r.then })),
      el('p', { class: 'kn-lt-mood' }, r.was === r.now ? 'They still feel the same: ' : `${FEELING_NAMES[r.was]} before. Now: `, feeling(r.now))];
  }
  function draw(): void {
    const { neighbours, house } = desk.game(), n = neighbourAt(neighbours, chosen)!, who = NEIGHBOURS[n.who], post = letters().find((p) => p.house === chosen), r = replies[chosen], at = list.scrollTop;
    const rows = postRows(desk.game()), waiting = letters().length + rows.filter((o) => o.waiting).length;
    status.textContent = waiting ? `${waiting} waiting` : 'None waiting';
    list.replaceChildren(...rows.map(other), ...neighbours.neighbours.map(row));
    list.scrollTop = at;
    page.replaceChildren(
      el('header', {}, el('h2', { text: who.name }), el('small', { text: `${HOUSES[n.house].name}. ${who.opinion}` })),
      ...(post ? letter(post) : r?.turn === turnOf(house) ? answered(r) : [el('p', { class: 'kn-soft', text: 'Nothing from them just now. They write when they feel like it, and always after a joust that hurt.' })]));
    page.scrollTop = 0;
  }

  const body = el('div', { class: 'kn-lt' }, list, page);
  const node = screen({ title: 'Post', back: { name: 'Back to the village', go: () => desk.home() }, status: [status], body: [style, body] });
  hintScroll(list); hintScroll(page);
  draw();
  // Someone above the neighbours is waiting: stay at the top, so their row is seen.
  if (about || !postRows(desk.game()).some((r) => r.waiting)) requestAnimationFrame(() => list.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' }));
  return { node, changed: draw };
}
