// src/knights/ui/screens/hosting.ts — your own tourney: planning it, waiting for it, holding it, and counting up afterwards.
import { withReaction } from '../../../art/knights/reaction';
import { livery } from '../../../art/knights/palette';
import { showgroundArt } from '../../../art/knights/village';
import { el } from '../../../ui/dom';
import { canEnter, eventsToHold, finishedIn, holdTourney, inTheCrowd, offerIn, sendInvitations, showRenown, whyNoTourney, whyNotHold, type Desk, type Game, type OpenScreen } from '../../game';
import {
  ARRANGED, canTwist, EVENTS, EXTRA_TEXT, EXTRAS, FAME, forecast, GATE_TEXT, HOSTING, nextDay, NO_TWIST, PURSE_TEXT, PURSES, VERDICTS,
  type ExtraId, type GateId, type Held, type Plan, type PurseId, type TwistChoice,
} from '../../hosting';
import { BRINGS_WORDS, FAMILIES, FAMILY_WORDS } from '../../families';
import { toCanvas } from '../../joust/canvas';
import { textOf, TWISTS } from '../../tourney';
import { crowns, face } from '../faces';
import { button, change, picker, screen, toned } from '../parts';
import { list, percent, plural } from '../words';

export const HOSTING_CSS = `
.kn .ht { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 6fr); gap: 14px; align-items: start; }
.kn .ht-side { position: sticky; top: 0; display: grid; gap: 8px; }
.kn .ht canvas { display: block; width: 100%; height: auto; border-radius: 8px; image-rendering: pixelated; }
.kn .ht-plan canvas { width: auto; height: 124px; margin: 0 auto; } .kn .ht-plan .ht-sums { row-gap: 2px; }
.kn .ht-choices { display: grid; gap: 14px; } .kn .ht-choices section { display: grid; gap: 6px; }
.kn .ht .kn-picker { display: flex; flex-wrap: wrap; gap: 8px; }
.kn .ht-sums { display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; } .kn .ht-sums dd { margin: 0; text-align: right; }
.kn .ht-stars { display: inline-flex; gap: 3px; vertical-align: middle; } .kn .ht-stars svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.6; } .kn .ht-stars svg.is-lit { fill: var(--kn-gold); }
.kn .ht-count { display: grid; gap: 10px; } .kn .ht-past { margin-top: 14px; } .kn .ht-past ul { margin-top: 6px; display: grid; gap: 6px; }
@media (max-width: 640px) { .kn .ht { grid-template-columns: minmax(0, 1fr); } .kn .ht-side { position: static; } }
`;
const STYLE_ID = 'kn-hosting-styles';

function stars(n: number): HTMLElement {
  const node = el('span', { class: 'ht-stars', attrs: { role: 'img', 'aria-label': `${n} of ${plural(HOSTING.stars.most, 'star')}` } });
  node.innerHTML = Array.from({ length: HOSTING.stars.most }, (_, i) => `<svg viewBox="0 0 20 20" aria-hidden="true"${i < n ? ' class="is-lit"' : ''}><path d="M10 1.8l2.5 5.3 5.7.7-4.2 4 1.1 5.8L10 14.8l-5.1 2.8L6 11.8l-4.2-4 5.7-.7z"/></svg>`).join('');
  return node;
}
function picture(game: Game, heads: number, extra: ExtraId): HTMLCanvasElement {
  const c = toCanvas(showgroundArt(livery(game.house.colours), { heads, extra, front: heads ? inTheCrowd(game).flatMap((id) => FAMILIES[id].souls.map((s) => s.look)) : [] }));
  c.setAttribute('aria-hidden', 'true');
  return c;
}
/** Who from your own land is at the front. */
function atTheFront(game: Game): HTMLElement[] {
  const who = inTheCrowd(game);
  return who.length ? [el('p', {}, toned('good', FAMILY_WORDS.up(BRINGS_WORDS.crowd(list(who.map((id) => FAMILIES[id].name)), who.length > 1 || !FAMILIES[who[0]!].one))))] : [];
}
const sums = (...rows: readonly (readonly [string, Node | string])[]): HTMLElement => el('dl', { class: 'ht-sums' }, ...rows.flatMap(([dt, dd]) => [el('dt', { text: dt }), el('dd', {}, dd)]));

/** Kept while the game is open, so a look at the calendar doesn't lose it. */
let plan: Plan = { event: 'quarterday', twist: 'none', purse: 'handshake', gate: 'fair', extra: 'pies' };

