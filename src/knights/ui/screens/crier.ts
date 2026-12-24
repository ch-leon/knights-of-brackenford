// src/knights/ui/screens/crier.ts — the week's paper, what was said about it at supper, and the week's books.
import { el } from '../../../ui/dom';
import type { Story } from '../../crier';
import { atCourt, atSupper, homeThisWeek, latest, mail, asSeen, type Desk, type Game, type OpenScreen } from '../../game';
import { answerName, knightIn, nameOffers, wageBill, WAGES, type Line } from '../../house';
import { crierPostcard } from '../../postcard';
import { crowns, face } from '../faces';
import { button, change, screen, toned } from '../parts';
import { plural } from '../words';

const TONES: Partial<Readonly<Record<Line['what'], 'good' | 'bad'>>> = { hurt: 'bad', fit: 'good', left: 'bad', joined: 'good' };

/** Every line of the week, except each point gained, which are added up for each knight. */
function books(game: Game): HTMLElement[] {
  const lines = game.house.lastWeek?.lines ?? [], better = new Map<string, number>(), out: HTMLElement[] = [];
  for (const l of lines) {
    if (l.what === 'stat' && l.knightId) { better.set(l.knightId, (better.get(l.knightId) ?? 0) + (l.points ?? 0)); continue; }
    const tone = TONES[l.what];
    out.push(el('li', {}, tone ? toned(tone, l.text) : el('span', { text: l.text }), ...(l.crowns ? [change(l.crowns, 'crowns')] : []), ...(l.renown ? [change(l.renown, 'renown')] : [])));
  }
  const learnt = [...better].flatMap(([id, n]) => { const k = knightIn(game.house, id); return k ? [change(n, k.name)] : []; });
  if (learnt.length) out.unshift(el('li', { class: 'kh-learnt' }, el('span', { text: 'Points gained' }), ...learnt));
  return out;
}

export function open(desk: Desk<Game>): OpenScreen {
  const start = desk.game(), paper = latest(start), { house } = start;
  if (!paper) throw new Error('No paper has been printed yet');
  const story = (s: Story, lead = false): HTMLElement => {
    const k = s.knightId ? knightIn(house, s.knightId) : undefined;
    return el('article', { class: lead ? 'kh-lead' : 'kh-story' }, ...(k ? [face(asSeen(start, k), house.colours, lead ? 84 : 44)] : []), el('div', {}, el(lead ? 'h2' : 'h3', { text: s.headline }), el('p', { text: s.under }), ...(s.report ? [el('p', { class: 'kn-soft', text: s.report })] : [])));
  };
  const names = el('div', { class: 'kh-names' });
  const askNames = (): void => {
    const [n] = nameOffers(desk.game().house);
    if (!n) { names.replaceChildren(); return; }
    const answer = (sticks: boolean) => (): void => {
      const done = answerName(desk.game().house, n.knightId, n.id, sticks);
      if (done.ok) desk.set({ ...desk.game(), house: done.house }); else desk.say(done.message);
      askNames();
    };
    names.replaceChildren(el('section', { class: 'kn-card kn-paper' }, el('h3', { text: `“${knightIn(house, n.knightId)?.name ?? ''} ${n.name}”` }),
      el('p', { text: `${n.because}${n.instead ? ` It would replace “${n.instead}”.` : ''}` }), el('div', { class: 'kh-row' }, button('It sticks', answer(true)).node, button('Never again', answer(false)).node)));
  };
  askNames();

  // The paper is the village talking. This is the house, so it goes under the paper and not in it.
  const heard = atSupper(start), about = heard?.knightId ? knightIn(house, heard.knightId) : undefined;
  const supper = heard && el('section', { class: 'kn-card kh-supper' }, ...(about ? [face(about, house.colours, 44)] : []),
    el('div', {}, el('h2', { text: 'Overheard at supper' }), el('p', { text: heard.text })));

  // Season's end: the week printed is the last one, and the house has a finished season with that number.
  const year = house.week === 1 ? house.seasons.find((s) => s.season === paper.season) : undefined;
  const summary = year && el('section', { class: 'kn-card kn-paper kh-year' }, el('h2', { text: `Season ${year.season}, all told` }),
    el('dl', {}, ...([['Jousts won', `${year.won} of ${year.ridden}`], ['Knocked off their horse', String(year.unhorsings)], ['Crowns in', String(year.earned)], ['Crowns out', String(year.spent)], ['Renown', String(year.renown)]] as const)
      .flatMap(([dt, dd]) => [el('dt', { text: dt }), el('dd', { text: dd })])));
  const { crowns: c, renown: r } = paper;
  const node = screen({
    title: 'The Brackenford Crier', status: [el('span', { text: `Season ${paper.season}, week ${paper.week}` })],
    body: [...(summary ? [summary] : []), el('div', { class: 'kn-card kn-paper kh-paper' }, story(paper.lead, true), ...paper.others.map((s) => story(s)),
      ...(paper.elsewhere ? [el('section', { class: 'kh-elsewhere' }, el('h3', { text: 'Comings and goings' }), ...paper.elsewhere.map((text) => el('p', { text })))] : []),
      el('div', { class: 'kh-ads' }, ...paper.ads.map((a) => el('p', { text: a.text })))), ...(supper ? [supper] : []), names,
    el('section', { class: 'kn-card kh-books' }, el('h2', { text: 'The books' }), el('p', { class: 'kh-row' }, el('span', {}, 'Purse ', crowns(c.to)), change(c.to - c.from, 'crowns'), change(r.to - r.from, 'renown')), el('ul', {}, ...books(start)))],
    left: homeThisWeek(start).length ? [button('Home from a quest', () => desk.go('quests')).node] : mail(start).length ? [button('A letter from the road', () => desk.go('quests', `out-${mail(start)[0]!.trip.offer.id}`)).node] : [],
    right: [crierPostcard(start, paper), atCourt(start).length ? button('Morning court', () => desk.go('court'), { kind: 'main', note: `${plural(atCourt(start).length, 'person').replace('persons', 'people')} to see you` }).node
      : button(year ? `Start season ${house.season}` : 'Back to work', () => desk.home(), { kind: 'main' }).node],
  });
  if (year) desk.tell('season');
  else if (house.crowns < wageBill(house) * 2 + WAGES.leave && desk.game().steward.said.includes('wages')) desk.tell('poor');
  else if (Object.keys(house.hurt).length && desk.game().steward.said.includes('wages')) desk.tell('hurt');
  else desk.tell('wages');
  return { node };
}
