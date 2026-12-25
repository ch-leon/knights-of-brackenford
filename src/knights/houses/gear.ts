// src/knights/houses/gear.ts — what a rival house keeps in its own armoury, and what it does about it. It plays by your rules: the same
// things at the same prices, the same smith, and the same breakages (src/knights/armoury/). Each house looks after its things once, as a
// week ends, and decides then what everybody wears next.
//
// All a house knows about you is what its own riders have seen. Nobody ever looks at what you are bringing today.
import type { Coat } from '../../art/knights/roster';
import { GEAR, SLOTS, type Kit, type Piece, type Slot, type Step } from '../../match/joust';
import { add, afterEvent, ARMOURY_TUNING, bestAgainst, COAT_KIND, buy, dressFor, dueNow, EMPTY, horseLegs, horsesAfter, horsesWeek, improve, kitOf, longTogether, mend, mendQueue, nameOf, OLD_SET, onlyFor, onlyKnow, plainKit, ready, sell, rollHorse, thingIn, upgradeOf, workDone, type Armoury, type Choices, type HorseNews, type Thing, type ThingSlot, type Wearing } from '../armoury';
import { diceFor } from '../quests/dice';
import type { StyleId } from '../rivals/styles';
import type { Rival, RivalHouse } from '../tourney/field';
import { textOf } from '../tourney/offer';
import type { Competition } from '../tourney/types';
import { GEAR_HABITS, HOUSES_TUNING } from './tuning';
import type { HouseGear, PlanId, Seen } from './types';

const T = HOUSES_TUNING.gear, ROOM = ARMOURY_TUNING.room;
type Worn = Exclude<Slot, 'lance'>;
const WORN = SLOTS.filter((s): s is Worn => s !== 'lance');
type Who = Pick<Rival, 'id' | 'overall' | 'mount'>;
const bestFirst = <R extends Pick<Rival, 'overall'>>(riders: readonly R[]): R[] => [...riders].sort((a, b) => b.overall - a.overall);
const kindsOf = (kit: Kit): Kit => Object.fromEntries(SLOTS.flatMap((s) => (kit[s] ? [[s, { kind: kit[s]!.kind, ...(kit[s]!.step ? { step: kit[s]!.step } : {}) }]] : [])));
/** Whether two sets are the same habit: one thing swapped doesn't fool anybody. */
const alike = (a: Kit, b: Kit): boolean => SLOTS.filter((s) => a[s]?.kind === b[s]?.kind).length >= T.alike;

const COATS = Object.keys(COAT_KIND) as Coat[];
const namesIn = (a: Armoury): string[] => a.things.flatMap((t) => (t.horse ? [t.horse.name] : []));

/** What a house has before anybody has bought anything: what its riders were always seen in, and the horses they came on. */
export function foundGear(seed: number, { style, riders }: Pick<RivalHouse, 'style' | 'riders'>, turn: number): HouseGear {
  let armoury = EMPTY;
  for (const { id, mount } of riders) {
    const kit = plainKit(seed, id, mount.coat, style), on: { -readonly [K in keyof Wearing]: Wearing[K] } = { lance: kit.lance!.kind };
    for (const slot of WORN) {
      const got = add(armoury, { slot, kind: kit[slot]!.kind, ...(slot === 'horse' ? { horse: longTogether({ ...rollHorse(diceFor(seed, turn, `horse ${id}`), turn, namesIn(armoury), [mount.coat]), ...(mount.name ? { name: mount.name } : {}) }, id) } : {}) });
      armoury = got.armoury; on[slot] = got.thing.id;
    }
    armoury = { ...armoury, wearing: { ...armoury.wearing, [id]: on } };
  }
  return { armoury, got: [], saw: {} };
}

/** Everybody in the house as they ride out this week: each thing on one of them, and the old set where there is nothing better. */
export function kitsNow({ armoury }: HouseGear, riders: readonly Who[], turn: number): Record<string, Kit> {
  const ids = bestFirst(riders).map((r) => r.id), sets = dressFor(armoury, ids, turn, ids);
  return Object.fromEntries(ids.map((id) => [id, kitOf(armoury, sets[id], id)]));
}

