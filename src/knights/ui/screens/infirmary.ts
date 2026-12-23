// src/knights/ui/screens/infirmary.ts — everybody in bed, and the one gentle job each can do this week.
// The jobs are in src/knights/house/duties.ts. A tap picks one; nothing is paid until the week ends.
import { el } from '../../../ui/dom';
import { askDuty, type Desk, type Game, type OpenScreen } from '../../game';
import { DUTIES, infirmary, overallOf, type Duty, type Patient } from '../../house';
import { face } from '../faces';
import { mark, signed } from '../marks';
import { button, screen, toned, type Button } from '../parts';
import { plural } from '../words';

export const INFIRMARY_CSS = `
.kh .kh-ward { display: grid; gap: 10px; margin-top: 10px; }
.kh .kh-bed { display: grid; gap: 10px; }
.kh .kh-jobs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--kn-size-gap); }
.kh :is(.kh-jobs, .kh-pupils) .kn-btn[aria-pressed="true"] small { color: inherit; }
.kh .kh-pupils { display: flex; flex-wrap: wrap; align-items: center; gap: var(--kn-size-gap); }
`;

/** Why the coaching button is off, or null. */
export function noPupils(game: Game, { pupils }: Patient): string | null {
  if (pupils.length) return null;
  if (game.house.owed > 0) return 'No lessons until wages are paid';
  return `Nobody free rates ${DUTIES.coach.better} lower`;
}

/** A button that can be the chosen one: gold, with a dot. */
function choice(label: string, on: boolean, onTap: () => void, note?: string): Button {
  const b = button(label, onTap, note === undefined ? {} : { note });
  b.node.setAttribute('aria-pressed', String(on));
  b.node.querySelector('.kn-label')!.prepend(mark('chosen'));
  return b;
}

export function open(desk: Desk<Game>): OpenScreen {
  const ward = el('div', { class: 'kh-ward' }), count = el('span'), style = el('style', { text: INFIRMARY_CSS });

  function bed(p: Patient): HTMLElement {
    const game = desk.game(), { knight: k, duty, pupils } = p;
    const ask = (to: Duty | null) => (): void => {
      const done = askDuty(desk.game(), k.id, to);
      if (done.ok) desk.set(done.game); else desk.say(done.message);
    };
    const coached = duty?.job === 'coach' ? duty.pupil : null;
    // The keenest to learn is the one furthest behind.
    const first = [...pupils].sort((a, b) => overallOf(a) - overallOf(b))[0], blocked = noPupils(game, p);
    const coach = choice(first && pupils.length === 1 ? `Coach ${first.name}` : 'Coach a beginner', coached !== null, ask(first ? { job: 'coach', pupil: coached ?? first.id } : null), `${signed(1)} point for them`);
    // A lesson already planned stays lit, even if the pupil has since found something else to do. Otherwise
    // it can't be chosen, so it says why, and isn't marked as unchosen: that would hide its padlock.
    if (coached === null && blocked !== null) { coach.node.querySelector('.kn-label')!.firstChild!.remove(); coach.node.removeAttribute('aria-pressed'); coach.block(blocked); }
    return el('section', { class: 'kn-card kh-bed', attrs: { 'aria-label': k.name } },
      el('div', { class: 'kh-who' }, face(k, game.house.colours, 56), el('div', {}, el('h2', { text: k.title }), el('p', {}, toned('bad', p.weeks === 1 ? 'In bed for the rest of this week' : `In bed for ${plural(p.weeks, 'week')}, counting this one`)))),
      el('div', { class: 'kh-jobs', attrs: { role: 'group', 'aria-label': `This week’s job for ${k.name}` } },
        choice('Just rest', duty === null, ask(null), 'And complain').node,
        choice('Mind the tavern', duty?.job === 'tavern', ask({ job: 'tavern' }), `${signed(DUTIES.tavern.crowns)} crowns`).node,
        choice('Write memoirs', duty?.job === 'memoirs', ask({ job: 'memoirs' }), `${signed(DUTIES.memoirs.renown)} renown`).node,
        coach.node),
      ...(coached !== null && pupils.length > 1 ? [el('div', { class: 'kh-pupils', attrs: { role: 'group', 'aria-label': `Who ${k.name} coaches` } }, el('span', { text: 'Who?' }), ...pupils.map((o) => choice(o.name, o.id === coached, ask({ job: 'coach', pupil: o.id })).node))] : []));
  }

  function draw(): void {
    const { house, duties } = desk.game(), patients = infirmary(house, duties);
    count.textContent = patients.length ? `${plural(patients.length, 'bed')} taken` : '';
    ward.replaceChildren(...(patients.length ? patients.map(bed) : [el('p', { text: 'Every bed is empty. The surgeon is alphabetising the leeches.' })]));
  }
  draw();
  const node = screen({ title: 'The infirmary', back: { name: 'Back to the village', go: () => desk.home() }, status: [count],
    body: [style, el('p', { text: 'One gentle job each, paid when the week ends. It won’t keep anybody in bed longer.' }), ward] });
  return { node, changed: draw };
}
