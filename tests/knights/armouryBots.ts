// Somebody to see to the armoury for the bots in gameBots.ts. They buy, mend, upgrade and choose through the same calls the Armoury page and
// the entry desk make, so they meet the same prices, workshops, racks and horse dealer that you do. What it comes to: docs/knights/balance.md.
import { bestAgainst, horseLegs, kitOf, OLD_SET, ready, upgradeOf, usualKit, type Choices, type FOR_SALE, type Wearing } from '../../src/knights/armoury';
import * as G from '../../src/knights/game';
import type { Game } from '../../src/knights/game';
import { mindsGiving } from '../../src/knights/game/minds';
import { turnOf, wageBill } from '../../src/knights/house';
import { GEAR, SLOTS, type Kit, type Slot } from '../../src/match/joust';

type Worn = Exclude<Slot, 'lance'>;
const WORN = SLOTS.filter((s): s is Worn => s !== 'lance');
/** What a house works towards, in order: one of every kind, and then a second of whatever is out most weeks, so that a cup and a tourney can both be dressed for. */
const WANTS: readonly [Worn, string][] = [['horse', 'heavy'], ['horse', 'fast'], ['shield', 'curved'], ['armour', 'mail'], ['saddle', 'high'], ['shield', 'small'], ['armour', 'plate'], ['saddle', 'straps'], ['horse', 'steady'], ['shield', 'tower'], ['armour', 'light'], ['saddle', 'low'],
  ['horse', 'heavy'], ['horse', 'fast'], ['armour', 'plate'], ['shield', 'tower'], ['saddle', 'high'], ['shield', 'curved']];

export interface Shopper {
  /** Weeks of wages always kept back. */
  keep: number;
  /** Crowns being put by for something else, such as a room, which nothing but mending may touch. */
  saving?: (g: Game) => number;
}

/** A sensible Monday at the armoury, from the week it opens: mend what the smith hasn't got to, buy one thing, and set each workshop going. */
export function shop(game: Game, { keep, saving }: Shopper): Game {
  if (!G.armouryOpen(game)) return game;
  const did = (done: ReturnType<typeof G.mendThing>): boolean => { if (done.ok) game = done.game; return done.ok; };
  for (const t of game.armoury.things) if (t.mend) did(G.mendThing(game, t.id));
  const spare = (): number => game.house.crowns - keep * wageBill(game.house) - (saving?.(game) ?? 0);
  const stalls = G.atDealer(game) ?? [], has = (slot: Worn, kind: string): number => game.armoury.things.filter((t) => t.slot === slot && t.kind === kind).length;
  const missing = WANTS.filter(([slot, kind], i) => has(slot, kind) <= WANTS.slice(0, i).filter(([s, k]) => s === slot && k === kind).length);
  for (const [slot, kind] of missing) {
    const horse = slot === 'horse' ? stalls.find((h) => h.kind === kind) : undefined;
    if (slot === 'horse' && !horse) continue;
    const next = horse ? G.buyHorse(game, horse.id) : G.buyThing(game, slot as (typeof FOR_SALE)[number], kind as never);
    if (!next.ok) continue;
    // The first they want of what's here. If it's too dear they wait for it.
    const was = game;
    game = next.game;
    if (spare() < 0) game = was;
    break;
  }
  const jobs = [...game.armoury.things.map((t) => ({ id: t.id, up: upgradeOf(t) })), { id: 'lances', up: upgradeOf('lances', game.armoury.lances) }].filter((j) => j.up).sort((x, y) => x.up!.step - y.up!.step || x.up!.crowns - y.up!.crowns);
  for (const { id, up } of jobs) if (spare() >= up!.crowns) did(G.improveThing(game, id));
  return game;
}

/**
 * What a careful player puts each rider in: whatever does best against what these rivals had on when last seen, or what their house likes.
 * The first rider chooses first, and whatever somebody found is shared out. Nobody is given a horse if somebody else would mind. Tired horses stay at home, unless they are `bold`.
 */
export function dressed(game: Game, ids: readonly string[], foes: readonly string[], bold = false): G.Asked {
  const { armoury: a } = game, turn = turnOf(game.house), taken = new Set<string>(), out: Record<string, Wearing> = {};
  const homes = game.houses.houses, known = foes.flatMap((id): Kit[] => {
    const seen = a.seen?.[id]?.kit, home = homes.find((h) => h.riders.some((r) => r.id === id));
    return seen ? [seen] : home ? [usualKit(home.riders.find((r) => r.id === id)!.mount.coat, home.style)] : [];
  }).slice(0, 3);
  // Only strangers: whatever they had on, or whatever the squire would say.
  if (!known.length) return {};
  for (const id of ids) {
    const free = (slot: Worn): unknown[] => [OLD_SET[slot], ...a.things.filter((t) => t.slot === slot && !taken.has(t.id) && ready(t, turn) && (bold || horseLegs(t) !== 'tired') && !mindsGiving(game, t, id).length).map(({ kind, step, id }) => ({ kind, step, id }))];
    const choices = Object.fromEntries(SLOTS.map((s) => [s, s === 'lance' ? GEAR.lance.map((kind) => ({ kind, step: a.lances })) : free(s)])) as unknown as Choices;
    const kit = bestAgainst(choices, known, { ...OLD_SET, lance: { ...OLD_SET.lance, step: a.lances } }), on: Record<string, string> = { lance: kit.lance!.kind };
    for (const s of WORN) { const thing = kit[s]?.id; if (thing) { on[s] = thing; taken.add(thing); } }
    const luck = a.things.filter((t) => t.slot === 'treasure' && !taken.has(t.id) && ready(t, turn)).sort((x, y) => y.step - x.step)[0];
    if (luck) { on['treasure'] = luck.id; taken.add(luck.id); }
    out[id] = on;
  }
  return out;
}

/** What a rider really goes out in, as kinds, to see whether anybody ever changes. */
export const kindsWorn = (game: Game, ids: readonly string[], asked: G.Asked | undefined): Record<string, string> => {
  const sets = G.setsFor(game, ids, asked);
  return Object.fromEntries(ids.map((id) => { const kit = kitOf(game.armoury, sets[id], id); return [id, SLOTS.map((s) => kit[s]?.kind).join()]; }));
};
