// src/knights/game/matters/armoury.ts — what people come to court about when it's about the armoury: two knights and one horse, a smith
// with one pair of hands, an offer for somebody's friend, and an old horse who has nearly finished.
import { branch } from '../../people/roll';
import { feelingBetween } from '../../bonds';
import { inLastSeason, isHorse, knowsRider, mend, mendQueue, nameOf, promiseHorse, toGrass, type HorseThing, type Thing } from '../../armoury';
import { COURT } from '../../court';
import { atHome, SEASON, turnOf, type HouseKnight } from '../../house';
import { NEIGHBOUR_IDS, NEIGHBOURS } from '../../neighbours';
import { isOut, mendsLeft } from '../smith';
import { knownBy, promisedTo, sellingText, soldTheirs } from '../minds';
import type { Game } from '../systems';
import { HORSE_PRICES, ignored, no, oneOf, sided, the, yes, type Answer, type Matter } from './matter';

const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
const seasonEnds = ({ house }: Game): number => turnOf(house) + SEASON.weeks - house.week;
const rides = (t: HorseThing, id: string): number => t.horse.together?.[id] ?? 0;
const horses = (game: Game): HorseThing[] => game.armoury.things.filter(isHorse);
/** In its stall, or it will be by the time anybody wants it. */
const about = (game: Game, t: Thing): boolean => !isOut(game, t.id) && (!t.away || t.away.until <= turnOf(game.house) + 1);
/** The horse this knight knows best, out of those that will do. */
const theirs = (game: Game, id: string, fits: (t: HorseThing) => boolean): HorseThing | undefined => horses(game).filter((t) => knowsRider(t, id) && fits(t)).sort((a, b) => rides(b, id) - rides(a, id))[0];
/** Tell the armoury whose it is, so that they have it on next time and nobody else does. */
function given(game: Game, t: HorseThing, to: string): Game {
  const wearing = Object.fromEntries(Object.entries(game.armoury.wearing).map(([id, { horse, ...on }]) => [id, id === to || horse === t.id ? on : { ...on, ...(horse ? { horse } : {}) }]));
  return { ...game, armoury: promiseHorse({ ...game.armoury, wearing: { ...wearing, [to]: { ...wearing[to], horse: t.id } } }, t.id, to, seasonEnds(game)) };
}

// ── Two knights, one horse ─────────────────────────────────────────────────

/** The horse they both want: the one the first of them knows best. */
const wanted = (game: Game, who: string): HorseThing | undefined => theirs(game, who, (t) => !promisedTo(game, t) && !inLastSeason(t.horse, turnOf(game.house)) && about(game, t));
/** Who else wants it: somebody it knows as well, or somebody who can't stand the first and hasn't a horse to call their own. */
function claimant(game: Game, k: HouseKnight, t: HorseThing): HouseKnight | undefined {
  const has = (o: HouseKnight): boolean => horses(game).some((h) => h !== t && knowsRider(h, o.id));
  return atHome(game.house).filter((o) => o !== k && !has(o) && feelingBetween(k, o) !== 'friends' && (knowsRider(t, o.id) || feelingBetween(k, o) !== null || rides(t, o.id) > 0)).sort((a, b) => rides(t, b.id) - rides(t, a.id))[0];
}
export const sameHorse: Matter = {
  id: 'sameHorse', again: 10,
  callers: (game) => {
    // It only matters with one of the great days coming.
    if (!COURT.mainEvents.some((w) => w > game.house.week && w <= game.house.week + HORSE_PRICES.soon)) return [];
    return atHome(game.house).flatMap((k) => { const t = wanted(game, k.id), o = t && claimant(game, k, t); return o ? [{ who: k.id, about: [o.id], pull: 2 }] : []; });
  },
  stands: (game, { who }) => wanted(game, who) !== undefined,
  scene(game, { who, about: [other] }) {
    const a = the(game, who), b = the(game, other), t = wanted(game, who)!, { name } = t.horse, event = game.house.week < COURT.mainEvents[0]! ? 'the Quarter-Day' : 'the Grand Tourney';
    const gets = (k: HouseKnight, o: HouseKnight): Answer => ({
      say: `${name} is ${k.name}’s, until the season ends.`, more: `${o.name} can’t ride ${name} without upsetting ${k.name}`, marks: sided(k.id, o.id), also: (g) => given(g, t, k.id),
      then: k === a ? `${k.name} goes straight to the stables to tell ${name}, who was asleep. ${o.name} is looking at the other horses.` : `${k.name} thanks you, twice. ${o.name} asks to say goodbye to ${name}, as if it were moving further than one stall.`,
    });
    return {
      says: oneOf(game, `It’s about ${event}. I’d like ${name}. We know each other. ${b.name} would like ${name} as well, and has been bringing apples.`,
        `${b.name} wants ${name} for ${event}. So do I. ${name} has my teeth marks on the bridle. It’s a long story, but we’re close.`),
      answers: [gets(a, b), gets(b, a), { say: 'It’s the house’s horse. I’ll say on the day.', marks: [no(a.id, b.id)], then: `They walk out together, agreeing about you. It’s the first thing they have agreed on all year.` }],
      never: { warning: `${a.name} and ${b.name} will both take it as a no.`, then: `Nobody said who would ride ${name}. ${a.name} and ${b.name} both slept in the stable, to be sure.`, marks: [ignored(a.id, b.id)] },
    };
  },
};

