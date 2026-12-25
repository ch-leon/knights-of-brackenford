// src/knights/game/quests.ts — the quest board as the house lives it: what is offered, who can go, who is
// out and who came home. The rules are in src/knights/quests/, and what a quest pays the house in
// src/knights/house/questing.ts. The stories' memory is part of this section, so it is saved with it.
import { callOffQuest, questsStep, SEASON, sendOnQuest, whereabouts, type HouseKnight } from '../house';
import {
  answerLetter, chanceAfter, fitOf, isQuest, letterFrom, payFor, pitchFor, previewQuest, questDef, reasonFor, recallFor, startQuests, type Expedition, type Fit, type Letter, type News, type Offer as QuestOffer, type QuestPreview, type QuestState, type RewardItem, type RoadAnswer,
} from '../quests';
import { bringHome } from './finds';
import { legsIn } from './legs';
import { turnUp } from './lodgers';
import { sentSpent } from './memory';
import { isOpen } from './opening';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

export const QUESTING = {
  /** The most knights out on quests at once, so a competition always has a choice of riders. */
  mostAway: 3,
} as const;

export type Homecoming = Extract<News, { kind: 'returned' }>;
/** Everyone who came home as this week began. */
export const homeThisWeek = (game: Game): Homecoming[] => game.quests.news.filter((n): n is Homecoming => n.kind === 'returned');
export const boardIsUp = (game: Game): boolean => isOpen(game, 'quests');
export const questOffer = (game: Game, offerId: string): QuestOffer | undefined => game.quests.offers.find((o) => o.id === offerId);
/** The pitch, and how the story's last part went if it follows one. */
export const questWords = (game: Game, offer: QuestOffer): { pitch: string; recall: string | null } => ({ pitch: pitchFor(game.quests, offer.questId), recall: recallFor(game.quests, offer.questId) });

export const outOnQuests = (game: Game): number => game.quests.out.reduce((n, e) => n + e.party.length, 0);
/** How many can go on this one now: what it asks for, less whoever is out already. */
export const mostFor = (game: Game, offer: QuestOffer): number => Math.max(0, Math.min(questDef(offer.questId).party[1], QUESTING.mostAway - outOnQuests(game)));

export interface Candidate { knight: HouseKnight; /** Why they can't go, or null. */ busy: string | null; fit: Fit; reason: string }
/** The whole house against one quest, whoever suits it best first and whoever can't go last. */
export function candidates(game: Game, offer: QuestOffer): Candidate[] {
  const { house } = game, order: readonly Fit[] = ['ideal', 'good', 'fair', 'poor'];
  return house.knights.map((knight): Candidate => {
    const at = whereabouts(house, knight.id), weeks = at.at === 'home' ? '' : at.weeks === 1 ? '1 week' : `${at.weeks} weeks`;
    return { knight, busy: at.at === 'home' ? null : at.at === 'hurt' ? `Hurt, ${weeks}` : `Away, ${weeks}`, fit: fitOf(offer.questId, knight), reason: reasonFor(offer.questId, knight).text };
  }).sort((a, b) => Number(!!a.busy) - Number(!!b.busy) || order.indexOf(a.fit) - order.indexOf(b.fit));
}

/** Why this party can't be sent, or null. */
export function whyNotSend(game: Game, offerId: string, ids: readonly string[]): string | null {
  const offer = questOffer(game, offerId);
  if (!offer) return 'That quest is no longer on the board';
  const [fewest] = questDef(offer.questId).party, room = QUESTING.mostAway - outOnQuests(game);
  if (room < fewest) return room <= 0 ? `${QUESTING.mostAway} are away already` : `Needs ${fewest}, and only ${room} more can be away`;
  if (!ids.length) return fewest === 1 ? 'Pick who goes' : `Pick at least ${fewest}`;
  if (ids.length > room) return `Only ${room} more can be away`;
  const sent = sendOnQuest(game, offerId, ids);
  return sent.ok ? null : sent.message.replace(/\.$/, '');
}

export interface Outing extends QuestPreview { /** They would miss the Grand Tourney. */ missesGrand: boolean }
/** What you are told before they go, for a party that could. The chance shown is the one rolled. */
export function outing(game: Game, offerId: string, ids: readonly string[]): Outing | null {
  const seen = previewQuest(game.quests, game.house.knights, offerId, ids);
  return seen.ok ? { ...seen.preview, missesGrand: game.house.week + seen.preview.weeksAway.length > SEASON.weeks } : null;
}

