// src/knights/game/oaths.ts — oaths with small print in the house game: hiring on one, seeing it broken, and making
// it up to them. What each oath is and how it is checked is src/knights/people/oaths.ts. It is kept on the knight
// (`oath`), and its share of the week belongs to hiring.ts, so there is nothing here for systems.ts to list.
import { feelingBetween, overAnOath } from '../bonds';
import { CONTRACTS, feeFor, type Length } from '../contracts';
import { atHome, bonded, change, hire, knightIn, note, remember, spend, turnOf, whereabouts, type HouseKnight, type HouseState, type WeekStep } from '../house';
import { argument, OATH_TEXT, oathOf, OATHS, sulking, type Breach, type Facts, type OathOffer, type Recruit, type Sworn } from '../people';
import { diceFor } from '../quests/dice';
import { questDef, type QuestId } from '../quests';
import type { CompetitionId } from '../tourney';
import { decreeNow } from './liege';
import { gaveWord } from './memory';
import { isOpen } from './opening';
import { aboutToBreak, planBreaks, tookPlace } from './promises';
import type { Game } from './systems';

type Done = { ok: true; game: Game } | { ok: false; message: string };

/** Something you are thinking of having a knight do this week. */
export type Plan = { competition: CompetitionId } | { quest: QuestId; /** How long they would be gone, this one included. */ weeks: number }

/** The week so far, as this knight would tell it. */
function factsFor(game: Game, k: Pick<HouseKnight, 'id' | 'order' | 'joined'>, oath: Pick<Sworn, 'since' | 'rode'>, plan?: Plan): Facts {
  const { house, competitions: { calendar, ridden, running } } = game, turn = turnOf(house), at = whereabouts(house, k.id);
  const trip = game.quests.out.find((e) => e.party.some((p) => p.id === k.id));
  const last = house.week + (plan && 'quest' in plan ? plan.weeks - 1 : 0), out = plan && 'quest' in plan ? { id: 'plan', questId: plan.quest } : trip && { id: trip.offer.id, questId: trip.offer.questId };
  return {
    order: k.order, others: house.knights.filter((o) => o.id !== k.id),
    rode: [...ridden, ...(running ? [running] : [])].filter((c) => c.mine.includes(k.id)).map((c) => c.offer.competition).concat(plan && 'competition' in plan ? plan.competition : []),
    rodeLastWeek: oath.rode === turn - 1, idle: turn - Math.max(oath.rode ?? 0, oath.since), quest: out ? { id: out.id, kind: questDef(out.questId).kind } : null,
    hurt: at.at === 'hurt', weeks: turn - k.joined + 1, on: calendar.filter((o) => o.week >= house.week && o.week <= last).map((o) => o.competition), owed: house.owed > 0,
    creatures: game.lodgers.here.length, buildings: game.village.buildings.map((b) => b.id), obeying: decreeNow(game)?.answer === 'obey',
  };
}

/** What would break it if the week ended now, or by the end of a plan. Nothing does in the week they join, while they sulk, or twice over one quest. */
function breach(game: Game, k: HouseKnight, plan?: Plan): Breach | null {
  const { oath } = k, turn = turnOf(game.house) + (plan && 'quest' in plan ? plan.weeks - 1 : 0);
  if (!oath || oath.since >= turn || sulking(k, turn)) return null;
  const how = OATH_TEXT[oath.id].check(factsFor(game, k, oath, plan));
  return how?.quest !== undefined && how.quest === oath.quest ? null : how;
}

// ── Hiring on one ──────────────────────────────────────────────────────────

/** What this stranger wants in writing. Nobody asks until oaths have had their week in opening.ts. */
export const asksFor = (game: Game, r: Recruit): OathOffer | null => (isOpen(game, 'oaths') ? oathOf(r) : null);

/** Why you can't swear this to somebody on the board, or null. Nobody believes an oath that is already broken. */
export function refusesOath(game: Game, offer: OathOffer, r: { id: string; order: HouseKnight['order'] }): string | null {
  const row = OATH_TEXT[offer.id], turn = turnOf(game.house);
  return row.standing && row.check(factsFor(game, { ...r, joined: turn }, { since: turn })) ? 'Already untrue here' : null;
}

/** Take somebody off the board on their terms: a smaller fee, and your word. */
export function hireSworn(game: Game, recruitId: string, seasons: Length = CONTRACTS.usual): Done {
  const recruit = game.hiring.candidates.find((c) => c.recruit.id === recruitId)?.recruit, offer = recruit && asksFor(game, recruit);
  if (!recruit) return { ok: false, message: 'They have already moved on.' };
  if (!offer) return { ok: false, message: 'They haven\u2019t asked for anything.' };
  const message = refusesOath(game, offer, recruit);
  if (message) return { ok: false, message };
  const done = hire(game.house, { ...recruit, fee: feeFor(offer.fee, seasons) }, seasons);
  if (!done.ok) return done;
  // A longer contract costs more, with an oath or without, so what the oath saved grows with it.
  const oath: Sworn = { id: offer.id, since: turnOf(game.house), saved: feeFor(recruit.fee, seasons) - feeFor(offer.fee, seasons) };
  return { ok: true, game: tookPlace(game, { ...game, house: swear(done.house, recruitId, oath), hiring: { ...game.hiring, candidates: game.hiring.candidates.filter((c) => c.recruit !== recruit) } }, recruit) };
}

