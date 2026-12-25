// src/knights/game/smith.ts — the Armoury page's half of the armoury: what the house can buy, sell, mend and make better, what stands in
// the way, and what the smith, the fletcher and the horses do as a week ends. The rules are in src/knights/armoury/shop.ts and dealer.ts.
import {
  ARMOURY_TUNING as T, buy, dealerAt, FOR_SALE, horsesOn, improve, lookedAt, mend, mendNow, mendQueue, mendTakes, nameOf, priceOf, roomFor, sell, takes, thingIn, upgradeOf,
  type Deal, type ForSale, type Kinds, type Thing, type ThingSlot, type Yard,
} from '../armoury';
import { change, spend, turnOf, WAGES, type WeekStep } from '../house';
import { WORDS } from '../house/words';
import { pikeDid, pikeIsFree, pikePrice, smithyWeeks } from './brings';
import { soldTheirs } from './minds';
import type { Game } from './systems';

type Sees = Pick<Game, 'house' | 'village' | 'armoury' | 'competitions'>;
type Done = { ok: true; game: Game } | { ok: false; message: string };
const weeks = (n: number): string => (n === 1 ? 'next week' : `in ${n} weeks`);
const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
/** A horse keeps the capital it was christened with. */
const said = (t: Thing): string => (t.horse ? t.horse.name : `the ${lower(nameOf(t))}`);

export const yardOf = ({ village: { buildings } }: Pick<Game, 'village'>): Yard => {
  const has = (id: keyof Yard): boolean => buildings.some((b) => b.id === id);
  return { stables: has('stables'), armoury: has('armoury'), smithy: has('smithy'), fletcher: has('fletcher') };
};
/** It has gone to an event that isn't over, worn or packed. */
export const isOut = ({ competitions: { running } }: Pick<Game, 'competitions'>, id: string): boolean =>
  !!running && running.entrants.some((e) => running.mine.includes(e.id) && [...Object.values(e.kit ?? {}), e.spare?.piece].some((p) => p && 'id' in p && p.id === id));
const isAway = ({ away }: Thing, turn: number): boolean => !!away && away.until > turn;
const poor = (g: Pick<Game, 'house'>, crowns: number): string | null => (crowns > g.house.crowns ? `Costs ${crowns - g.house.crowns} more than you have` : null);

/** Mending places left with the smith this week. */
export const mendsLeft = (g: Sees): number => {
  const turn = turnOf(g.house), taken = g.armoury.things.filter((t) => isAway(t, turn) && t.away!.why === 'mending' && !t.find).length;
  return Math.max(0, (yardOf(g).smithy ? T.mends.withSmithy : T.mends.village) - taken);
};
/** How many weeks until the smith has done this one, if nobody tells him anything. */
export function mendedIn(g: Sees, id: string): number {
  const all = mendQueue(g.armoury), find = all.find((t) => t.id === id && t.find);
  if (find) return mendTakes(find);
  const at = all.filter((t) => !t.find).findIndex((t) => t.id === id), left = mendsLeft(g), each = yardOf(g).smithy ? T.mends.withSmithy : T.mends.village;
  return at < left ? 1 : 2 + Math.floor((at - left) / each);
}

/** Whether this one would go to Marta Pike, who hands it straight back. She does one a week, and no finds. */
export const byPike = (g: Game, t: Thing): boolean => !t.find && pikeIsFree(g);
/** What mending it now would cost. */
export const mendPrice = (g: Game, t: Thing): number => (byPike(g, t) ? pikePrice(t.mend ?? 0) : t.mend ?? 0);

// ── What stands in the way ─────────────────────────────────────────────────

const handsOff = (g: Sees, t: Thing): string | null => (isOut(g, t.id) ? 'Out at an event' : isAway(t, turnOf(g.house)) ? 'Not here at the moment' : null);