// ── What they make of you ──────────────────────────────────────────────────

/** Your riders, as this house has just seen them at an event. Much the same twice running is a habit. */
export function watched(gear: HouseGear, yours: readonly { id: string; kit?: Kit }[], turn: number): HouseGear {
  const saw: Record<string, Seen> = { ...gear.saw };
  for (const { id, kit } of yours) if (kit) { const was = saw[id], now = kindsOf(kit); saw[id] = { turn, kit: now, times: was && alike(was.kit, now) ? was.times + 1 : 1 }; }
  const latest = Object.entries(saw).sort(([, a], [, b]) => b.turn - a.turn).slice(0, T.remembers);
  return { ...gear, saw: Object.fromEntries(latest) };
}
/** The sets of yours this house is ready for: whatever it has seen often enough, lately. */
export function lessons({ saw }: HouseGear, style: StyleId, plan: PlanId, turn: number): Kit[] {
  if (!GEAR_HABITS[style].learns) return [];
  return Object.values(saw).filter((s) => s.times >= T.learns[plan] && turn - s.turn <= T.forgets).sort((a, b) => b.turn - a.turn).slice(0, T.answers).map((s) => s.kit);
}

/** What one rider would have on if the house owned everything, before anybody thinks about you. */
function wish(gear: HouseGear, { style }: Pick<RivalHouse, 'style'>, r: Who, seed: number, turn: number): Kit {
  const { copies, whim } = GEAR_HABITS[style];
  if (whim) { const dice = diceFor(seed, turn, `whim ${r.id}`); return Object.fromEntries(SLOTS.map((s) => [s, { kind: dice.pick(GEAR[s] as readonly string[]) }])) as Kit; }
  const latest = copies && Object.values(gear.saw).sort((a, b) => b.turn - a.turn)[0];
  return latest ? latest.kit : plainKit(seed, r.id, r.mount.coat, style);
}

/** Decide what everybody wears from `turn` on, the best rider first: what they like and is well made, or whatever answers you. */
export function choose(gear: HouseGear, h: Pick<RivalHouse, 'style' | 'riders'>, plan: PlanId, seed: number, turn: number): Armoury {
  const { armoury } = gear, foes = lessons(gear, h.style, plan, turn), taken = new Set<string>(), wearing: Record<string, Wearing> = {};
  for (const r of bestFirst(h.riders)) {
    const likes = wish(gear, h, r, seed, turn), now = armoury.wearing[r.id];
    const free = (slot: Worn): Thing[] => armoury.things.filter((t) => t.slot === slot && !taken.has(t.id) && ready(t, turn) && horseLegs(t) !== 'tired');
    const pick = (slot: Worn): Piece => {
      const score = (t: { kind: string; step?: Step; id?: string }): number => (t.kind === likes[slot]?.kind ? T.fancy.kind : 0) + (t.step ?? 0) * T.fancy.step + (t.id === now?.[slot] ? T.fancy.used : 0);
      return [...free(slot).map(({ kind, step, id }) => ({ kind, step, id })), OLD_SET[slot]].reduce((a, b) => (score(b) > score(a) ? b : a)) as Piece;
    };
    let kit: Kit = { ...Object.fromEntries(WORN.map((s) => [s, pick(s)])), lance: { kind: likes.lance!.kind, step: armoury.lances } };
    if (foes.length) {
      const choices = Object.fromEntries(SLOTS.map((slot) => [slot, slot === 'lance' ? GEAR.lance.map((kind) => ({ kind, step: armoury.lances })) : [OLD_SET[slot], ...best(free(slot)).map(({ kind, step, id }) => ({ kind, step, id }))]])) as unknown as Choices;
      kit = bestAgainst(choices, foes, kit);
    }
    const on: Record<string, string> = { lance: kit.lance!.kind };
    for (const s of WORN) if (kit[s]?.id) { on[s] = kit[s]!.id!; taken.add(on[s]!); }
    wearing[r.id] = on;
  }
  return { ...armoury, wearing };
}
/** The best made of each kind. */
const best = (things: readonly Thing[]): Thing[] => things.filter((t) => !things.some((o) => o.kind === t.kind && (o.step > t.step || (o.step === t.step && things.indexOf(o) < things.indexOf(t)))));

