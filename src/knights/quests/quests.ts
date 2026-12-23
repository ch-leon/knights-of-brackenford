// src/knights/quests/quests.ts — offers, sending, being away, and coming home. Pure: every function
// takes a state and gives back a new one, and nothing here knows how it is drawn or saved.
import { bondReasons, type BondReason } from '../bonds';
import { extraCoins, extraWeeks, hurtWeeksFor } from '../people/habits';
import { questDef, rewardFor } from './catalogue';
import { payFor } from './road';
import { QUEST_IDS, QUESTS, type QuestId } from './content';
import { diceFor } from './dice';
import { bestFirst, chanceFor, reasonFor, type Reason } from './odds';
import { dueParts, isOpen, nameList, remember, storyOf } from './storyline';
import { QUEST_TUNING } from './tuning';
import { QUEST_KINDS, type Expedition, type News, type Offer, type Purse, type QuestKind, type QuestKnight, type QuestState, type RewardItem } from './types';
import type { Rng } from '../../utils/rng';

const EMPTY_PURSE: Purse = { coins: 0, renown: 0, land: 0, gear: [], patrons: [], knights: 0 };

export function startQuests(seed: number): QuestState {
  if (!Number.isInteger(seed)) throw new Error('A quest seed is a whole number');
  const blank: QuestState = { seed, week: 1, offers: [], out: [], hurt: {}, resting: {}, stories: {}, purse: EMPTY_PURSE, news: [] };
  const dice = diceFor(seed, 1, 'opening');
  let state = blank;
  for (let i = 0; i < QUEST_TUNING.board.opening; i++) state = postOffer(state, dice, state.offers.map((o) => QUESTS[o.questId].kind));
  return state;
}

// ── The board ──────────────────────────────────────────────────────────────

/** Quests that could turn up now: not on the board, not being done, not seen lately, and not out of turn in a story. A bare board can't be fussy, so then it is whichever has rested longest. */
function waiting(state: QuestState): QuestId[] {
  const free = QUEST_IDS.filter((id) => !state.offers.some((o) => o.questId === id) && !state.out.some((e) => e.offer.questId === id) && isOpen(state, id));
  const until = (id: QuestId): number => state.resting[id] ?? 0, rested = free.filter((id) => until(id) <= state.week);
  if (rested.length || state.offers.length) return rested;
  const soonest = Math.min(...free.map(until));
  return free.filter((id) => until(id) === soonest);
}

/** The next part of a story comes first. Otherwise pick a kind by how often it turns up, then one of its quests. Nothing happens if every quest is resting. */
function postOffer(state: QuestState, dice: Rng, skip: readonly QuestKind[] = []): QuestState {
  const ready = waiting(state), kindRoll = dice.next(), questRoll = dice.next(), next = dueParts(state).find((id) => ready.includes(id));
  if (next) return post(state, next);
  const kinds = QUEST_KINDS.filter((k) => !skip.includes(k) && ready.some((id) => QUESTS[id].kind === k));
  let left = kindRoll * kinds.reduce((n, k) => n + QUEST_TUNING.kinds[k].often, 0);
  const kind = kinds.find((k) => (left -= QUEST_TUNING.kinds[k].often) < 0);
  if (!kind) return state;
  const choices = ready.filter((id) => QUESTS[id].kind === kind);
  return post(state, choices[Math.floor(questRoll * choices.length)]!);
}
function post(state: QuestState, questId: QuestId): QuestState {
  const offer: Offer = { id: `${questId}-${state.week}`, questId, since: state.week, lastWeek: state.week + questDef(questId).open - 1 };
  return { ...state, offers: [...state.offers, offer], news: [...state.news, { kind: 'arrived', questId }] };
}

const rest = (state: QuestState, questId: QuestId, weeks: number): QuestState => ({ ...state, resting: { ...state.resting, [questId]: state.week + weeks } });

// ── Who can go ─────────────────────────────────────────────────────────────

export type Whereabouts = { at: 'home' } | { at: 'away'; questId: QuestId; weeks: number } | { at: 'hurt'; weeks: number };

