// src/knights/game/rivals.ts — the house's memory of every rival it has met. competitions.ts writes in it as
// each competition is paid out, so a result and what the rivals make of it are always saved together.
import { change, note, type HouseState } from '../house';
import { asOf, fightingTalk, newLedger, noteCompetition, type FightingTalk, type RivalLedger, type RivalNews } from '../rivals';
import { isStranger, nextJoust, type Competition } from '../tourney';
import { lookUp } from './houses';
import { strangerTalk } from './stranger';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

/** Write down a finished competition, put any news in the week's diary, and pay for a feud that has been settled. */
export function remember(house: HouseState, ledger: RivalLedger, c: Competition): { house: HouseState; ledger: RivalLedger; news: readonly RivalNews[] } {
  const noted = noteCompetition(ledger, c);
  const told = noted.news.reduce((h, n) => (n.renown ? change(h, { renown: n.renown }, n.line) : note(h, { what: 'news', text: n.line })), house);
  return { house: told, ledger: noted.ledger, news: noted.news };
}

/** What to say before the joust you are about to ride, or null if you aren't riding one or they are nobody you could know. */
export function talkBefore(game: Game): FightingTalk | null {
  const c = game.competitions.running, next = c && nextJoust(c), them = next?.yours && c!.entrants.find((e) => e.id === next.right);
  if (them && isStranger(them)) return strangerTalk(game);
  return them ? fightingTalk(game.rivals, c!.offer, them, lookUp(game)) : null;
}

/** Whether you have ridden against any of the rivals yet. */
export const metAnybody = (game: Game): boolean => Object.keys(game.rivals.rivals).length > 0;

const RECORD = ['met', 'won', 'metNow', 'wonNow', 'heat', 'settled'] as const;
const isRecordOfOne = (r: unknown): boolean => isRecord(r) && RECORD.every((k) => Number.isInteger(r[k]) && (r[k] as number) >= 0) && typeof r.owed === 'boolean'
  && isRecord(r.last) && Number.isInteger(r.last.season) && Number.isInteger(r.last.week);

export const rivals: System<Game, 'rivals'> = {
  id: 'rivals',
  fresh: (house) => newLedger(house.season),
  check: (v) => (isRecord(v) ? firstProblem([Number.isInteger(v.season), 'no season'], [Array.isArray(v.noted), 'nothing noted'], [isRecord(v.rivals) && Object.values(v.rivals).every(isRecordOfOne), 'a rival has been smudged']) : 'not an object'),
  // Opened from the calendar and the keep, once there is somebody to read about.
  screens: [{ id: 'rivals', label: 'Rivals', place: 'inside', at: 'keep', when: metAnybody, load: () => import('../ui/screens/rivals') }],
  morning: (game) => (game.rivals.season === game.house.season ? game : { ...game, rivals: asOf(game.rivals, game.house.season) }),
};
