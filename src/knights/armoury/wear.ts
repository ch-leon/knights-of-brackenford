// src/knights/armoury/wear.ts — what an event does to what the house brought, and what that comes to. Worked out once, as it finishes,
// from what is written on its bouts, so there are no dice in here and nothing for a reload to change.
import { GEAR, type Kit } from '../../match/joust';
import { kitOn } from '../tourney/tent';
import type { Bout, Competition } from '../tourney/types';
import { KIND_TEXT } from './content';
import { nameOf, thingIn } from './armoury';
import { ARMOURY_TUNING as T } from './tuning';
import type { Armoury, Bill, Cost, Damage, Outing, Step, Thing } from './types';

/** What became of one thing. */
interface Fate { thing: Thing; cost?: Cost; broke?: Damage; mend?: number }

/** The jousts they rode with any gear, and what they had on in each: somebody who packed a spare may have swapped it in. */
type Rode = Bout & { kit: Kit };
const rodeIn = (c: Competition, id: string): Rode[] => c.bouts.flatMap((b, i) => (b.toll?.[id] ? [{ ...b, kit: kitOn(c, id, i) ?? {} }] : []));

/** What happened to each thing this rider had on. The old set shrugs everything off. */
function fates(a: Armoury, c: Competition, id: string): Fate[] {
  const { name } = c.entrants.find((e) => e.id === id)!, rode = rodeIn(c, id), out: Fate[] = [];
  /** Each of the house's things they had on there, with the jousts it was in. */
  const on = (slot: 'horse' | 'armour' | 'shield' | 'saddle' | 'treasure'): { thing: Thing; tolls: Rode[] }[] =>
    [...new Set(rode.map((b) => b.kit[slot]?.id))].flatMap((was) => { const thing = thingIn(a, was); return thing ? [{ thing, tolls: rode.filter((b) => b.kit[slot]?.id === was) }] : []; });
  const cost = (what: Cost['what'], thing: Thing, crowns: number, lost = false): Cost => ({ what, rider: name, thing: nameOf(thing), crowns, ...(lost ? { lost: true as const } : {}) });
  for (const { thing } of on('horse')) out.push({ thing });
  for (const { thing: shield, tolls } of on('shield')) {
    // A crack that the squire saw to in the tent has been seen to.
    const split = tolls.some((b) => b.toll![id]!.split), cracked = (tolls[tolls.length - 1]?.worn?.[id]?.cracks ?? 0) > 0;
    // A find is never lost for good, however many pieces it is in.
    if (split && shield.find && !shield.step) out.push({ thing: shield, broke: 'damaged', mend: T.mend.split, cost: cost('cracked', shield, T.mend.split) });
    else if (split) out.push(shield.step ? { thing: shield, broke: 'dropped', mend: T.mend.split, cost: cost('split', shield, T.mend.split) } : { thing: shield, broke: 'lost', cost: cost('split', shield, 0, true) });
    else out.push(cracked ? { thing: shield, broke: 'damaged', mend: T.mend.cracked, cost: cost('cracked', shield, T.mend.cracked) } : { thing: shield });
  }
  for (const { thing: saddle, tolls } of on('saddle')) out.push(saddle.kind === 'high' && tolls.some((b) => b.toll![id]!.held) ? { thing: saddle, broke: 'damaged', mend: T.mend.saddle, cost: cost('saddle', saddle, T.mend.saddle) } : { thing: saddle });
  for (const { thing: armour, tolls } of on('armour')) {
    const crowns = (T.mend.armour as Readonly<Record<string, number>>)[armour.kind]!;
    out.push(crowns && tolls.some((b) => b.toll![id]!.dented) ? { thing: armour, broke: 'damaged', mend: crowns, cost: cost('dented', armour, crowns) } : { thing: armour });
  }
  // Whatever they carry for luck is under them when they land.
  for (const { thing: luck, tolls } of on('treasure')) out.push(tolls.some((b) => b.fallen === id) ? { thing: luck, broke: 'damaged', mend: T.mend.treasure, cost: cost('treasure', luck, T.mend.treasure) } : { thing: luck });
  return out;
}

/** The lances this rider broke, if anybody has to pay for them. */
function lances(c: Competition, id: string): Cost[] {
  const { name } = c.entrants.find((e) => e.id === id)!, rode = rodeIn(c, id);
  return GEAR.lance.flatMap((kind): Cost[] => {
    const count = rode.reduce((n, b) => n + (b.kit.lance?.kind === kind ? b.toll![id]!.lances : 0), 0);
    return T.lance[kind] && count ? [{ what: 'lances', rider: name, thing: KIND_TEXT.lance[kind].name, count, crowns: count * T.lance[kind], paid: true }] : [];
  });
}

/** Everybody home: what's broken is broken, everything has another outing behind it, and here's the bill. `won` is who came first. */
export function afterEvent(a: Armoury, c: Competition, { turn, at, won }: { turn: number; at: string; won: readonly string[] }): { armoury: Armoury; bill: Bill } {
  const bill: Cost[] = [];
  let { things } = a;
  for (const id of c.mine) {
    if (!rodeIn(c, id).length) continue;
    const rider = c.entrants.find((e) => e.id === id)!.name;
    bill.push(...lances(c, id));
    for (const { thing, cost, broke, mend } of fates(a, c, id)) {
      if (cost) bill.push(cost);
      if (broke === 'lost') { things = things.filter((t) => t.id !== thing.id); continue; }
      const outing: Outing = { turn, rider, at, won: won.includes(id), ...(broke ? { broke } : {}) };
      things = things.map((t) => (t.id !== thing.id ? t : { ...t, ...(broke === 'dropped' ? { step: (t.step - 1) as Step } : {}), ...(mend ? { mend: (t.mend ?? 0) + mend } : {}), outings: [...t.outings, outing].slice(-T.remembers) }));
    }
  }
  return { armoury: things === a.things ? a : { ...a, things }, bill };
}

/** What has to be paid now. The rest waits for the smith. */
export const dueNow = (bill: Bill): number => bill.reduce((n, x) => n + (x.paid ? x.crowns : 0), 0);
export const billTotal = (bill: Bill): number => bill.reduce((n, x) => n + x.crowns, 0);
const COSTS: Readonly<Record<Cost['what'], (x: Cost) => string>> = {
  lances: ({ rider, thing, count }) => `${rider} broke ${count} ${thing.toLowerCase().replace(/s$/, count === 1 ? '' : 's')}`,
  cracked: ({ rider, thing }) => `${rider} cracked the ${lower(thing)}`,
  split: ({ rider, thing, lost }) => (lost ? `${rider}’s ${lower(thing)} is firewood` : `${rider} split the ${lower(thing)}. It won’t be as good again`),
  saddle: ({ rider, thing }) => `The ${lower(thing)} kept ${rider} on, and paid for it`,
  treasure: ({ rider, thing }) => `${rider} landed on the ${lower(thing)}`,
  dented: ({ rider, thing }) => `${rider} dented the ${lower(thing)}`,
};
const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
export const costText = (x: Cost): string => `${COSTS[x.what](x)}.`;
