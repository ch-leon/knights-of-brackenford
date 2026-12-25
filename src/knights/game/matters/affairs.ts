// src/knights/game/matters/affairs.ts — families who live here and come to court: what each of them wants, who they have fallen out
// with, and what comes of it seasons later. The words and choices are all in src/knights/families/affairs.ts. This turns each into a
// Matter: who may come, what an answer costs, and what is written down.
import { affair, AFFAIR_IDS, chapter, FAMILIES, FAMILIES_TUNING, FAMILY_WORDS as W, type AffairAnswer, type AffairId, type Chapter, type FamilyId, type Side } from '../../families';
import { knightIn, turnOf, wageBill, atHome } from '../../house';
import { diceFor } from '../../quests/dice';
import { askedBack, comeBack, homeOf, minds, settleAffair, settlerIn, turnAway, wouldTake } from '../families';
import type { Game } from '../systems';
import { ignored, pickHome, the, type Answer, type Caller, type Mark, type Matter } from './matter';

const { affairs: T, comeHome: HOME } = FAMILIES_TUNING;
const crownsFor = (game: Game, shares: number): number => shares * Math.max(T.least, Math.round(wageBill(game.house) * T.pay));
const say = (text: string, knight: string): string => text.split('{k}').join(knight);
/** A family's own knight remembers whatever they do. */
const withKin = (game: Game, id: FamilyId): string[] => { const { kin } = FAMILIES[id]; return kin && knightIn(game.house, kin) ? [id, kin] : [id]; };

// ── When ───────────────────────────────────────────────────────────────────

/** The chapter that could come up now, or null: it is over, or it isn't time, or somebody in it isn't here. */
function due(game: Game, id: AffairId): Chapter | null {
  const { between, knight, weeks } = affair(id), told = game.families.told?.[id], turn = turnOf(game.house);
  if (!between.every((f) => settlerIn(game, f)) || (told && told.next === null)) return null;
  if (told) return turn >= told.turn + T.later + diceFor(game.house.seed, told.turn, `affair:${id}`).int(0, T.spread) ? chapter(id, told.next) ?? null : null;
  if (weeks && !weeks.includes(game.house.week)) return null;
  if (knight && !atHome(game.house).some((k) => k.id === knight)) return null;
  const last = Math.max(-T.gap, ...Object.values(game.families.told ?? {}).map((t) => t.turn));
  const settledIn = between.every((f) => turn - settlerIn(game, f)!.since >= T.here && (between.length > 1 || homeOf(game, f)));
  return settledIn && turn - last >= T.gap ? affair(id).first : null;
}

// ── What is said ───────────────────────────────────────────────────────────

/** Who got their way and who didn't. Where it was one against the other, both will know whose side you took. */
function marksOf(game: Game, feel: NonNullable<AffairAnswer['feel']>, knight: string): Mark[] {
  const all = (Object.entries(feel) as [Side, number][]).map(([side, n]) => ({ n, who: side === 'knight' ? [knight] : withKin(game, side).filter((id) => id !== knight || !('knight' in feel)) }));
  const against = (n: number): string[] => all.filter((o) => Math.sign(o.n) === -Math.sign(n)).flatMap((o) => o.who.slice(0, 1));
  return all.map(({ n, who }) => { const instead = against(n); return { who, did: n > 0 ? 'granted' : 'refused', weight: n, ...(instead.length ? { instead } : {}) }; });
}
function answerFrom(game: Game, id: AffairId, a: AffairAnswer, about: string): Answer {
  const { name } = the(game, about), crowns = a.pay ? -crownsFor(game, a.pay) : a.earn ? crownsFor(game, a.earn) : 0, { out, feel } = a;
  return {
    say: say(a.say, name), then: say(a.then, name), ...(crowns ? { crowns } : {}), ...(a.renown ? { renown: a.renown } : {}), ...(a.away ? { away: { who: [about], title: a.away } } : {}),
    ...(feel ? { marks: marksOf(game, feel, about) } : {}), ...(out ? { more: sentAway(game, out) } : {}),
    also: (g) => { const next = settleAffair(g, id, a.next ?? null); return out ? turnAway(next, out, 'sentAway') : next; },
  };
}
/** Who goes, where to, and who will mind: all of it before you press. */
function sentAway(game: Game, id: FamilyId): string {
  const { badly, gladly } = minds(game, id), lord = wouldTake(game, id)?.lord, f = FAMILIES[id];
  return [W.up(W.never(f, lord ?? null)).replace(/\.$/, ''), ...W.minds(badly.map((o) => FAMILIES[o]), gladly.map((o) => FAMILIES[o]))].join('. ');
}

