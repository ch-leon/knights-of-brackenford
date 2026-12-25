// src/knights/game/hosting.ts — your own tourney in the house game: sending the invitations, opening the
// gates, and counting up. The riding is a competition on the calendar like any other, so your knights enter it
// from there. Its rules are in src/knights/hosting/.
import { change, note, spend } from '../house';
import { checkHosting, costOf, countUp, EVENT_IDS, HOSTING, newHosting, nextDay, offerFor, PURSES, WORDS, type Champion, type EventId, type Held, type Hosting, type Plan } from '../hosting';
import { placings, rideWithout, textOf, type Competition } from '../tourney';
import { playedIt, showRenown } from './brings';
import { finishedIn, offerIn, playable, riderIn, ridersNow } from './competitions';
import { isOpen } from './opening';
import { hasSaid } from './steward';
import type { System } from './system';
import type { Game } from './systems';

type Done = { ok: true; game: Game } | { ok: false; message: string };
const fill = (text: string, words: Readonly<Record<string, string | number>>): string => text.replace(/\{(\w+)\}/g, (all, w: string) => String(words[w] ?? all));

/** What can be held: whatever there is a screen to play it on. */
export const eventsToHold = (): EventId[] => EVENT_IDS.filter(playable);

/** Why there can't be one now, whatever you chose, or null. */
export function whyNoTourney({ house, hosting }: Game): string | null {
  if (house.renown < HOSTING.renown) return fill(WORDS.no.unknown, { n: HOSTING.renown });
  if (hosting.booked || hosting.held.some((h) => h.season === house.season)) return WORDS.no.again;
  return nextDay(house.week) === null ? WORDS.no.late : null;
}
/** Why not this one, or null. */
export function whyNotHold(game: Game, plan: Plan): string | null {
  const why = whyNoTourney(game), short = costOf(plan) - game.house.crowns;
  if (why) return why;
  if (!playable(plan.event)) return WORDS.no.event;
  if (PURSES[plan.purse].fame > game.hosting.fame) return WORDS.no.famous;
  return short > 0 ? fill(WORDS.no.poor, { n: short }) : null;
}

/** Pay for it, purse and all, and put it on the calendar. */
export function sendInvitations(game: Game, plan: Plan): Done {
  const message = whyNotHold(game, plan);
  if (message) return { ok: false, message };
  const { house, competitions } = game, week = nextDay(house.week)!, offer = offerFor(plan, house, week), paid = spend(house, costOf(plan), fill(WORDS.paid, { title: textOf(offer).title }));
  if (!paid.ok) return paid;
  // First in its week, being the main event.
  const at = competitions.calendar.findIndex((o) => o.week >= week), calendar = [...competitions.calendar.slice(0, at), offer, ...competitions.calendar.slice(at)];
  const { event, purse, gate, extra } = plan;
  return { ok: true, game: { ...game, house: paid.house, competitions: { ...competitions, calendar }, hosting: { ...game.hosting, booked: { event, purse, gate, extra, offerId: offer.id, season: house.season, week } } } };
}

/** Whoever won it. On a bridge that nobody held to the end, that is whoever knocked the last holder off. */
function championOf(game: Game, c: Competition): Champion {
  const first = placings(c).find((p) => p.place === 1)?.id ?? c.bouts[c.bouts.length - 1]!.winner, { name, house, look, mount } = riderIn(game, c, first);
  return { name, house, look, mount, mine: c.mine.includes(first) };
}

/** Hold it, if it is this week and hasn't been, and count up. If none of yours rode, it goes ahead without them. */
export function holdTourney(game: Game): { game: Game; held: Held } | null {
  const { hosting, house, competitions } = game, { booked } = hosting, offer = booked && offerIn(game, booked.offerId);
  if (!booked || !offer || booked.week !== house.week || booked.season !== house.season || competitions.running?.offer.id === offer.id) return null;
  const mine = competitions.ridden.find((c) => c.offer.id === offer.id), c = mine ?? rideWithout(offer, ridersNow(game), house.colours);
  if (!c) return null;
  const { title } = textOf(offer), held = countUp(booked, offer, house.renown, hosting.fame, championOf(game, c), finishedIn(game, offer.id)?.crowns ?? 0, showRenown(game)), { champion, crowd, gateMoney, stall, damage, renown } = held;
  let h = note(house, { what: 'news', text: fill(champion.mine ? WORDS.mine : WORDS.theirs, { name: champion.name }) });
  h = change(h, { crowns: gateMoney, renown }, fill(WORDS.gate, { title, n: crowd }));
  if (stall) h = change(h, { crowns: stall }, fill(WORDS.stall, { title }));
  if (damage) h = change(h, { crowns: -damage }, fill(WORDS.damage, { title }));
  const over = finishedIn(game, offer.id) ? competitions.finished : [...competitions.finished, { id: offer.id, week: offer.week, crowns: 0, renown: 0, hurts: [], finishes: [] }];
  return { held, game: playedIt({ ...game, house: h, competitions: { ...competitions, finished: over }, hosting: { fame: held.fame[1], booked: null, held: [...hosting.held, held].slice(-HOSTING.kept) } }) };
}

export const hosting: System<Game, 'hosting'> = {
  id: 'hosting',
  fresh: (): Hosting => newHosting(),
  check: checkHosting,
  // After the competitions' own step, which finishes anything you walked out of. It has to happen this week or not at all.
  steps: [{ id: 'hosting', when: 'competitions', run: (game) => holdTourney(game)?.game ?? game }],
  screens: [{ id: 'hosting', label: 'Host a tourney', place: 'inside', at: 'keep', when: (game) => isOpen(game, 'hosting'), hello: 'host',
    notice: (game) => (isOpen(game, 'hosting') && !hasSaid(game, 'host') && !whyNoTourney(game) ? 'Hold a tourney' : null), load: () => import('../ui/screens/hosting') }],
};
