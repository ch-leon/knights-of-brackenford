// src/knights/quests/catalogue.ts — a quest's words (content.ts) and numbers (tuning.ts) put together.
import type { StatId } from '../../art/knights/roster';
import { QUESTS, QUEST_IDS, type QuestId, type QuestText } from './content';
import { QUEST_NUMBERS, QUEST_TUNING, type KindNumbers } from './tuning';
import type { Pay, RewardItem } from './types';

export interface QuestDef extends QuestText, Omit<KindNumbers, 'often'> {
  id: QuestId;
  target: number;
  stats: Readonly<Partial<Record<StatId, number>>>;
}

function define(id: QuestId): QuestDef {
  const text = QUESTS[id], own = QUEST_NUMBERS[id], kind: KindNumbers = QUEST_TUNING.kinds[text.kind], rich = own.rich ?? 1;
  const pay: Pay = { ...kind.pay, coins: Math.round(kind.pay.coins * rich / 5) * 5, renown: Math.max(1, Math.round(kind.pay.renown * rich)), ...own.pay };
  return {
    ...text, id, pay, target: own.target, stats: own.stats,
    weeks: own.weeks ?? kind.weeks, party: own.party ?? kind.party, open: own.open ?? kind.open, hurt: own.hurt ?? kind.hurt,
  };
}
const DEFS = new Map(QUEST_IDS.map((id) => [id, define(id)]));
export const questDef = (id: QuestId): QuestDef => DEFS.get(id)!;

/** What a quest pays if it goes well, all of it known before anyone leaves. `extraCoins` is what this party would find on top. */
export function rewardFor(id: QuestId, extraCoins = 0): RewardItem[] {
  const { gear, patron, ...def } = questDef(id), pay = { ...def.pay, coins: def.pay.coins + extraCoins }, out: RewardItem[] = [];
  for (const kind of ['coins', 'renown', 'land', 'knight'] as const) if (pay[kind] > 0) out.push({ kind, amount: pay[kind] });
  if (pay.gear > 0 && gear) out.push({ kind: 'gear', amount: pay.gear, gear });
  if (pay.patron > 0 && patron) out.push({ kind: 'patron', amount: pay.patron, patron });
  return out;
}
