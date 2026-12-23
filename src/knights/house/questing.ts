// src/knights/house/questing.ts — where the quest rules meet the house. The quests keep their own board. The
// house decides who is free, takes everything they win and heals the hurt. The quests' purse is only the lab's.
import { afterQuest } from '../bonds';
import { callHome, nameList, nextWeek, previewQuest, questDef, sendQuest, type QuestState } from '../quests';
import { diceFor } from '../quests/dice';
import { bonded, callBack, change, hurt, note, remember, send, turnOf } from './house';
import { takeSpoils } from './spoils';
import type { HouseState } from './types';
import type { HasHouse, WeekStep } from './week';
import { WORDS } from './words';

export interface HasQuests extends HasHouse { quests: QuestState }

/** Send knights on a quest. They must be free by the house's reckoning as well as the quest's. */
export function sendOnQuest<G extends HasQuests>(game: G, offerId: string, ids: readonly string[]): { ok: true; game: G } | { ok: false; message: string } {
  const { house, quests } = game, seen = previewQuest(quests, house.knights, offerId, ids);
  if (!seen.ok) return seen;
  const { questId } = seen.preview.offer;
  const away = send(house, ids, { kind: 'quest', id: offerId, title: questDef(questId).title }, seen.preview.weeksAway.length);
  if (!away.ok) return away;
  const gone = sendQuest(quests, house.knights, offerId, ids);
  return gone.ok ? { ok: true, game: { ...game, house: away.house, quests: gone.state } } : gone;
}

/** Call a party home from the road. They miss the rest of this week and are free the next. */
export function callOffQuest<G extends HasQuests>(game: G, offerId: string): { ok: true; game: G } | { ok: false; message: string } {
  const party = game.quests.out.find((e) => e.offer.id === offerId)?.party ?? [], told = callHome(game.quests, offerId);
  return told.ok ? { ok: true, game: { ...game, quests: told.state, house: callBack(game.house, party.map((k) => k.id)) } } : told;
}

/** Turn the quests' week, then pay the house what came home, or put them to bed. */
export function questsStep<G extends HasQuests>(): WeekStep<G> {
  return { id: 'quests', when: 'quests', run: (game) => {
    const quests = nextWeek(game.quests);
    let house: HouseState = game.house;
    for (const n of quests.news) {
      if (n.kind === 'recalled') house = note(house, { what: 'news', text: WORDS.recalled(nameList(n.party.map((k) => k.name))) });
      if (n.kind !== 'returned') continue;
      const paid = (what: 'coins' | 'renown'): number => n.reward.reduce((sum, r) => sum + (r.kind === what ? r.amount : 0), 0);
      house = n.success ? change(house, { crowns: paid('coins'), renown: paid('renown') }, n.story, 'news') : note(house, { what: 'news', text: n.story });
      house = takeSpoils(house, n.questId, n.reward, n.party[0]?.id);
      for (const k of n.party) house = remember(house, k.id, n.success ? [`did:${n.questId}`] : [`failed:${n.questId}`, 'failed-quest']);
      for (const k of n.party) house = hurt(house, k.id, n.hurtWeeks, questDef(n.questId).title);
      house = bonded(house, afterQuest(house.knights, n.party.map((k) => k.id), n.success, turnOf(house), diceFor(house.seed, turnOf(house), `bonds:${n.questId}`)));
    }
    // The house does the mending, and some of its knights mend faster or slower. The quests' own list follows it.
    const next = turnOf(house) + 1, bed = Object.entries(house.hurt).filter(([, fit]) => fit > next).map(([id, fit]) => [id, quests.week + fit - next]);
    return { ...game, house, quests: { ...quests, hurt: Object.fromEntries(bed) as QuestState['hurt'] } };
  } };
}