export function whyNotBuy(g: Sees, slot: ThingSlot, crowns: number): string | null {
  const { has, most } = roomFor(g.armoury, slot, yardOf(g));
  if (has >= most) return slot === 'horse' ? 'No stall free' : 'No room on the racks';
  return poor(g, crowns);
}
/** What the workshop for this is already busy with, and the turn it is free. */
export function busyWith({ armoury: a, house }: Pick<Game, 'armoury' | 'house'>, where: ReturnType<typeof takes>): { what: string; until: number } | null {
  const turn = turnOf(house);
  if (where === 'fletcher') return a.fletching !== undefined && a.fletching > turn ? { what: 'the lances', until: a.fletching } : null;
  const t = a.things.find((o) => takes(o) === where && isAway(o, turn) && o.away!.why === 'upgrading');
  return t ? { what: said(t), until: t.away!.until } : null;
}
const NEEDS = { stables: 'Needs stables in the village', smithy: 'Needs a smithy in the village', fletcher: 'Needs a fletcher in the village' } as const;
export function whyNotImprove(g: Sees, what: Thing | 'lances'): string | null {
  const next = upgradeOf(what, g.armoury.lances), where = takes(what), busy = busyWith(g, where);
  if (!next) return 'As good as they come';
  const held = what === 'lances' ? null : handsOff(g, what);
  if (held) return held;
  if (what !== 'lances' && what.mend) return 'Needs mending first';
  if (!yardOf(g)[where]) return NEEDS[where];
  if (busy) return `Busy with ${busy.what}. Free ${weeks(busy.until - turnOf(g.house))}`;
  return poor(g, next.crowns);
}
export function whyNotMend(g: Game, t: Thing): string | null {
  if (!t.mend) return 'Nothing wrong with it';
  return handsOff(g, t) ?? (byPike(g, t) ? poor(g, pikePrice(t.mend)) : t.find || mendsLeft(g) ? poor(g, t.mend) : 'The smith is full up this week');
}
export const whyNotSell = (g: Sees, t: Thing): string | null => handsOff(g, t);

// ── Doing it ───────────────────────────────────────────────────────────────

/** Pay for it and put it away. */
function settle(game: Game, why: string | null, deal: () => Deal, text: string): Done {
  if (why) return { ok: false, message: why };
  const { armoury, crowns } = deal(), paid = spend(game.house, crowns, text);
  return paid.ok ? { ok: true, game: { ...game, house: paid.house, armoury } } : paid;
}
const GONE: Done = { ok: false, message: 'That has gone.' };

export function buyThing<S extends (typeof FOR_SALE)[number]>(game: Game, slot: S, kind: Kinds[S]): Done {
  return settle(game, whyNotBuy(game, slot, priceOf(slot, kind)), () => buy(game.armoury, { slot, kind }), `Bought: ${lower(nameOf({ slot, kind, step: 0 }))}`);
}
export const atDealer = ({ armoury, house }: Pick<Game, 'armoury' | 'house'>): readonly ForSale[] | null => horsesOn(armoury, house.seed, turnOf(house));
export function buyHorse(game: Game, id: string): Done {
  const horses = atDealer(game), it = horses?.find((h) => h.id === id);
  if (!it) return GONE;
  return settle(game, whyNotBuy(game, 'horse', it.crowns), () => {
    const got = buy(game.armoury, { slot: 'horse', kind: it.kind, horse: it.horse }, it.crowns);
    return { ...got, armoury: { ...got.armoury, dealt: { visit: dealerAt(turnOf(game.house))!, horses: horses!.filter((h) => h !== it) } } };
  }, `Bought ${it.horse.name}`);
}
/** Having looked at his horses, nobody needs telling that he's here. */
export const seeDealer = (game: Game): Game => { const armoury = lookedAt(game.armoury, game.house.seed, turnOf(game.house)); return armoury === game.armoury ? game : { ...game, armoury }; };

