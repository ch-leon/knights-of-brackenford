// src/knights/ui/screens/knights.ts — your knights: a list down the left, one in full on the right. `about` is a knight's id.
import { el } from '../../../ui/dom';
import { bondText, TOGETHER } from '../../bonds';
import { asSeen, HIRING_FROM, type Desk, type Game, type OpenScreen } from '../../game';
import { knightIn, letGo, overallOf, TRAINING, turnOf, wageBill, whereabouts, type HouseKnight } from '../../house';
import { knownAs } from '../../people';
import { crowns, face } from '../faces';
import { button, screen, toned } from '../parts';
import { statList, traitList } from '../people';
import { list, plural } from '../words';

const where = (game: Game, k: HouseKnight): HTMLElement => {
  const at = whereabouts(game.house, k.id);
  return at.at === 'hurt' ? toned('bad', `In the infirmary, ${plural(at.weeks, 'week')} left`) : el('span', { text: at.at === 'busy' ? `Busy: ${at.errand.title}` : 'At home, and training' });
};

/** Whom they feel strongly about, and what that does to a quest. Nothing at all for most of a new house. */
function tie(k: HouseKnight, all: readonly HouseKnight[]): HTMLElement[] {
  const text = bondText(k, all), feeling = k.bond?.feeling;
  if (!text || !feeling) return [];
  return [el('p', { class: 'kh-tie' }, feeling === 'rivals' ? el('b', { text }) : toned(feeling === 'friends' ? 'good' : 'bad', text), ` ${TOGETHER[feeling]}`)];
}

export function open(desk: Desk<Game>, about?: string): OpenScreen {
  let shown = about && knightIn(desk.game().house, about) ? about : desk.game().house.knights[0]!.id, sure = false;
  const rows = el('div', { class: 'kh-roster', attrs: { role: 'group', 'aria-label': 'Your knights' } }), card = el('section', { class: 'kn-card kh-knight' }), purse = el('span');

  function draw(): void {
    const game = desk.game(), { house } = game, k = knightIn(house, shown) ?? house.knights[0]!;
    purse.replaceChildren(`${house.knights.length} knights, `, crowns(wageBill(house)), ' a week');
    rows.replaceChildren(...house.knights.map((o) => el('button', { class: 'kn-btn kn-plain kh-pick', attrs: { type: 'button', 'aria-pressed': String(o === k) }, onClick: () => { shown = o.id; sure = false; draw(); } },
      face(asSeen(game, o), house.colours, 44), el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label', text: o.name }), el('small', { text: whereabouts(house, o.id).at === 'hurt' ? `${o.order}, hurt` : o.order })))));
    const go = button(sure ? 'Sure? They won’t be back' : 'Send them away', () => {
      if (!sure) { sure = true; draw(); return; }
      const done = letGo(desk.game().house, k.id), next = house.waiting[0]; sure = false;
      if (done.ok) {
        desk.set({ ...desk.game(), house: done.house });
        desk.say(`${k.name} has gone. That saves ${k.wage} crowns a week.${next ? ` ${next.name} gets the bed.` : ''}`);
      } else desk.say(done.message);
      draw();
    }, { kind: 'careful', note: sure && k.finds?.length ? `Takes ${list(k.finds.map((f) => f.name))} too` : `Saves ${k.wage} crowns a week` });
    const may = letGo(house, k.id);
    go.block(may.ok ? null : may.message);
    const { record: r } = k;
    card.replaceChildren(
      el('div', { class: 'kh-who' }, face(asSeen(game, k), house.colours, 84), el('div', {}, el('h2', { text: k.title }), el('p', { text: `${k.byname ? `${knownAs(k)}. ` : ''}${k.order}, rated ${overallOf(k)}` }), el('p', {}, where(game, k)), el('p', { class: 'kn-soft', text: `${k.background ? `${k.background} ` : ''}${k.mount.name ? `Rides ${k.mount.name}` : 'Rides a horse with no name'}, a ${k.mount.coat}.` }))),
      statList(k),
      el('p', { class: 'kn-soft', text: 'Archery makes no difference in a joust. Everything else does.' }),
      ...traitList(k.traits),
      ...tie(k, house.knights),
      el('p', { text: r.ridden ? `Won ${r.won} of ${plural(r.ridden, 'joust')} and put ${r.unhorsings} on the ground.` : 'Has not ridden for you yet.' }),
      el('div', { class: 'kh-row' }, el('span', {}, 'Wage ', crowns(k.wage), ' a week'), el('span', { text: `${Math.max(0, TRAINING.perPoint - k.xp)} experience to the next point` }), go.node),
    );
  }
  draw();
  const node = screen({ title: 'Your knights', back: { name: 'Back to the village', go: () => desk.home() }, status: [purse], body: [el('div', { class: 'kh-split is-list' }, rows, card)],
    right: turnOf(desk.game().house) >= HIRING_FROM ? [button('Hire a knight', () => desk.go('hiring')).node] : [] });
  desk.tell('knights');
  return { node, changed: draw };
}
