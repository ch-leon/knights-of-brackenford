// src/knights/ui/screens/knights.ts — your knights: a list down the left, one in full on the right. `about` is a knight's id.
import { el } from '../../../ui/dom';
import { bondText, TOGETHER } from '../../bonds';
import { asSeen, isOpen, legsIn, makeUp, oathOn, retiring, sendAway, type Desk, type Game, type OpenScreen } from '../../game';
import { knightIn, letGo, overallOf, spend, TRAINING, turnOf, wageBill, whereabouts, type HouseKnight } from '../../house';
import { weeksUntil } from '../../tourney';
import { argument, knownAs, learns, OATHS, sulking } from '../../people';
import { crowns, face } from '../faces';
import { button, screen, toned } from '../parts';
import { oathWords, statList, traitList, yearsText } from '../people';
import { legsText, LEGS_WORDS, list, plural } from '../words';

const where = (game: Game, k: HouseKnight): HTMLElement => {
  const at = whereabouts(game.house, k.id);
  return at.at === 'hurt' ? toned('bad', `In the infirmary, ${plural(at.weeks, 'week')} left`) : el('span', { text: at.at === 'busy' ? `Busy: ${at.errand.title}` : sulking(k, turnOf(game.house)) ? 'At home, and sulking' : learns(k.age) ? 'At home, and training' : 'At home, keeping a hand in' });
};

/** Whom they feel strongly about, and what that does to a quest. Nothing at all for most of a new house. */
function tie(k: HouseKnight, all: readonly HouseKnight[]): HTMLElement[] {
  const text = bondText(k, all), feeling = k.bond?.feeling;
  if (!text || !feeling) return [];
  return [el('p', { class: 'kh-tie' }, feeling === 'rivals' ? el('b', { text }) : toned(feeling === 'friends' ? 'good' : 'bad', text), ` ${TOGETHER[feeling]}`)];
}

/** Who to show first: anybody with something to say about an oath, or whoever is at the top. */
function upset(game: Game): HouseKnight {
  const { knights } = game.house, at = (now: string): HouseKnight | undefined => knights.find((k) => oathOn(game, k)?.now === now);
  return at('sulking') ?? at('atRisk') ?? knights[0]!;
}

/** How old they are, and what that means. */
function yearsOfTheirs(game: Game, k: HouseKnight): HTMLElement {
  const last = retiring(game, k.id), text = yearsText(k.age, last);
  return el('p', {}, last ? toned('mixed', text) : text);
}

/** For the list: whether they are tired or, if not, whether this is their last season. */
function inShort(game: Game, id: string): string {
  const legs = legsIn(game, id);
  return retiring(game, id) && (legs === 'fresh' || legs === 'fine') ? 'last season' : LEGS_WORDS[legs].toLowerCase();
}

/** How tired they are, what it costs them, and how long at home would put it right. */
function legsOf(game: Game, k: HouseKnight): HTMLElement {
  const legs = legsIn(game, k.id), weeks = weeksUntil('fine', game.legs.tiredness[k.id], k.age);
  if (legs === 'fresh' || legs === 'fine') return el('p', { text: `${LEGS_WORDS[legs]}. ${legsText([k.name], legs)}` });
  return el('p', {}, toned('bad', legsText([k.name], legs)), ` ${plural(weeks, 'week')} at home would put that right.`);
}

/** What you swore to them, how it is going, and the way out of it. */
function promise(desk: Desk<Game>, k: HouseKnight, draw: () => void): HTMLElement[] {
  const game = desk.game(), o = oathOn(game, k);
  if (!o || !k.oath) return [];
  const pay = button('Pay to end the oath', () => {
    const done = makeUp(desk.game(), k.id);
    if (done.ok) { desk.set(done.game); desk.say(`${k.name} has torn up the small print, and kept the pieces.`); } else desk.say(done.message);
    draw();
  }, { note: `${o.owes} crowns, what it took off the fee` }), may = spend(game.house, o.owes, '');
  pay.block(may.ok ? null : may.message);
  return [el('h3', { text: 'You gave your word' }), oathWords(k.oath.id), ...(o.now === 'sulking' ? [el('p', { text: argument(k.oath, k.name) })] : []),
    el('div', { class: 'kh-row' }, o.now === 'kept' ? toned('good', 'Kept so far') : toned('bad', o.now === 'sulking' ? `Broken. Won’t train for ${plural(o.weeks, 'week')}` : `Will be broken when the week ends. That means ${plural(OATHS.sulk, 'week')} of sulking`), pay.node)];
}