/** Weeks the next step would take, or 0 for the same day. */
export const improveWeeks = (game: Game, what: Thing | 'lances'): number => { const { weeks = 0 } = upgradeOf(what, game.armoury.lances) ?? {}; return takes(what) === 'smithy' ? smithyWeeks(game, weeks) : weeks; };
export function improveThing(game: Game, id: string): Done {
  const t = id === 'lances' ? id : thingIn(game.armoury, id);
  if (!t) return GONE;
  return settle(game, whyNotImprove(game, t), () => improve(game.armoury, id, turnOf(game.house), improveWeeks(game, t)), t === 'lances' ? 'The fletcher, for better lances' : t.horse ? `Training for ${t.horse.name}` : `Work on ${said(t)}`);
}
export function mendThing(game: Game, id: string): Done {
  const t = thingIn(game.armoury, id);
  if (!t) return GONE;
  if (!byPike(game, t)) return settle(game, whyNotMend(game, t), () => mend(game.armoury, id, turnOf(game.house)), `Mending ${said(t)}`);
  const crowns = mendPrice(game, t), done = settle(game, whyNotMend(game, t), () => ({ armoury: mendNow(game.armoury, id), crowns }), `Mending ${said(t)}, at Marta Pike\u2019s`);
  return done.ok ? { ok: true, game: pikeDid(done.game, said(t)) } : done;
}
export function sellThing(game: Game, id: string): Done {
  const t = thingIn(game.armoury, id), why = t && whyNotSell(game, t);
  if (!t) return GONE;
  if (why) return { ok: false, message: why };
  const { armoury, crowns } = sell(game.armoury, id, turnOf(game.house));
  return { ok: true, game: soldTheirs({ ...game, armoury, house: crowns ? change(game.house, { crowns }, `Sold: ${t.horse ? t.horse.name : lower(nameOf(t))}`) : game.house }, game, t) };
}

// ── The week ───────────────────────────────────────────────────────────────

/** The smith's week. After the wages, and with what they leave alone left alone, so nobody goes unpaid over a dent. */
function smithsWeek(start: Game, turn: number): Game {
  const { smithy } = yardOf(start), first = mendQueue(start.armoury).find((t) => byPike(start, t) && pikePrice(t.mend!) <= start.house.crowns - WAGES.leave), hers = first && mendThing(start, first.id), game = hers?.ok ? hers.game : start;
  let { armoury, house } = game;
  // Whatever nobody sent, he starts on by himself. A find he only wraps up and sends on, so it takes none of his time.
  const queue = mendQueue(armoury);
  for (const t of [...queue.filter((o) => o.find), ...queue.filter((o) => !o.find).slice(0, mendsLeft(game))]) {
    if (t.mend! > house.crowns - WAGES.leave) continue;
    const done = mend(armoury, t.id, turn);
    armoury = done.armoury; house = change(house, { crowns: -done.crowns }, `Mending ${said(t)}`);
  }
  const jobs = armoury.things.filter((t) => isAway(t, turn) && takes(t) === 'smithy' && t.away!.why !== 'lame' && !(t.find && t.away!.why === 'mending')).length;
  const made = house.diary.lines.reduce((n, l) => n + (l.what === 'crowns' && l.text === WORDS.village ? l.crowns ?? 0 : 0), 0), less = Math.min(jobs * T.smithyLoses, made, house.crowns);
  if (smithy && less > 0) house = change(house, { crowns: -less }, 'The smithy was busy with your things');
  return { ...game, house, armoury };
}
function feed(game: Game, turn: number): Game {
  const n = game.armoury.things.filter((t) => t.slot === 'horse').length, bill = Math.min(n * T.eats, Math.max(0, game.house.crowns - WAGES.leave));
  return n && bill && turn >= T.opens ? { ...game, house: change(game.house, { crowns: -bill }, n === 1 ? 'Oats for a horse' : `Oats for ${n} horses`) } : game;
}
/** Last thing in the week, once every event is over and everybody has been paid. */
export const armouryStep: WeekStep<Game> = { id: 'armoury', when: 'season', run: (game, { turn }) => feed(smithsWeek(game, turn), turn) };