export function open(desk: Desk<Game>): OpenScreen {
  if (!document.getElementById(STYLE_ID)) document.head.append(el('style', { text: HOSTING_CSS, attrs: { id: STYLE_ID } }));
  const node = el('div', { class: 'kh-fill' }), back = { name: 'Back to the village', go: (): void => desk.home() };
  const past = (game: Game, but?: Held): HTMLElement[] => {
    const held = game.hosting.held.filter((h) => h !== but);
    return held.length ? [el('section', { class: 'ht-past' }, el('h2', { text: 'Before now' }), el('ul', {}, ...[...held].reverse().map((h) => el('li', {}, `Season ${h.season}: ${h.title}. ${plural(h.crowd, 'head')}, ${h.champion.name} won. `, stars(h.stars)))))] : [];
  };

  // ── Planning ─────────────────────────────────────────────────────────────
  function planning(): void {
    const game = desk.game(), { hosting, house } = game, events = eventsToHold(), day = nextDay(house.week)!;
    const purses = (Object.keys(PURSES) as PurseId[]).filter((p) => PURSES[p].fame <= hosting.fame), nextPurse = (Object.keys(PURSES) as PurseId[]).find((p) => PURSES[p].fame > hosting.fame);
    if (!events.includes(plan.event)) plan = { ...plan, event: events[0]! };
    if (!purses.includes(plan.purse)) plan = { ...plan, purse: 'handshake' };
    const view = el('div'), figures = el('div', { attrs: { role: 'status' } }), send = button('Send the invitations', () => {
      const done = sendInvitations(desk.game(), plan);
      if (!done.ok) { desk.say(done.message); return; }
      desk.set(done.game); desk.saveNow(); show();
    }, { kind: 'main' });
    const redraws: (() => void)[] = [];
    /** One choice: a heading, the buttons, and what the chosen one means. */
    function choice<T extends string>(name: string, ids: readonly T[], label: (id: T) => string, about: (id: T) => string, now: () => T, set: (id: T) => void, more?: string): HTMLElement {
      const words = el('p', { class: 'kn-soft' }), pick = picker(name, ids.map((id) => ({ id, label: label(id) })), (id) => { set(id); draw(); });
      redraws.push(() => { pick.show(now()); words.textContent = about(now()); });
      return el('section', {}, el('h3', { text: name }), pick.node, words, ...(more ? [el('small', { text: more })] : []));
    }
    const twist = choice<TwistChoice>('Anything we should know?', ['none', ...ARRANGED], (id) => (id === 'none' ? NO_TWIST.label : TWISTS[id].title), (id) => (id === 'none' ? NO_TWIST.pitch : TWISTS[id].rule), () => plan.twist ?? 'none', (id) => { plan = { ...plan, twist: id }; });
    const extraWords = (id: ExtraId): string => { const { cost, mishap } = EXTRAS[id], { pitch } = EXTRA_TEXT[id]; return cost ? `${pitch} Costs ${cost} crowns. ${percent(mishap)} chance it goes wrong.` : pitch; };
    const choices = el('div', { class: 'ht-choices' },
      choice('What is it?', events, (id) => EVENTS[id].label, (id) => EVENTS[id].pitch, () => plan.event, (id) => { plan = { ...plan, event: id }; }), twist,
      choice<PurseId>('What do they win?', purses, (id) => `${PURSES[id].crowns} crowns`, (id) => `${PURSE_TEXT[id].label}. ${PURSE_TEXT[id].pitch}`, () => plan.purse, (id) => { plan = { ...plan, purse: id }; },
        nextPurse && `For a ${PURSES[nextPurse].crowns} crown purse, your tourney has to be: “${FAME[PURSES[nextPurse].fame]}”.`),
      choice<GateId>('What does it cost to get in?', ['free', 'fair', 'cheeky'], (id) => GATE_TEXT[id].label, (id) => GATE_TEXT[id].pitch, () => plan.gate, (id) => { plan = { ...plan, gate: id }; }),
      choice<ExtraId>('And to look at?', Object.keys(EXTRAS) as ExtraId[], (id) => EXTRA_TEXT[id].label, extraWords, () => plan.extra, (id) => { plan = { ...plan, extra: id }; }));
    function draw(): void {
      const g = desk.game(), f = forecast(plan, g.house.renown, g.hosting.fame, showRenown(g));
      redraws.forEach((r) => r()); twist.hidden = !canTwist(plan.event);
      view.replaceChildren(picture(g, f.crowd, plan.extra));
      figures.replaceChildren(sums(['Who comes', `about ${f.crowd}`], ['You pay', crowns(f.cost)], ['They pay you', el('span', {}, 'about ', crowns(f.takings))], ['Renown', `about ${f.renown}`], ['The day out', stars(f.stars)]));
      send.block(whyNotHold(g, plan));
    }
    node.replaceChildren(screen({
      title: 'Host a tourney', back, status: [crowns(house.crowns), el('span', { text: `For week ${day}` })],
      body: [el('div', { class: 'ht' }, el('div', { class: 'ht-side ht-plan' }, view, figures, el('p', { class: 'kn-soft', text: `${FAME[hosting.fame]}. One of your knights can enter, and what they win stays in the house.` })), choices), ...past(game)],
      right: [send.node],
    }));
    draw();
  }

  // ── Not now ──────────────────────────────────────────────────────────────
  function shut(why: string): void {
    const game = desk.game();
    node.replaceChildren(screen({ title: 'Host a tourney', back, body: [el('div', { class: 'ht' }, picture(game, 0, 'none'), el('div', { class: 'ht-count' }, el('h2', { text: 'Not just now' }), el('p', { text: why }), el('p', { class: 'kn-soft', text: `Once a season you can hold a tourney here. You put up the prize, everybody comes, and they pay to get in.` }))), ...past(game)] }));
  }

  // ── Paid for, and waiting ────────────────────────────────────────────────
  function waiting(): void {
    const game = desk.game(), booked = game.hosting.booked!, offer = offerIn(game, booked.offerId)!, { running } = game.competitions, riding = running?.offer.id === offer.id;
    const f = forecast(booked, game.house.renown, game.hosting.fame, showRenown(game)), today = booked.week === game.house.week;
    const enter = button(riding ? 'Carry on' : 'Choose who goes', () => (riding ? desk.go('contest') : desk.go('entry', offer.id)), { kind: 'main' });
    if (!riding) enter.block(running ? 'Finish the one you are in first' : canEnter(game, offer) ? null : 'Nobody can enter just now');
    const without = button('Hold it without one', () => { const done = holdTourney(desk.game()); if (!done) return; desk.set(done.game); desk.saveNow(); show(); });
    node.replaceChildren(screen({
      title: textOf(offer).title, back, status: [el('span', { text: today ? 'Today' : `Week ${booked.week}` })],
      body: [el('div', { class: 'ht' }, picture(game, today ? f.crowd : 0, booked.extra), el('div', { class: 'ht-count' },
        el('h2', { text: today ? 'They are at the gate' : `Everything is ready for week ${booked.week}` }), el('p', { text: textOf(offer).pitch }),
        ...(offer.twist ? [el('p', { text: TWISTS[offer.twist].rule })] : []),
        sums(['Coming', `about ${f.crowd}`], ['First prize', crowns(offer.hosted!.prizes[0]!.crowns)], ['To look at', EXTRA_TEXT[booked.extra].label]),
        ...(today ? atTheFront(game) : []), el('p', { class: 'kn-soft', text: today ? 'Send one of your own in, or just stand at the front and wave.' : 'It is on the calendar. Keep somebody fit for it.' })))],
      ...(today ? { left: riding ? [] : [without.node], right: [enter.node] } : {}),
    }));
  }

  // ── The count ────────────────────────────────────────────────────────────
  function count(h: Held): void {
    const game = desk.game(), { champion: c } = h, extra = EXTRA_TEXT[h.extra], net = h.gateMoney + h.stall + h.won - h.damage - h.cost, [from, to] = h.fame;
    node.replaceChildren(screen({
      title: h.title, back, status: [stars(h.stars)],
      body: [el('div', { class: 'ht' }, el('div', { class: 'ht-side' }, picture(game, h.crowd, h.mishap ? 'none' : h.extra),
        el('div', { class: 'kh-who' }, face(withReaction(c, 'victory'), c.house, 56), el('div', {}, el('h3', { text: `${c.name} won it` }), el('p', { class: 'kn-soft', text: c.mine ? 'One of yours. You looked very surprised.' : 'And told everyone on the way home how generous you are.' })))),
      el('div', { class: 'ht-count' }, el('h2', { text: VERDICTS[h.stars - 1]! }), h.mishap ? toned('bad', extra.badly) : el('p', { text: extra.well }), ...atTheFront(game),
        sums(['Came through the gate', String(h.crowd)], ['Gate money', crowns(h.gateMoney)], ...(h.stall ? [['Pies', crowns(h.stall)] as const] : []), ...(h.won ? [['Won by your own knight', crowns(h.won)] as const] : []),
          ...(h.damage ? [['Damage', change(-h.damage, 'crowns')] as const] : []), ['What it cost you', crowns(h.cost)], ['All told', change(net, 'crowns')], ['For holding it', change(h.renown, 'renown')]),
        to === from ? el('p', { text: `Your tourney: ${FAME[to]!.toLowerCase()}, as before.` }) : toned(to > from ? 'good' : 'bad', `Your tourney is now: ${FAME[to]!.toLowerCase()}. ${to > from ? 'More will come next time.' : 'Fewer will come next time.'}`))), ...past(game, h)],
      right: [button('Home', () => desk.home(), { kind: 'main' }).node],
    }));
  }

  function show(): void {
    const booked = desk.game().hosting.booked;
    // Ridden already, and only waiting to be counted.
    if (booked && finishedIn(desk.game(), booked.offerId)) { const done = holdTourney(desk.game()); if (done) { desk.set(done.game); desk.saveNow(); count(done.held); return; } }
    const { hosting, house } = desk.game(), last = hosting.held[hosting.held.length - 1], why = whyNoTourney(desk.game());
    if (hosting.booked) waiting();
    else if (last?.season === house.season) count(last);
    else if (why) shut(why);
    else planning();
  }
  show();
  return { node };
}