// ── One smith ──────────────────────────────────────────────────────────────

/** What is waiting that somebody misses, one thing for each of them. */
function broken(game: Game): { t: Thing; k: HouseKnight }[] {
  const out: { t: Thing; k: HouseKnight }[] = [];
  for (const t of mendQueue(game.armoury)) {
    if (t.find || isOut(game, t.id)) continue;
    const k = game.house.knights.find((o) => Object.values(game.armoury.wearing[o.id] ?? {}).includes(t.id));
    if (k && !out.some((o) => o.k === k)) out.push({ t, k });
  }
  return out;
}
const pair = (game: Game, ids: readonly string[]): { t: Thing; k: HouseKnight }[] => ids.flatMap((id) => broken(game).find((b) => b.k.id === id) ?? []);
export const smithsTime: Matter = {
  id: 'smithsTime', again: 9,
  callers: (game) => { const all = broken(game); return all.length > 1 && mendQueue(game.armoury).filter((t) => !t.find).length > mendsLeft(game) ? [{ who: 'wat', about: all.slice(0, 2).map((b) => b.k.id), pull: 1.5 }] : []; },
  // No use choosing once they have both been seen to.
  stands: (game, { about: ids }) => pair(game, ids).length === 2,
  scene(game, { about: ids }) {
    const [a, b] = pair(game, ids) as [{ t: Thing; k: HouseKnight }, { t: Thing; k: HouseKnight }], thing = ({ t }: typeof a): string => lower(nameOf(t));
    const first = (x: typeof a, y: typeof a): Answer => ({
      say: `${x.k.name}’s ${thing(x)} first.`, more: `${x.t.mend} crowns when it’s done`, marks: sided(x.k.id, y.k.id), also: (g) => ({ ...g, armoury: { ...g.armoury, things: g.armoury.things.map(({ first: _, ...t }) => (t.id === x.t.id ? { ...t, first: true as const } : t)) } }),
      then: `Wat starts on ${x.k.name}’s ${thing(x)}. ${y.k.name} watches from the door, being brave about it.`,
    });
    const extra = HORSE_PRICES.candles, turn = turnOf(game.house);
    return {
      says: `I’ve got ${a.k.name}’s ${thing(a)} and ${b.k.name}’s ${thing(b)}, and one pair of hands. They’re both outside, being polite at each other. Whose is first?`,
      answers: [first(a, b), first(b, a), {
        say: 'Both. I’ll pay for the candles.', crowns: -(a.t.mend! + b.t.mend! + extra), marks: [yes(a.k.id, b.k.id)],
        also: (g) => ({ ...g, armoury: mend(mend(g.armoury, a.t.id, turn).armoury, b.t.id, turn).armoury }), then: 'He hammers all night, both nights. Everybody has their things back by the morning, and nobody has slept.',
      }],
      never: { warning: 'Wat will do them in whatever order he likes.', then: 'Wat tossed a coin, and lost it, and spent the afternoon looking for it.', marks: [ignored(a.k.id, b.k.id)] },
    };
  },
};

// ── An offer ───────────────────────────────────────────────────────────────