/** Where a knight is this week, and for how many more weeks. Only a knight at home can ride in a tourney or go on a quest. */
export function whereabouts(state: QuestState, knightId: string): Whereabouts {
  const trip = state.out.find((e) => e.party.some((k) => k.id === knightId));
  if (trip) return { at: 'away', questId: trip.offer.questId, weeks: trip.backWeek - state.week };
  const fit = state.hurt[knightId] ?? 0;
  return fit > state.week ? { at: 'hurt', weeks: fit - state.week } : { at: 'home' };
}
export const atHome = <K extends { id: string }>(state: QuestState, house: readonly K[]): K[] => house.filter((k) => whereabouts(state, k.id).at === 'home');

export type RefusalReason = 'not-offered' | 'unknown-knight' | 'busy' | 'too-few' | 'too-many';
export interface Refusal { ok: false; reason: RefusalReason; message: string }
const refuse = (reason: RefusalReason, message: string): Refusal => ({ ok: false, reason, message });

export interface QuestPreview {
  offer: Offer;
  /** Best suited first. */
  party: readonly QuestKnight[];
  chance: number;
  /** Why each of them suits it, or doesn't, in party order. */
  reasons: readonly (Reason & { knightId: string })[];
  /** The friends, rivals and quarrels among them, and what each does to the chance. */
  bonds: readonly BondReason[];
  /** Every week they are away, from this one. */
  weeksAway: readonly number[];
  backWeek: number;
  reward: readonly RewardItem[];
  /** Weeks each is hurt if it fails, in party order. */
  hurts: readonly { knightId: string; weeks: number }[];
  /** The longest of those. */
  hurtWeeks: number;
}

/** The one calculation behind the board and the send button: what you are shown is what you get. Changes nothing. */
export function previewQuest(state: QuestState, house: readonly QuestKnight[], offerId: string, partyIds: readonly string[]): { ok: true; preview: QuestPreview } | Refusal {
  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) return refuse('not-offered', 'That quest is no longer on the board.');
  const def = questDef(offer.questId), [fewest, most] = def.party;
  const chosen = house.filter((k) => partyIds.includes(k.id));
  if (chosen.length !== partyIds.length) return refuse('unknown-knight', 'Pick knights from your own house.');
  const busy = chosen.find((k) => whereabouts(state, k.id).at !== 'home');
  if (busy) return refuse('busy', `${busy.name} is ${whereabouts(state, busy.id).at === 'hurt' ? 'still in the infirmary' : 'already away'}.`);
  if (chosen.length < fewest) return refuse('too-few', fewest === 1 ? 'Pick who goes.' : `This one needs at least ${fewest} knights.`);
  if (chosen.length > most) return refuse('too-many', most === 1 ? 'They only asked for one.' : `No more than ${most} on this one.`);
  const party = bestFirst(offer.questId, chosen), weeks = def.weeks + extraWeeks(party);
  const hurts = party.map((k) => ({ knightId: k.id, weeks: hurtWeeksFor(def.hurt, k.traits) }));
  return { ok: true, preview: {
    offer, party, chance: chanceFor(offer.questId, party), reasons: party.map((k) => ({ knightId: k.id, ...reasonFor(offer.questId, k) })),
    bonds: bondReasons(def.kind, party),
    weeksAway: Array.from({ length: weeks }, (_, i) => state.week + i), backWeek: state.week + weeks,
    reward: rewardFor(offer.questId, extraCoins(party, def.kind, def.pay.coins)), hurts, hurtWeeks: Math.max(...hurts.map((k) => k.weeks)),
  } };
}

export function sendQuest(state: QuestState, house: readonly QuestKnight[], offerId: string, partyIds: readonly string[]): { ok: true; state: QuestState } | Refusal {
  const seen = previewQuest(state, house, offerId, partyIds);
  if (!seen.ok) return seen;
  const { offer, party, chance, backWeek, hurts } = seen.preview, { kind, pay, hurt } = questDef(offer.questId);
  // Settled now, with everything else they were shown: only what differs from the quest's own numbers is written down.
  const extra = extraCoins(party, kind, pay.coins);
  const going = party.map(({ id, name }, i) => ({ id, name, ...(hurts[i]!.weeks === hurt ? {} : { hurtWeeks: hurts[i]!.weeks }) }));
  const trip: Expedition = { offer, party: going, chance, ...(extra ? { extraCoins: extra } : {}), leftWeek: state.week, backWeek };
  return { ok: true, state: { ...state, offers: state.offers.filter((o) => o.id !== offer.id), out: [...state.out, trip] } };
}

