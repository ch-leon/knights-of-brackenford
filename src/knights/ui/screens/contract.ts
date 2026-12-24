// src/knights/ui/screens/contract.ts — a new contract for one of your knights: how long, with or without a release price, what
// it costs, why they ask what they ask, and what happens if you leave it. `about` is a knight's id.
import { el } from '../../../ui/dom';
import { askOf, asSeen, contractsEnding, ifTheyWent, lengthsOf, promisesFor, promiseTerms, retiring, rippleText, signAgain, termsFor, whyNoTalk, type Desk, type Game, type OpenScreen, type Terms } from '../../game';
import { CONTRACT_WORDS, CONTRACTS, seasonOf, type Ask, type Length } from '../../contracts';
import { knightIn, overallOf, wageBill, type HouseKnight } from '../../house';
import { LOYALTY_NAMES, loyaltyWord } from '../../loyalty';
import type { PromiseId } from '../../promises';
import { crowns, face } from '../faces';
import { button, picker, screen, toned } from '../parts';
import { promiseWords } from '../people';
import { percent, plural } from '../words';

const TIED = { yes: 'With a release price', no: 'Without one' } as const;

/** How long they are yours for, in a line for their page. */
export function contractText(game: Game, k: HouseKnight): string {
  const left = seasonOf(k.contract.until) - game.house.season;
  if (k.contract.over) return 'Their contract is over, and they are packed.';
  if (retiring(game, k.id)) return 'They stay until they retire.';
  return left > 0 ? `Their contract runs for ${plural(left, 'more season')} after this one.` : 'Their contract ends with this season.';
}

/** Where the wage comes from, a line for each thing that moved it. */
function reasons({ worth, loyalty, wanted, houses }: Ask, k: HouseKnight, release: boolean, terms: Terms): HTMLElement {
  const word = LOYALTY_NAMES[loyaltyWord(k.loyalty.now)], more = Math.round(wanted * worth);
  return el('ul', { class: 'kh-prizes' },
    el('li', {}, el('span', { text: `Anybody rated ${overallOf(k)} would ask` }), crowns(worth)),
    ...(loyalty ? [el('li', {}, toned(loyalty > 0 ? 'bad' : 'good', `${word}, so ${percent(Math.abs(loyalty))} ${loyalty > 0 ? 'more' : 'less'}`))] : []),
    ...(more ? [el('li', {}, toned('bad', `${houses === 1 ? '1 rival house' : `${houses} rival houses`} would have them, so ${percent(wanted)} more`))] : []),
    ...(release ? [] : [el('li', {}, toned('bad', `No release price, so ${percent(CONTRACTS.noRelease)} more`))]),
    ...(terms.word ? [el('li', {}, toned('good', `They have your word, so ${percent(terms.word)} less`))] : []),
    el('li', {}, el('b', { text: 'They ask, a week' }), crowns(terms.wage)));
}

