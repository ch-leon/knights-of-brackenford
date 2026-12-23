// What holding a tourney comes to, for houses of every size of name. Used by hosting.test.ts; for the table, run:
//   HOSTING_SURVEY=60 npx vite-node tests/knights/hostingBots.ts
import { countUp, EXTRAS, GATES, offerFor, PURSES, type Champion, type ExtraId, type GateId, type Plan, type PurseId } from '../../src/knights/hosting';
import { enter, placings, rideOut, rivalHouses, settle, type Entrant } from '../../src/knights/tourney';

export interface Outcome { /** Crowns after everything, with what your own knights won. */ net: number; renown: number; crowd: number; win: number; stars: number }
const COLOURS = 'lastlight-teal' as const;

/** Your best knight, of this quality, at a tourney of your own, over and over. */
export function survey(plan: Plan, { renown, fame, quality, season = 3 }: { renown: number; fame: number; quality: number; season?: number }, times: number): Outcome {
  const sum: Outcome = { net: 0, renown: 0, crowd: 0, win: 0, stars: 0 };
  for (let seed = 1; seed <= times; seed++) {
    const stats = { speed: quality, strength: quality, defense: quality, melee: quality, archery: quality, piety: quality };
    const offer = offerFor(plan, { seed, name: 'Bot', season }, 5);
    const team: Entrant[] = [{ id: 'bot', name: 'Bot', house: COLOURS, order: 'Paladin', stats }];
    const entry = enter(offer, { house: COLOURS, crowns: 9999, renown }, team, rivalHouses(seed, season, COLOURS));
    if (!entry.ok) throw new Error(entry.message);
    const c = rideOut(entry.competition), result = settle(c), mine = c.mine.includes(placings(c).find((p) => p.place === 1)?.id ?? '');
    const h = countUp({ ...plan, offerId: offer.id, season, week: 5 }, offer, renown, fame, { mine } as Champion, result.crowns);
    sum.net += h.gateMoney + h.stall + h.won - h.damage - h.cost; sum.renown += h.renown + result.renown; sum.crowd += h.crowd; sum.win += mine ? 1 : 0; sum.stars += h.stars;
  }
  return Object.fromEntries(Object.entries(sum).map(([k, n]) => [k, n / times])) as unknown as Outcome;
}

if (process.env.HOSTING_SURVEY) {
  const times = Number(process.env.HOSTING_SURVEY), ids = <T extends string>(o: Readonly<Record<T, unknown>>): T[] => Object.keys(o) as T[];
  for (const who of [{ renown: 40, fame: 0, quality: 45 }, { renown: 150, fame: 1, quality: 52 }, { renown: 350, fame: 3, quality: 60 }, { renown: 600, fame: 5, quality: 70 }]) {
    console.log(`\nRenown ${who.renown}, name ${who.fame}, a best knight of quality ${who.quality}: crowns, renown, stars`);
    for (const purse of ids<PurseId>(PURSES).filter((p) => PURSES[p].fame <= who.fame)) for (const gate of ids<GateId>(GATES)) {
      const cell = (extra: ExtraId): string => { const o = survey({ event: 'quarterday', purse, gate, extra }, who, times); return `${extra} ${Math.round(o.net)}, ${Math.round(o.renown)}, ${o.stars.toFixed(1)}`.padEnd(26); };
      console.log(`${purse.padEnd(10)}${gate.padEnd(7)}${ids<ExtraId>(EXTRAS).map(cell).join('')}`);
    }
  }
}