// ── The week turns ─────────────────────────────────────────────────────────

export function tellStory(questId: QuestId, success: boolean, names: readonly string[]): string {
  return QUESTS[questId][success ? 'success' : 'failure'].split('{party}').join(nameList(names)).split('{lead}').join(names[0] ?? '');
}

function bank(purse: Purse, reward: readonly RewardItem[]): Purse {
  let { coins, renown, land, knights } = purse;
  const gear = [...purse.gear], patrons = [...purse.patrons];
  for (const r of reward) {
    if (r.kind === 'coins') coins += r.amount;
    else if (r.kind === 'renown') renown += r.amount;
    else if (r.kind === 'land') land += r.amount;
    else if (r.kind === 'knight') knights += r.amount;
    else if (r.kind === 'gear') gear.push(...Array.from({ length: r.amount }, () => r.gear));
    else if (r.kind === 'patron') patrons.push(...Array.from({ length: r.amount }, () => r.patron));
  }
  return { coins, renown, land, knights, gear, patrons };
}

/** They made it, or they come home hurt with nothing. Nobody dies. */
function comeHome(state: QuestState, trip: Expedition): QuestState {
  const { questId } = trip.offer, def = questDef(questId), { restDone, restMissed, storyRest } = QUEST_TUNING.board;
  // Called home, it never ended: a story stays where it was, and the quest can turn up again.
  if (trip.called) return rest({ ...state, out: state.out.filter((e) => e !== trip), news: [...state.news, { kind: 'recalled', questId, party: trip.party }] }, questId, restMissed);
  const success = diceFor(state.seed, trip.offer.since, `fate:${questId}`).next() < trip.chance;
  const reward = success ? payFor(questId, trip.answer, trip.extraCoins) : [], hurtWeeks = success ? 0 : def.hurt;
  const hurt = { ...state.hurt };
  if (!success) for (const k of trip.party) hurt[k.id] = state.week + (k.hurtWeeks ?? hurtWeeks);
  const names = trip.party.map((k) => k.name), { stories, more } = remember(state, questId, success ? 'success' : 'failure', names);
  const news: News = { kind: 'returned', questId, party: trip.party, success, chance: trip.chance, story: tellStory(questId, success, names), reward, hurtWeeks, more };
  const home = rest({ ...state, stories, out: state.out.filter((e) => e !== trip), hurt, purse: bank(state.purse, reward), news: [...state.news, news] }, questId, success ? restDone : restMissed);
  const first = storyOf(questId);
  return first && !more ? rest(home, first, storyRest) : home;
}

/** On to the next week: knights come home, old offers lapse, new ones turn up. */
export function nextWeek(before: QuestState): QuestState {
  const { most, arrivals, restMissed } = QUEST_TUNING.board, week = before.week + 1;
  const hurt = Object.fromEntries(Object.entries(before.hurt).filter(([, fit]) => fit > week));
  let state: QuestState = { ...before, week, hurt, news: [] };
  for (const trip of before.out) if (trip.backWeek <= week) state = comeHome(state, trip);
  for (const offer of before.offers) {
    if (offer.lastWeek >= week) continue;
    state = rest({ ...state, offers: state.offers.filter((o) => o !== offer), news: [...state.news, { kind: 'lapsed', questId: offer.questId }] }, offer.questId, restMissed);
  }
  const dice = diceFor(state.seed, week, 'arrivals');
  let roll = dice.next(), fresh = arrivals.findIndex((chance) => (roll -= chance) < 0);
  if (fresh < 0) fresh = 0;
  if (state.offers.length === 0) fresh = Math.max(1, fresh);
  for (let i = 0; i < fresh && state.offers.length < most; i++) state = postOffer(state, dice);
  return state;
}
