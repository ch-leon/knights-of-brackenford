// Houses that ride, go on quests and say yes to every name, to see how often knights are offered one and
// whether every name can be earned. Used by earned.test.ts; for the table, run:
//   NAME_SURVEY=60 npx vite-node tests/knights/nameBots.ts
import { answerName, atHome, change, endWeek, hire, nameOffers, newHouse, questsStep, sendOnQuest, wageBill, type HouseState, type WeekStep } from '../../src/knights/house';
import { EARNED_NAMES, nextWeek, openBoard, type EarnedNameId } from '../../src/knights/people';
import { bestFirst, previewQuest, questDef, startQuests, type QuestState } from '../../src/knights/quests';
import { rivalHouses, seasonCalendar } from '../../src/knights/tourney';
import { VILLAGE } from '../../src/knights/village';
import { compete, STYLES } from './houseBots';

interface Game { house: HouseState; quests: QuestState }
const KEEP: WeekStep<Game> = { id: 'keep', when: 'village', run: (g) => ({ ...g, house: change(g.house, { crowns: VILLAGE.dawnCoins }, 'The keep') }) };

/** How likely a quest has to look before this house takes it. Half the houses are choosy and half will try anything, the Masked Stranger included. */
const nerve = (seed: number): number => (seed % 2 ? 0.55 : 0.3);

/** Every name offered, and the season it came in. Quests are picked first in even weeks, competitions in odd ones. */
export function playNames(seed: number, seasons: number): { id: EarnedNameId; season: number }[] {
  let game: Game = { house: newHouse({ seed, name: 'Bot', colours: 'lastlight-teal' }), quests: startQuests(seed) }, board = openBoard(seed);
  const offered: { id: EarnedNameId; season: number }[] = [];
  const quest = (): void => {
    for (const offer of game.quests.offers) {
      const [fewest] = questDef(offer.questId).party, ids = bestFirst(offer.questId, atHome(game.house)).slice(0, fewest).map((k) => k.id);
      // Somebody stays behind to ride.
      if (atHome(game.house).length - ids.length < 2) continue;
      const seen = previewQuest(game.quests, game.house.knights, offer.id, ids);
      if (!seen.ok || seen.preview.chance < nerve(seed)) continue;
      const sent = sendOnQuest(game, offer.id, ids);
      if (sent.ok) game = sent.game;
    }
  };
  for (let i = 0; i < seasons * 12; i++) {
    const { season, colours } = game.house;
    const ride = (): void => { game = { ...game, house: compete(game.house, seasonCalendar(seed, season), rivalHouses(seed, season, colours), { ...STYLES.sensible, ...(seed % 2 ? {} : { dare: 40 }) }) }; };
    for (const act of i % 2 ? [ride, quest] : [quest, ride]) act();
    const wanted = board.candidates.find(({ recruit: r }) => game.house.crowns - r.fee > 4 * (wageBill(game.house) + r.wage)), joined = wanted && hire(game.house, wanted.recruit);
    if (joined?.ok) { game = { ...game, house: joined.house }; board = { ...board, candidates: board.candidates.filter((c) => c !== wanted) }; }
    game = endWeek(game, [KEEP, questsStep()]); board = nextWeek(board);
    for (let asked = nameOffers(game.house); asked.length; asked = nameOffers(game.house)) {
      const { knightId, id } = asked[0]!, said = answerName(game.house, knightId, id, true);
      if (!said.ok) throw new Error(said.message);
      offered.push({ id, season }); game = { ...game, house: said.house };
    }
  }
  return offered;
}

const asked = Number(process.env['NAME_SURVEY'] ?? 0);
if (asked) {
  const years = 6, all = Array.from({ length: asked }, (_, i) => playNames(i * 7919 + 1, years));
  console.log(`names offered to a house, season by season: ${Array.from({ length: years }, (_, y) => (all.flat().filter((o) => o.season === y + 1).length / asked).toFixed(1)).join('  ')}`);
  for (const { id, name } of EARNED_NAMES) console.log(`${name.padEnd(30)}${String(Math.round((100 * all.filter((o) => o.some((x) => x.id === id)).length) / asked)).padStart(4)}% of houses`);
}
