// src/knights/house/spoils.ts — what quests bring home besides crowns and renown: new knights, land, patrons
// and gear. Each does something the moment it arrives, so a quest never promises what the house can't use.
import type { StatId } from '../../art/knights/roster';
import { makeRecruit, type Recruit } from '../people';
import { diceFor } from '../quests/dice';
import { questDef, type GearFind, type QuestId, type RewardItem } from '../quests';
import { change, knightIn, note, turnOf, welcome } from './house';
import { HOUSE, SPOILS } from './tuning';
import type { HouseKnight, HouseState } from './types';
import { WORDS } from './words';

/** Who a quest sends to the door. The quest says what they are called and where they come from; the dice do the rest. */
export function promisedKnight(h: HouseState, questId: QuestId, which = 0): Recruit {
  const { joins } = questDef(questId), { tier, oldest } = SPOILS.knight, dice = diceFor(h.seed, turnOf(h), `joins:${questId}:${which}`);
  if (!joins) throw new Error(`${questId} pays a knight but doesn't say who`);
  const here = [...h.knights, ...h.waiting];
  for (let i = 0; i < 4000; i++) {
    const r = makeRecruit(Math.floor(dice.next() * 4294967296), { tier });
    const fits = r.age <= oldest && joins.titles.some((t) => r.title.startsWith(`${t} `));
    if (fits && !here.some((k) => k.id === r.id || k.name === r.name || k.byname === r.byname)) {
      // The same quest can come round again. The second one has a past of their own.
      return here.some((k) => k.background === joins.background) ? r : { ...r, background: joins.background };
    }
  }
  throw new Error(`Nobody new to be found for ${questId}`);
}

/** The knight who led keeps it, and is better for it from that day on. */
function keepFind(h: HouseState, leaderId: string | undefined, gear: GearFind): HouseState {
  const k = leaderId === undefined ? undefined : knightIn(h, leaderId), stat: StatId = SPOILS.gearStat[gear.like];
  if (!k) return h;
  const more = <T extends HouseKnight['stats']>(of: T): T => ({ ...of, [stat]: Math.min(99, of[stat] + SPOILS.gear) });
  const better: HouseKnight = { ...k, stats: more(k.stats), ceilings: more(k.ceilings), finds: [...(k.finds ?? []), gear] }, points = better.stats[stat] - k.stats[stat];
  const next = note({ ...h, knights: h.knights.map((o) => (o === k ? better : o)) }, { what: 'news', knightId: k.id, text: WORDS.found(k.name, gear.name) });
  return points ? note(next, { what: 'stat', knightId: k.id, stat, points, text: WORDS.stat(k.name, stat, points, gear.name) }) : next;
}

function winPatron(h: HouseState, who: string): HouseState {
  const before = h.patrons[who] ?? 0, gift = before + SPOILS.gift;
  return note({ ...h, patrons: { ...h.patrons, [who]: gift } }, { what: 'news', text: (before ? WORDS.patronAgain : WORDS.patron)(who, gift) });
}

/** Hand the house everything on a quest's reward list except crowns and renown, which are paid with the story. */
export function takeSpoils(h: HouseState, questId: QuestId, reward: readonly RewardItem[], leaderId?: string): HouseState {
  let next = h;
  for (const r of reward) {
    if (r.kind === 'land') next = note({ ...next, land: next.land + r.amount }, { what: 'news', text: WORDS.land(next.land + r.amount, (next.land + r.amount) * SPOILS.rent) });
    else for (let i = 0; i < r.amount && r.kind !== 'coins' && r.kind !== 'renown'; i++) {
      next = r.kind === 'knight' ? welcome(next, promisedKnight(next, questId, i)) : r.kind === 'gear' ? keepFind(next, leaderId, r.gear) : winPatron(next, r.patron);
    }
  }
  return next;
}

// ── What they do after that ────────────────────────────────────────────────

export const payRent = (h: HouseState): HouseState => (h.land ? change(h, { crowns: h.land * SPOILS.rent }, WORDS.rent(h.land)) : h);
export const payGifts = (h: HouseState): HouseState => Object.entries(h.patrons).reduce((now, [who, gift]) => change(now, { crowns: gift }, WORDS.gift(who)), h);

/** Anyone waiting moves in as soon as there is a bed. */
export function fillBeds(h: HouseState): HouseState {
  const moving = h.waiting.slice(0, Math.max(0, HOUSE.most - h.knights.length));
  return moving.reduce(welcome, moving.length ? { ...h, waiting: h.waiting.slice(moving.length) } : h);
}