/** What a neighbour would give for this horse: well over what anybody else would, because they have seen it with its rider. */
export const offerFor = (t: Thing): number => Math.round((Math.max(t.paid, HORSE_PRICES.least) * HORSE_PRICES.offer) / 5) * 5;
const loved = (game: Game, who: string): HorseThing | undefined => theirs(game, who, (t) => !inLastSeason(t.horse, turnOf(game.house)) && !promisedTo(game, t) && about(game, t) && !t.mend);
export const horseOffer: Matter = {
  id: 'horseOffer', again: 14,
  // Nobody asks for the only horse you have.
  callers: (game) => (horses(game).length < 2 ? [] : atHome(game.house).flatMap((k) => (loved(game, k.id) ? [{ who: k.id, pull: 1 }] : []))),
  stands: (game, { who }) => loved(game, who) !== undefined,
  scene(game, { who }) {
    const k = the(game, who), t = loved(game, who)!, { name } = t.horse, crowns = offerFor(t), lend = Math.round(crowns * HORSE_PRICES.lend), turn = turnOf(game.house), felt = sellingText(game, t);
    const buyer = NEIGHBOURS[branch(game.house.seed, `offer ${t.id}`).pick(NEIGHBOUR_IDS)].name;
    return {
      says: `${buyer} has offered ${crowns} crowns for ${name}. I said I’d tell you, so I’m telling you. I haven’t packed ${name}’s things. I’ve hidden them.`,
      answers: [
        { say: `Sell ${name}.`, crowns, ...(felt ? { more: felt } : {}), also: (g) => soldTheirs({ ...g, armoury: { ...g.armoury, things: g.armoury.things.filter((o) => o.id !== t.id) } }, g, t), then: `${k.name} walks ${name} to the gate, and stays there a good while after the road is empty.` },
        { say: `${name} isn’t for sale.`, marks: [yes(who)], then: `${k.name} says that’s good, because ${name} has already eaten the letter.` },
        { say: `Lend ${name} for a week.`, crowns: lend, more: `${name} is away this week`, marks: [no(who)], also: (g) => ({ ...g, armoury: { ...g.armoury, things: g.armoury.things.map((o) => (o.id === t.id ? { ...o, away: { why: 'lent' as const, until: turn + 1 } } : o)) } }), then: `${k.name} sends ${name} off with a list of instructions. It has a second page.` },
      ],
      never: { warning: `${k.name} will worry about it.`, then: `${buyer} got tired of waiting and bought a cow. ${k.name} never knew if you meant to say yes.`, marks: [ignored(who)] },
    };
  },
};

// ── An old horse ───────────────────────────────────────────────────────────

const old = (game: Game, who: string): HorseThing | undefined => theirs(game, who, (t) => inLastSeason(t.horse, turnOf(game.house)) && !promisedTo(game, t) && !isOut(game, t.id));
export const oldHorse: Matter = {
  id: 'oldHorse', again: 6,
  // With the season nearly over there's nothing left to decide.
  callers: (game) => (game.house.week > SEASON.weeks - 2 ? [] : atHome(game.house).flatMap((k) => (old(game, k.id) && knownBy(game, old(game, k.id)!)[0] === k ? [{ who: k.id, pull: 2.5 }] : []))),
  stands: (game, { who }) => old(game, who) !== undefined,
  scene(game, { who }) {
    const k = the(game, who), t = old(game, who)!, { name } = t.horse;
    return {
      says: `${name} is slowing down. Took the gate at a walk this morning, and stopped to look at it. Is it one last season, or is it the field? I’d sooner hear it from you.`,
      answers: [
        { say: `The field. ${name} has earned it.`, more: `${name} stops riding today`, marks: [yes(who)], also: (g) => ({ ...g, armoury: toGrass(g.armoury, t.id, turnOf(g.house)) }), then: `${k.name} takes the saddle off for the last time. ${name} looks at all that grass, and gets started.` },
        { say: `One last season, with nobody but ${k.name}.`, more: `Anybody else riding ${name} will upset ${k.name}`, marks: [yes(who)], also: (g) => given(g, t, who), then: `${k.name} promises to go gently. ${name} has already gone to stand by the saddle.` },
        { say: 'One last season, with whoever needs a horse.', marks: [no(who)], then: `${k.name} nods, and goes to check ${name}’s feet again. All four. Then all four again.` },
      ],
      never: { warning: `${k.name} will take it as a no.`, then: `Nobody said anything about ${name}. ${k.name} is taking the long way round to the stables now, to walk slowly for company.`, marks: [ignored(who)] },
    };
  },
};
