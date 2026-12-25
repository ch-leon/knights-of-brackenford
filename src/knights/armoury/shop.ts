// STAND-IN for branch claude/armoury-page's shop.ts, with the same calls. Taken over by theirs on merging.
import type { Step } from '../../match/joust';
import { add, priceOf, thingIn, upgradeOf, type NewThing } from './armoury';
import { ARMOURY_TUNING as T } from './tuning';
import type { Armoury, Thing, ThingSlot } from './types';

type Done = { armoury: Armoury; crowns: number };
type A = Armoury & { fletching?: number };
const put = (a: Armoury, id: string, to: Partial<Thing>): Armoury => ({ ...a, things: a.things.map((t) => { if (t.id !== id) return t; const n = { ...t, ...to }; if (!n.mend) delete n.mend; return n; }) });
export function buy<S extends ThingSlot>(a: Armoury, what: Pick<NewThing<S>, 'slot' | 'kind' | 'horse'>, asked?: number): Done {
  const crowns = asked ?? priceOf(what.slot as never, what.kind as string);
  return { armoury: add(a, { ...what, paid: crowns } as NewThing<S>).armoury, crowns };
}
export function improve(a: Armoury, id: string, turn: number): Done {
  if (id === 'lances') { const up = upgradeOf('lances', a.lances); return up && !(a as A).fletching ? { armoury: { ...a, fletching: turn + up.weeks } as A, crowns: up.crowns } : { armoury: a, crowns: 0 }; }
  const t = thingIn(a, id)!, up = upgradeOf(t);
  return up ? { armoury: put(a, id, { step: up.step, paid: t.paid + up.crowns, away: { why: 'upgrading', until: turn + up.weeks } }), crowns: up.crowns } : { armoury: a, crowns: 0 };
}
export const mend = (a: Armoury, id: string, turn: number): Done => ({ armoury: put(a, id, { mend: 0, away: { why: 'mending', until: turn + 1 } }), crowns: thingIn(a, id)!.mend ?? 0 });
export const sell = (a: Armoury, id: string, _turn: number): Done => ({ armoury: { ...a, things: a.things.filter((t) => t.id !== id) }, crowns: Math.floor(thingIn(a, id)!.paid * T.sellsFor) });
export function workDone(a: Armoury, turn: number): Armoury {
  const { fletching, ...rest } = a as A, done = fletching !== undefined && fletching <= turn;
  return { ...rest, ...(fletching !== undefined && !done ? { fletching } : {}), lances: (done ? a.lances + 1 : a.lances) as Step, things: a.things.map((t) => { if (!t.away || t.away.until > turn) return t; const { away: _, ...home } = t; return home as Thing; }) } as Armoury;
}
export const mendQueue = (a: Armoury): Thing[] => a.things.filter((t) => t.mend);