export function open(desk: Desk<Game>, about?: string): OpenScreen {
  let shown = about && knightIn(desk.game().house, about) ? about : upset(desk.game()).id, sure = false;
  const rows = el('div', { class: 'kh-roster', attrs: { role: 'group', 'aria-label': 'Your knights' } }), card = el('section', { class: 'kn-card kh-knight' }), purse = el('span');

  function draw(): void {
    const game = desk.game(), { house } = game, k = knightIn(house, shown) ?? house.knights[0]!;
    purse.replaceChildren(`${house.knights.length} knights, `, crowns(wageBill(house)), ' a week');
    rows.replaceChildren(...house.knights.map((o) => el('button', { class: 'kn-btn kn-plain kh-pick', attrs: { type: 'button', 'aria-pressed': String(o === k) }, onClick: () => { shown = o.id; sure = false; draw(); } },
      face(asSeen(game, o), house.colours, 44), el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label', text: o.name }), el('small', { text: whereabouts(house, o.id).at === 'hurt' ? `${o.order}, hurt` : sulking(o, turnOf(house)) ? `${o.order}, sulking` : `${o.order}, ${inShort(game, o.id)}` })))));
    const go = button(sure ? 'Sure? They won’t be back' : 'Send them away', () => {
      if (!sure) { sure = true; draw(); return; }
      const done = sendAway(desk.game(), k.id), next = house.waiting[0]; sure = false;
      if (done.ok) {
        desk.set(done.game);
        desk.say(`${k.name} has gone. That saves ${k.wage} crowns a week.${next ? ` ${next.name} gets the bed.` : ''}`);
      } else desk.say(done.message);
      draw();
    }, { kind: 'careful', note: sure && k.finds?.length ? `Takes ${list(k.finds.map((f) => f.name))} too` : `Saves ${k.wage} crowns a week` });
    const may = letGo(house, k.id);
    go.block(may.ok ? null : may.message);
    const { record: r } = k;
    card.replaceChildren(
      el('div', { class: 'kh-who' }, face(asSeen(game, k), house.colours, 84), el('div', {}, el('h2', { text: k.title }), el('p', { text: `${k.byname ? `${knownAs(k)}. ` : ''}${k.order}, rated ${overallOf(k)}` }), el('p', {}, where(game, k)), el('p', { class: 'kn-soft', text: `${k.background ? `${k.background} ` : ''}${k.mount.name ? `Rides ${k.mount.name}` : 'Rides a horse with no name'}, a ${k.mount.coat}.` }))),
      yearsOfTheirs(game, k),
      legsOf(game, k),
      ...promise(desk, k, draw),
      statList(k),
      el('p', { class: 'kn-soft', text: 'Archery makes no difference in a joust. Everything else does.' }),
      ...traitList(k.traits),
      ...tie(k, house.knights),
      el('p', { text: r.ridden ? `Won ${r.won} of ${plural(r.ridden, 'joust')} and put ${r.unhorsings} on the ground.` : 'Has not ridden for you yet.' }),
      el('div', { class: 'kh-row' }, el('span', {}, 'Wage ', crowns(k.wage), ' a week'), ...(learns(k.age) ? [el('span', { text: `${Math.max(0, TRAINING.perPoint - k.xp)} experience to the next point` })] : []), go.node),
    );
  }
  draw();
  const node = screen({ title: 'Your knights', back: { name: 'Back to the village', go: () => desk.home() }, status: [purse], body: [el('div', { class: 'kh-split is-list' }, rows, card)],
    right: isOpen(desk.game(), 'hiring') ? [button('Hire a knight', () => desk.go('hiring')).node] : [] });
  if (desk.game().house.knights.some((k) => retiring(desk.game(), k.id))) desk.tell('retiring');
  return { node, changed: draw };
}
