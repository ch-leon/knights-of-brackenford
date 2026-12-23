// src/labs/knights/liege/state.ts — the game behind the lab: a house, its liege and a season of competitions.
// The knights enter themselves, so a decree can be felt without a screen for riding. The bots in
// tests/knights/liegeBots.ts play the same weeks.
import { applyResult, atHome, change, endWeek, newHouse, send, spend, type HouseKnight, type WeekStep } from '../../../knights/house';
import { answerDecree, enterUnder, liegeSteps, refusalUnder, resultUnder, startLiege, type Answer, type HasLiege } from '../../../knights/liege';
import { COMPETITION_NUMBERS, COMPETITIONS, rating, rideOut, rivalHouses, seasonCalendar, settle } from '../../../knights/tourney';
import { VILLAGE } from '../../../knights/village';
import { LIEGE_LAB_HASH } from '../route';

export type LabGame = HasLiege;
/** Knights enter anything whose company is no more than this far above them. */
const DARE = 8;

export function newGame(seed: number): LabGame {
  const house = newHouse({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
  return { house, liege: startLiege(house, 1) };
}
const KEEP: WeekStep<LabGame> = { id: 'keep', when: 'village', run: (g) => ({ ...g, house: change(g.house, { crowns: VILLAGE.dawnCoins }, 'Takings from the keep') }) };

/** This week's competitions, the best paid first, each with the best knights still free who are up to it. */
export function compete(game: LabGame): LabGame {
  let { house } = game;
  const { liege } = game, rivals = rivalHouses(house.seed, house.season, house.colours);
  const today = seasonCalendar(house.seed, house.season).filter((o) => o.week === house.week)
    .sort((a, b) => COMPETITION_NUMBERS[b.competition].prizes[0]!.crowns - COMPETITION_NUMBERS[a.competition].prizes[0]!.crowns);
  for (const offer of today) {
    const { level, enter: [fewest, most] } = COMPETITION_NUMBERS[offer.competition], who = { house: house.colours, crowns: house.crowns, renown: house.renown };
    const able = atHome(house).filter((k) => rating(k) >= level - DARE).sort((a, b) => rating(b) - rating(a));
    let team: HouseKnight[] = [];
    if (fewest > 1) team = able.slice(0, fewest);
    else for (const k of able) if (team.length < most && !refusalUnder(liege, offer, who, [...team, k])) team.push(k);
    const entry = team.length ? enterUnder(liege, offer, who, team.map((k) => ({ ...k, house: house.colours })), rivals) : null;
    if (!entry?.ok) continue;
    const { title } = COMPETITIONS[offer.competition], paid = spend(house, entry.fee, `Entry: ${title}`);
    const sent = paid.ok ? send(paid.house, team.map((k) => k.id), { kind: 'competition', id: offer.id, title }) : paid;
    if (sent.ok) house = applyResult(sent.house, resultUnder(liege, settle(rideOut(entry.competition))), title);
  }
  return { ...game, house };
}

export const playWeek = (game: LabGame): LabGame => endWeek(compete(game), [KEEP, ...liegeSteps<LabGame>()]);
/** On to the first week of the next season, with everything that happened on the way. */
export function playSeason(game: LabGame): LabGame {
  const { season } = game.house;
  let at = playWeek(game);
  while (at.house.season === season) at = playWeek(at);
  return at;
}
export function reply(game: LabGame, answer: Answer): { game: LabGame; problem: string } {
  const said = answerDecree(game, answer);
  return said.ok ? { game: said.game, problem: '' } : { game, problem: said.message };
}

/** `#liegelab?seed=12`. A missing or silly seed gives the fallback. */
export function seedFromHash(hash: string, fallback: number): number {
  const seed = Number(new URLSearchParams(hash.split('?')[1] ?? '').get('seed') || NaN);
  return Number.isInteger(seed) && seed > 0 && seed < 1e6 ? seed : fallback;
}
export const hashFor = (seed: number): string => `${LIEGE_LAB_HASH}?seed=${seed}`;
/** A different game, the same one every time from the same seed. */
export const nextSeed = (seed: number): number => (seed * 7919 + 104_729) % 99_991 + 1;
