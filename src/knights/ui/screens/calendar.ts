// src/knights/ui/screens/calendar.ts — the season on one sheet: what is on this week, big enough to tap, and everything after it.
import { el } from '../../../ui/dom';
import { canEnter, feeFor, finishedIn, latest, onThisWeek, prizesFor, metAnybody, type Desk, type Game, type OpenScreen } from '../../game';
import { SEASON } from '../../house';
import { COMPETITIONS, twistOf, type Offer } from '../../tourney';
import { crowns } from '../faces';
import { button, screen, toned } from '../parts';
import { twistNote } from '../twist';
import { howItWent, isBig, shapeOf, whoFor } from '../words';
import { caseButton } from './stranger';

export function offerCard(desk: Desk<Game>, offer: Offer): HTMLElement {
  const game = desk.game(), { title, pitch } = COMPETITIONS[offer.competition], fee = feeFor(game, offer), prizes = prizesFor(game, offer);
  const over = finishedIn(game, offer.id), { running } = game.competitions, mine = running?.offer.id === offer.id;
  const go = mine ? button('Carry on', () => desk.go('contest')) : button('Look closer', () => desk.go('entry', offer.id), { note: canEnter(game, offer) ? '' : 'Nobody can enter just now' });
  return el('article', { class: `kn-card kn-paper kh-offer${isBig(offer) ? ' is-big' : ''}` },
    el('h2', { text: title }), el('p', { text: pitch }), ...(over ? [] : twistNote(offer)),
    el('p', { class: 'kn-soft', text: [shapeOf(offer.competition), whoFor(offer.competition)].filter(Boolean).join('. ') }),
    el('div', { class: 'kh-row' }, ...(over ? [toned(over.finishes[0]?.place === 1 ? 'good' : 'mixed', howItWent(game, over)), ...(offer.competition === 'stranger' ? [caseButton(desk, 'calendar')] : [])]
      : [el('span', {}, 'First prize ', prizes[0]!.crowns ? crowns(prizes[0]!.crowns) : `${prizes[0]!.renown} renown`), el('span', {}, ...(fee ? ['Fee ', crowns(fee)] : ['Free to enter'])), go.node])));
}

export function open(desk: Desk<Game>): OpenScreen {
  const game = desk.game(), { house, competitions: { calendar } } = game;
  const weeks = Array.from({ length: SEASON.weeks }, (_, i) => i + 1).map((week) => {
    const on = calendar.filter((o) => o.week === week), now = week === house.week, big = on.some(isBig);
    return el('li', { class: `kh-week${now ? ' is-now' : ''}${big ? ' is-big' : ''}${week < house.week ? ' is-gone' : ''}`, attrs: now ? { 'aria-current': 'date' } : {} },
      el('h3', { text: now ? `Week ${week}, now` : `Week ${week}` }),
      ...on.map((o) => { const f = finishedIn(game, o.id), twist = twistOf(o); return el('p', {}, COMPETITIONS[o.competition].title, ...(f ? [el('small', { text: ` ${howItWent(game, f)}` })] : twist ? [el('small', { text: ` ${twist.title}` })] : [])); }));
  });
  const node = screen({
    title: `Season ${house.season}`, back: { name: 'Back to the village', go: () => desk.home() }, status: [crowns(house.crowns), el('span', { text: `Week ${house.week} of ${SEASON.weeks}` }), ...(metAnybody(game) ? [button('Your rivals', () => desk.go('rivals')).node] : [])],
    body: [el('h2', { text: 'On this week' }), el('div', { class: 'kh-offers' }, ...onThisWeek(game).map((o) => offerCard(desk, o))), el('h2', { class: 'kh-gap', text: 'The whole season' }), el('ol', { class: 'kh-weeks' }, ...weeks)],
    left: latest(game) ? [button('This week’s Crier', () => desk.go('crier')).node] : [],
  });
  return { node };
}