// ── A week at the smith's ──────────────────────────────────────────────────

/** What they would go out and buy, dearest need first: something for whoever has nothing, and then whatever would answer you. */
function shopping(gear: HouseGear, h: Pick<RivalHouse, 'style' | 'riders'>, plan: PlanId, seed: number, turn: number): { slot: Worn; kind: string }[] {
  const { armoury } = gear, riders = bestFirst(h.riders), foes = lessons(gear, h.style, plan, turn), list: { slot: Worn; kind: string }[] = [];
  const all = Object.fromEntries(SLOTS.map((s) => [s, GEAR[s].map((kind) => ({ kind }))])) as unknown as Choices;
  const wants = riders.map((r) => wish(gear, h, r, seed, turn)), owned = (slot: Worn): Thing[] => armoury.things.filter((t) => t.slot === slot);
  for (const slot of WORN) riders.slice(owned(slot).length).forEach((_, i) => list.push({ slot, kind: wants[Math.min(riders.length - 1, owned(slot).length + i)]![slot]!.kind }));
  if (list.length) return list;
  const answer = foes.length ? bestAgainst(all, foes, wants[0]!) : GEAR_HABITS[h.style].copies ? wants[0]! : null;
  return answer ? WORN.filter((slot) => !owned(slot).some((t) => t.kind === answer[slot]!.kind)).map((slot) => ({ slot, kind: answer[slot]!.kind })) : [];
}
const isFull = ({ things }: Armoury, slot: ThingSlot): boolean => { const horses = things.filter((t) => t.slot === 'horse').length; return slot === 'horse' ? horses >= ROOM.withStables : things.length - horses >= ROOM.withArmoury; };

/**
 * One house's week with its things, once its riders are paid: mend what broke, then perhaps buy something, and perhaps have something made
 * better, out of whatever `spare` crowns are in the purse beyond the wages it keeps back. Then everybody is told what to wear next week.
 */