const swear = (h: HouseState, id: string, oath: Sworn | null): HouseState => ({ ...h, knights: h.knights.map((k) => {
  if (k.id !== id) return k;
  const { oath: _, ...rest } = k;
  return oath ? { ...rest, oath } : rest;
}) });

// ── Living with it ─────────────────────────────────────────────────────────

export interface OathStanding { says: string; rule: string; /** How things stand. */ now: 'kept' | 'atRisk' | 'sulking'; /** Weeks of sulking left, this one included. */ weeks: number; /** What it costs to be let off it. */ owes: number }
/** For a knight's card, or null for somebody who asked for nothing. */
export function oathOn(game: Game, k: HouseKnight): OathStanding | null {
  if (!k.oath) return null;
  const turn = turnOf(game.house), { says, rule } = OATH_TEXT[k.oath.id], sulks = sulking(k, turn);
  return { says, rule, now: sulks ? 'sulking' : breach(game, k) ? 'atRisk' : 'kept', weeks: sulks ? k.oath.sulk! - turn : 0, owes: k.oath.saved };
}

/** Whether doing this would break their oath or your promise: what it says, for a warning, or null. An oath about how the house is has nothing to do with it. */
export function wouldBreak(game: Game, id: string, plan: Plan): string | null {
  const k = knightIn(game.house, id);
  return k?.oath && !OATH_TEXT[k.oath.id].standing && breach(game, k, plan) ? OATH_TEXT[k.oath.id].rule : planBreaks(game, id, plan);
}

/** Pay what the oath saved you. That ends the sulk, and the oath with it. */
export function makeUp(game: Game, id: string): Done {
  const k = knightIn(game.house, id);
  if (!k?.oath) return { ok: false, message: 'They never asked you to swear to anything.' };
  const paid = spend(game.house, k.oath.saved, `${k.name} let you off an oath`);
  return paid.ok ? { ok: true, game: { ...game, house: swear(paid.house, id, null) } } : paid;
}

/** Whoever fell out with you as last week ended. */
const wronged = ({ house }: Game): HouseKnight | undefined => house.knights.find((k) => k.oath?.broke === turnOf(house) - 1 && sulking(k, turnOf(house)));
export function oathNotice(game: Game): string | null {
  const [first, ...more] = aboutToBreak(game), k = wronged(game);
  if (first) return `Last week to keep your word to ${first.name}${more.length ? ` and ${more.length} more` : ''}`;
  return k ? `${k.name} wants a word` : null;
}
/** Somebody has just fallen out with you, or is about to. */
export const oathWaiting = (game: Game): boolean => wronged(game) !== undefined || aboutToBreak(game).length > 0 || game.house.knights.some((k) => breach(game, k) !== null);

// ── The week ───────────────────────────────────────────────────────────────

/** An argument: a line in the diary, a little renown, a sulk, and maybe a quarrel with whoever it was about. */
function breaks(game: Game, k: HouseKnight, oath: Sworn, { who, quest }: Breach): Game {
  const { house } = game, turn = turnOf(house), other = who ? knightIn(house, who) : undefined;
  const friend = atHome(house).some((o) => feelingBetween(k, o) === 'friends'), weeks = OATHS.sulk - (friend ? OATHS.friend : 0);
  const { who: _, ...rest } = oath, now: Sworn = { ...rest, broke: turn, sulk: turn + 1 + weeks, ...(other ? { who: other.name } : {}), ...(quest ? { quest } : {}) };
  let next = note(swear(house, k.id, now), { what: 'news', knightId: k.id, text: argument(now, k.name) });
  if (next.renown > 0) next = change(next, { renown: -OATHS.shame }, `People heard about ${k.name}\u2019s oath`);
  next = remember(next, k.id, ['oath-broken']);
  if (other) next = bonded(next, overAnOath(next.knights, k.id, other.id, turn, diceFor(house.seed, turn, `oath:${k.id}`)));
  return gaveWord({ ...game, house: next }, k.id, 'broke');
}

/** After the week's competitions and wages, and before anybody comes home from a quest and says they were never away. */
export const oathsStep: WeekStep<Game> = {
  id: 'oaths', when: 'competitions', run: (start, { turn, lastOfSeason }) => start.house.knights.filter((k) => k.oath).reduce((game, { id }) => {
    const k = knightIn(game.house, id)!, oath = k.oath!, how = breach(game, k);
    const now: Sworn = factsFor(game, k, oath).rode.length ? { ...oath, rode: turn } : oath;
    if (how) return breaks(game, k, now, how);
    const house = now === oath ? game.house : swear(game.house, id, now);
    const kept = lastOfSeason && turn - Math.max(oath.since, oath.broke ?? 0) >= OATHS.season;
    return kept ? gaveWord({ ...game, house: remember(change(house, { renown: OATHS.honour }, `You kept your word to ${k.name} all season`), id, ['oath-kept']) }, id, 'kept') : { ...game, house };
  }, start),
};
