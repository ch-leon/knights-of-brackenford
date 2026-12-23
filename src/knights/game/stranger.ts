// src/knights/game/stranger.ts — the case of the Masked Stranger as the house lives it. competitions.ts closes
// each meeting as it is paid out, so a result and what it gave away are always saved together.
import type { Face, Figure, HouseId } from '../../art/knights';
import { note, type HouseState } from '../house';
import { caseNotes, culprit, meetStranger, newMystery, whoLeft, type CaseNotes, type FightingTalk, type OldKnight, type RivalNews, type Scene, type StrangerState } from '../rivals';
import { isOver, isStranger, type Competition } from '../tourney';
import { rivalsOf } from './competitions';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

const scene = (house: HouseState): Scene => ({ seed: house.seed, rivals: rivalsOf(house) });
const roll = (house: HouseState): OldKnight[] => house.knights.map(({ id, name, title, order, look }) => ({ id, name, title, order, build: look.build }));

/** Close a finished meeting: the clue or the reveal goes in the week's diary. Any other competition changes nothing. */
export function afterStranger(house: HouseState, state: StrangerState, c: Competition): { house: HouseState; stranger: StrangerState; news: readonly RivalNews[] } {
  const { competition, season, week } = c.offer, them = c.entrants.find(isStranger), joust = c.bouts[0];
  if (competition !== 'stranger' || !them || !joust) return { house, stranger: state, news: [] };
  const by = c.entrants.find((e) => c.mine.includes(e.id))!.name;
  const { state: stranger, kind, line } = meetStranger(state, scene(house), { won: joust.winner !== them.id, by, season, week });
  return { house: note(house, { what: 'news', text: line }), stranger, news: [{ kind, rivalId: them.id, feud: 0, line, renown: 0 }] };
}

/** Whether they are across the field from you now, which is when the newest clue turns up. */
const facing = ({ competitions: { running } }: Game): boolean => running?.offer.competition === 'stranger' && !isOver(running);
/** What you know so far, for a screen: the clues, and everybody it could still be. */
export const strangerCase = (game: Game, meeting = facing(game)): CaseNotes => caseNotes(game.stranger, scene(game.house), meeting);

/** A rival's face, for the line-up. Null for an old knight, because nobody kept a picture, and for the baker. */
export function suspectLook(game: Game, id: string): { look: Figure['look']; house: HouseId } | null {
  const r = rivalsOf(game.house).flatMap((h) => h.riders).find((x) => x.id === id);
  return r ? { look: r.look, house: r.house } : null;
}

const COUNT = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];
/** Said before the joust, in place of a feud: how the case stands, and today's clue. */
export function strangerTalk(game: Game): FightingTalk {
  const { meeting, clues, suspects } = strangerCase(game, true), left = suspects.length;
  const record = `${COUNT[meeting - 1] ?? 'Yet another'} meeting. ${left === 1 ? 'It can only be one person now.' : `It could still be any of ${left} people.`}`;
  return { feud: 0, record, taunt: clues[clues.length - 1]!, renown: 0 };
}

/** All there is to see of anybody in a great helm, so it says nothing about who. */
const MASK: Face = { skin: 'fair', hair: 'bald', hairColour: 'brown', beard: 'none', expression: 'stern', iris: 'grey', mark: 'none', headgear: 'greathelm' };
/** How to draw them. The shape is really theirs, because it is the first clue. The horse is hired. */
export const strangerFigure = (game: Game): Figure => ({
  look: { build: culprit(game.stranger, scene(game.house)).build, head: 'greatHelm', face: MASK, metal: 'iron', weapon: 'longsword', emblem: 'star', cape: true, raises: 'weapon' },
  mount: { coat: 'black' },
});

const isOld = (k: unknown): boolean => isRecord(k) && ['id', 'name', 'title', 'order', 'build'].every((f) => typeof k[f] === 'string' && k[f] !== '');
export const stranger: System<Game, 'stranger'> = {
  id: 'stranger',
  fresh: (house) => newMystery(roll(house)),
  check: (v) => (isRecord(v) ? firstProblem(
    [v.who === null || typeof v.who === 'string', 'nobody is under the mask'], [Number.isInteger(v.met) && (v.met as number) >= 0, 'the meetings are not a number'],
    [Array.isArray(v.home) && v.home.every(isOld) && Array.isArray(v.old) && v.old.every(isOld), 'an old knight is missing something'],
    [Array.isArray(v.unmasked) && v.unmasked.every((u) => isRecord(u) && typeof u.who === 'string' && typeof u.title === 'string'), 'a solved case is missing'],
  ) : 'not an object'),
  // Opened from the Stranger's own competition, so it takes no button in the village.
  screens: [{ id: 'stranger', label: 'The case so far', place: 'inside', load: () => import('../ui/screens/stranger') }],
  morning: (game) => ({ ...game, stranger: whoLeft(game.stranger, roll(game.house)) }),
};