export function gearWeek(gear: HouseGear, h: Pick<RivalHouse, 'house' | 'style' | 'riders'>, { purse, bill, plan, seed, turn, lastOfSeason, buys }: { purse: number; bill: number; plan: PlanId; seed: number; turn: number; lastOfSeason: boolean; /** Whether anybody is dealing yet. */ buys: boolean }): { gear: HouseGear; crowns: number } {
  const dice = diceFor(seed, turn, `gear ${h.house}`), got = [...gear.got], ids = h.riders.map((r) => r.id);
  let a = onlyFor(gear.armoury, ids), left = purse;
  // The horses rest, and as a season ends the old ones go out to grass. A rival's field is nobody's business, so the save doesn't keep it.
  a = inStable(horsesWeek(onlyKnow(a, ids), { turn, lastOfSeason }).armoury);
  const pay = (done: { armoury: Armoury; crowns: number }): void => { a = done.armoury; left -= done.crowns; };
  // Everything comes home for the week, and the smith is the same one everybody has.
  for (const t of mendQueue(a).slice(0, ARMOURY_TUNING.mends.withSmithy)) if (left >= t.mend!) pay(mend(a, t.id, turn));
  left -= Math.min(Math.max(0, left), a.things.filter((t) => t.slot === 'horse').length * ARMOURY_TUNING.eats);
  if (left < bill * T.sellsAt) for (const t of spares(a, h.riders.length).slice(0, 1)) { const sold = sell(a, t.id, turn); a = sold.armoury; left += sold.crowns; }
  // Nothing here is worth having to sell a rider for: whatever they keep back, it has to carry the wages for as long as it would for a new rider.
  const spare = (weeks: number = T.keeps[plan]): number => left - Math.max(bill * weeks, (bill - HOUSES_TUNING.purse.income) * HOUSES_TUNING.carries);
  if (buys && dice.next() < T.busy.buys) {
    const price = dice.int(ARMOURY_TUNING.horse.from, ARMOURY_TUNING.horse.to), wants = shopping({ ...gear, armoury: a }, h, plan, seed, turn).filter(({ slot }) => !isFull(a, slot));
    // If the first thing on the list is too dear, they come home with the next. For a horse they dig deeper into the purse than for anything else.
    for (const { slot, kind } of wants) {
      const horse = slot === 'horse', weeks = horse ? Math.min(T.horseKeeps, T.keeps[plan]) : T.keeps[plan];
      const done = buy(a, { slot, kind: kind as never, ...(horse ? { horse: rollHorse(diceFor(seed, turn, `dealer ${h.house}`), turn, namesIn(a), COATS.filter((c) => COAT_KIND[c] === kind)) } : {}) }, horse ? price : undefined);
      if (spare(weeks) < done.crowns) continue;
      pay(done); got.push({ turn, how: 'bought', name: nameOf(a.things[a.things.length - 1]!), slot });
      break;
    }
  }
  if (buys && dice.next() < T.busy.improves) {
    const worn = bestFirst(h.riders).flatMap((r) => WORN.map((s) => a.wearing[r.id]?.[s])).flatMap((id) => { const t = thingIn(a, id); return t && !t.away && !t.mend ? [t] : []; });
    // The smithy does one at a time, and so does the stable.
    for (const stable of [false, true]) {
      if (a.things.some((t) => t.away?.why === 'upgrading' && (t.slot === 'horse') === stable) || (!stable && a.fletching !== undefined)) continue;
      const jobs = [...worn.filter((t) => (t.slot === 'horse') === stable).map((t) => ({ id: t.id as string, up: upgradeOf(t), name: (step: Step) => nameOf({ ...t, step }), slot: t.slot as ThingSlot | 'lance' })), ...(stable ? [] : [{ id: 'lances', up: upgradeOf('lances', a.lances), name: () => 'lances', slot: 'lance' as const }])]
        .filter((j) => j.up && spare() >= j.up.crowns).sort((x, y) => x.up!.step - y.up!.step);
      const job = jobs[0];
      if (job) { pay(improve(a, job.id as 'lances', turn)); got.push({ turn, how: 'improved', name: job.name(job.up!.step), slot: job.slot }); }
    }
  }
  const next = { ...gear, armoury: workDone(a, turn + 1), got: got.slice(-T.tells) };
  return { gear: { ...next, armoury: choose(next, h, plan, seed, turn + 1) }, crowns: left - purse };
}
/** Things nobody has on, the plainest first. */
const spares = (a: Armoury, riders: number): Thing[] => { const on = new Set(Object.values(a.wearing).flatMap((w) => WORN.map((s) => w[s]))); return a.things.filter((t) => !on.has(t.id) && !t.away && a.things.filter((o) => o.slot === t.slot).length > riders).sort((x, y) => x.step - y.step); };

const inStable = ({ field: _, ...rest }: Armoury): Armoury => rest;

/** An event is over: break what it broke of theirs, see to the horses, and take the lances out of the purse. */
export function gearAfter(gear: HouseGear, c: Competition, mine: readonly string[], turn: number): { gear: HouseGear; crowns: number; news: readonly HorseNews[] } {
  const { armoury: worn, bill } = afterEvent(gear.armoury, { ...c, mine }, { turn, at: '', won: [] }), { armoury: ridden, news } = horsesAfter(worn, c, { turn, at: textOf(c.offer).title, mine }), armoury = inStable(ridden);
  // Nobody will ever read the history of a rival's saddle, and the save has seven houses in it.
  const out = new Set(mine.flatMap((id) => { const kit = c.entrants.find((e) => e.id === id)?.kit; return kit ? WORN.map((s) => kit[s]?.id) : []; }));
  return { gear: { ...gear, armoury: { ...armoury, things: armoury.things.map((t) => ({ ...t, outings: [], ...(out.has(t.id) ? { used: turn } : {}) })) } }, crowns: dueNow(bill), news };
}