export function sendParty(game: Game, offerId: string, ids: readonly string[]): { ok: true; game: Game } | { ok: false; message: string } {
  const message = whyNotSend(game, offerId, ids);
  if (message) return { ok: false, message };
  const offer = questOffer(game, offerId)!, sent = sendOnQuest(game, offerId, ids);
  return sent.ok ? { ok: true, game: sentSpent(sent.game, ids.filter((id) => legsIn(game, id) === 'spent'), `quest:${offer.questId}`) } : sent;
}

// ── Letters from the road ──────────────────────────────────────────────────

export interface Mail { trip: Expedition; letter: Letter; /** What each answer would make of it. Saying nothing leaves it as it is. */ after: Readonly<Record<RoadAnswer, { chance: number; pays: readonly RewardItem[] }>> }
/** Letters waiting for an answer. */
export const mail = (game: Game): Mail[] => game.quests.out.flatMap((trip): Mail[] => {
  const letter = letterFrom(game.quests, trip), told = (answer: RoadAnswer): Mail['after'][RoadAnswer] => ({ chance: chanceAfter(trip, answer), pays: payFor(trip.offer.questId, answer, trip.extraCoins) });
  return letter ? [{ trip, letter, after: { push: told('push'), safe: told('safe') } }] : [];
});
export function reply(game: Game, offerId: string, answer: RoadAnswer | 'home'): { ok: true; game: Game } | { ok: false; message: string } {
  if (answer === 'home') return callOffQuest(game, offerId);
  const told = answerLetter(game.quests, offerId, answer);
  return told.ok ? { ok: true, game: { ...game, quests: told.state } } : told;
}

// ── Saving ─────────────────────────────────────────────────────────────────

export function checkQuests(v: unknown): string | null {
  if (!isRecord(v)) return 'not an object';
  const all = (list: unknown, ok: (o: Record<string, unknown>) => boolean): boolean => Array.isArray(list) && list.every((o) => isRecord(o) && ok(o));
  const offer = (o: unknown): boolean => isRecord(o) && typeof o.id === 'string' && isQuest(o.questId) && Number.isInteger(o.since) && Number.isInteger(o.lastWeek);
  return firstProblem(
    [Number.isInteger(v.seed) && Number.isInteger(v.week), 'no seed or week'], [all(v.offers, offer), 'the board is broken, or has something unknown on it'],
    [all(v.out, (e) => offer(e.offer) && Array.isArray(e.party) && Number.isFinite(e.chance) && Number.isInteger(e.backWeek) && (e.answer === undefined || e.answer === 'push' || e.answer === 'safe')), 'a party is lost'],
    [isRecord(v.stories) && Object.entries(v.stories).every(([id, m]) => isQuest(id) && isRecord(m) && Number.isInteger(m.told) && (m.last === null || (isRecord(m.last) && isQuest(m.last.questId) && Array.isArray(m.last.names)))), 'a story has lost its place'],
    [isRecord(v.hurt) && isRecord(v.resting) && isRecord(v.purse) && all(v.news, (n) => n.kind === 'tourney' || isQuest(n.questId)), 'the records are missing'],
  );
}

export const quests: System<Game, 'quests'> = {
  id: 'quests',
  // The board counts its own weeks. In a house that never had one, it starts from its first.
  fresh: (house): QuestState => startQuests(house.seed),
  check: checkQuests,
  steps: [
    questsStep<Game>(),
    // What they found goes in the armoury, unless it is there already.
    { id: 'quests-found', when: 'quests', run: (game) => homeThisWeek(game).filter((n) => n.success && n.party[0]).reduce((now, n) => n.reward.reduce((g, r) => (r.kind === 'gear' ? bringHome(g, r.gear, n.party[0]!) : g), now), game) },
    // Some of what they meet out there follows them home.
    { id: 'quests-followed', when: 'quests', run: (game) => homeThisWeek(game).filter((n) => n.success).reduce((now, n) => turnUp(now, n.questId), game) },
  ],
  screens: [{ id: 'quests', label: 'Quests', place: 'home', when: boardIsUp, hello: 'quests', load: () => import('../ui/screens/quests') }],
};