const matterFor = (id: AffairId): Matter => ({
  id, silly: true, again: 1,
  callers(game): Caller[] {
    const c = due(game, id), { between, knight } = affair(id), about = knight ? [knight] : pickHome(game, id, 1);
    return c && about.length ? [{ who: c.by, about, pull: game.families.told?.[id] ? T.pull.later : between.length > 1 ? T.pull.quarrel : T.pull.wish }] : [];
  },
  // One of them may have gone since this morning.
  stands: (game, { about }) => about.length === 1 && affair(id).between.every((f) => settlerIn(game, f)) && game.families.told?.[id]?.next !== null && !!chapter(id, game.families.told?.[id]?.next ?? null),
  scene(game, { about: [about] }) {
    const c = chapter(id, game.families.told?.[id]?.next ?? null)!, { name } = the(game, about), who = withKin(game, c.by);
    return {
      says: say(c.says, name), answers: c.answers.map((a) => answerFrom(game, id, a, about!)),
      never: { warning: W.noAnswer(who.map((o) => knightIn(game.house, o)?.name ?? FAMILIES[o as FamilyId].name)), then: say(c.never.then, name), marks: [ignored(...who)], also: (g) => settleAffair(g, id, c.never.next ?? null) },
    };
  },
});
export const AFFAIR_MATTERS: readonly Matter[] = AFFAIR_IDS.map(matterFor);

// ── Coming home ────────────────────────────────────────────────────────────

/** Whoever this family likes and you sent away, if they had lived here and have been gone long enough. */
function missed(game: Game, who: string): FamilyId | null {
  const friend = settlerIn(game, who as FamilyId) ? FAMILIES[who as FamilyId].friend : null, gone = friend && game.families.gone.find((g) => g.id === friend);
  return gone && gone.to && gone.since < gone.left && turnOf(game.house) - gone.left >= HOME.after && !game.families.askedBack?.includes(gone.id) ? gone.id : null;
}
export const comeHome: Matter = {
  id: 'comeHome', silly: true, again: 1,
  callers: (game) => { const about = pickHome(game, 'comeHome', 1); return about.length ? game.families.here.flatMap(({ id }): Caller[] => (missed(game, id) ? [{ who: id, about, pull: T.pull.home }] : [])) : []; },
  stands: (game, { who }) => missed(game, who) !== null,
  scene(game, { who, about: [about] }) {
    const id = missed(game, who)!, friend = who as FamilyId, f = FAMILIES[friend], g = FAMILIES[id], k = the(game, about), { foe } = g;
    // Whoever couldn't stand them has got used to the quiet.
    const marks: Mark[] = [{ who: withKin(game, friend), did: 'granted', weight: HOME.remembers }, ...(foe && settlerIn(game, foe) ? [{ who: withKin(game, foe), did: 'refused' as const, weight: -HOME.remembers, instead: [friend] }] : [])];
    const fetch = { marks, more: W.home.more, also: (o: Game) => comeBack(askedBack(o, id), id) };
    return {
      says: W.home.says(g),
      answers: [
        { say: W.home.pay, crowns: -crownsFor(game, HOME.pay), ...fetch, then: W.home.payThen(g) },
        { say: W.home.night(k.name), renown: HOME.renown, away: { who: [k.id], title: W.home.nightTitle }, ...fetch, then: W.home.nightThen(g, k.name) },
        { say: W.home.no, marks: [{ who: withKin(game, friend), did: 'refused', weight: -HOME.remembers }], also: (o) => askedBack(o, id), then: W.home.noThen(f, g) },
      ],
      never: { warning: W.noAnswer([f.name]), then: W.home.never(f), marks: [ignored(...withKin(game, friend))], also: (o) => askedBack(o, id) },
    };
  },
};