export function open(desk: Desk<Game>, about?: string): OpenScreen {
  const node = el('div', { class: 'kh-fill' });
  let who = about ?? contractsEnding(desk.game())[0]?.id, seasons: Length = 2, release = true, word: PromiseId | undefined;

  function draw(): void {
    const game = desk.game(), { house } = game, k = who === undefined ? undefined : knightIn(house, who), ending = contractsEnding(game), back = { name: 'Back to your knights', go: () => desk.go('knights', k?.id) };
    const others = ending.filter((o) => o !== k), next = others[0];
    const left = next ? [button(`${next.name} is waiting too`, () => { who = next.id; seasons = 2; word = undefined; draw(); }).node] : [];
    if (!k) { node.replaceChildren(screen({ title: 'Contracts', back, body: [el('p', { text: 'Nobody’s contract is ending. Everybody is yours for a while yet.' })], left })); return; }
    const lose = house.season === seasonOf(k.contract.until) && !retiring(game, k.id) ? [el('p', {}, toned('bad', `Sign nothing, and ${k.name} walks out when week 12 ends, for nothing.`))] : [];
    const felt = lose.length ? rippleText(ifTheyWent(game, k.id) ?? []) : '';
    const top = el('div', { class: 'kh-who' }, face(asSeen(game, k), house.colours, 84), el('div', {}, el('h2', { text: k.title }), el('p', { text: `${k.order}, rated ${overallOf(k)}. ${LOYALTY_NAMES[loyaltyWord(k.loyalty.now)]}.` }), ...(lose.length ? lose : [el('p', { text: contractText(game, k) })]), el('span', {}, 'Paid ', crowns(k.wage), ' a week now')));
    const why = whyNoTalk(game, k), ask = askOf(game, k), lengths = lengthsOf(k), status = [crowns(house.crowns)];
    if (why || !ask) { node.replaceChildren(screen({ title: 'A new contract', back, status, body: [el('section', { class: 'kn-card kh-knight' }, top, el('p', {}, toned('mixed', why ?? CONTRACT_WORDS.no.leaving(k.name))))], left })); return; }
    if (!lengths.includes(seasons)) seasons = lengths[lengths.length - 1]!;
    const can = promisesFor(game, k.id);
    if (word && !can.includes(word)) word = undefined;
    const terms = termsFor(game, k, seasons, release, word)!, bill = wageBill(house);
    const long = picker('How long', lengths.map((n) => ({ id: String(n) as '1' | '2' | '3', label: CONTRACT_WORDS.seasons(n) })), (id) => { seasons = Number(id) as Length; draw(); });
    const free = picker('Release price', (['yes', 'no'] as const).map((id) => ({ id, label: TIED[id] })), (id) => { release = id === 'yes'; draw(); });
    long.show(String(seasons) as '1' | '2' | '3'); free.show(release ? 'yes' : 'no');
    const given = picker('Your word', [{ id: 'none' as const, label: 'No promise' }, ...can.map((id) => ({ id, label: promiseTerms(game, k, id).says }))], (id) => { word = id === 'none' ? undefined : id; draw(); });
    given.show(word ?? 'none');
    const sign = button('Sign it', () => {
      const before = desk.game(), done = signAgain(before, k.id, seasons, release, word);
      if (!done.ok) { desk.say(done.message); draw(); return; }
      desk.set(done.game);
      // Not saved, not signed.
      if (!desk.saveNow()) { desk.set(before); draw(); return; }
      desk.say(`${k.name} is yours for ${plural(seasons, 'more season')}.`);
      const more = contractsEnding(desk.game())[0];
      if (more) { who = more.id; seasons = 2; word = undefined; draw(); } else desk.go('knights', k.id);
    }, { kind: 'main', note: `${terms.fee} crowns now, ${terms.wage} a week` });
    sign.block(terms.fee > house.crowns ? `Costs ${terms.fee - house.crowns} more crowns` : null);
    node.replaceChildren(screen({
      title: 'A new contract', back, status, left, right: [sign.node],
      body: [el('div', { class: 'kh-split' },
        el('section', { class: 'kn-card kh-knight' }, top, ...(felt ? [el('p', { class: 'kh-felt' }, toned('bad', `If they go: ${felt}`))] : []), el('h3', { text: 'Why they ask that' }), reasons(ask, k, release, terms)),
        el('section', { class: 'kn-card kh-knight' },
          el('h3', { text: 'How long, after this season' }), long.node, ...(lengths.length === 1 ? [el('p', { class: 'kn-soft', text: `At ${k.age}, ${k.name} takes it one season at a time.` })] : [el('p', { class: 'kn-soft', text: 'Longer costs more to sign, and the wage can’t go up until it ends.' })]),
          el('h3', { text: 'Release price' }), free.node,
          el('p', { class: 'kn-soft', text: release ? `Any house that pays you ${terms.contract.release} crowns can take ${k.name}. You would have five weeks to talk them round.` : `Nobody can take ${k.name} until it ends.` }),
          ...(can.length ? [el('h3', { text: 'Your word, for part of the wage' }), given.node, word ? promiseWords(promiseTerms(game, k, word, word === 'stay' ? terms.contract.until : undefined)) : el('p', { class: 'kn-soft', text: 'A promise makes them cheaper. Break it, and everybody at home sees.' })] : []),
          el('p', {}, 'Wages go from ', crowns(bill), ' to ', crowns(bill - k.wage + terms.wage), ' a week.')))],
    }));
  }
  draw(); desk.tell('contract');
  return { node, changed: draw };
}
