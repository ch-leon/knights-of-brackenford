// src/knights/game/lodgers.ts — strange lodgers: who turns up at the gate, who lives here, and what they do to
// the week. What each changes about a building is lent to the village as a quirk, so the village's own rules
// pay it and its panel can say so.
import { building } from '../../art/knights/village/catalogue';
import type { Rng } from '../../utils/rng';
import { atHome, change, giveXp, note, TRAINING, turnOf, type HouseState } from '../house';
import { ADVICE, DRAGON, FINDS, GRIFFIN, isLodgerId, KEY, LODGER_IDS, LODGER_TEXT, LODGER_WORDS, LODGERS, QUIRKS, type LodgerId } from '../lodgers';
import { learns } from '../people';
import type { QuestId } from '../quests';
import { TRADES } from '../village';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

export interface LodgersState {
  /** Who lives here, and the turn each moved in. */
  here: readonly { id: LodgerId; since: number }[];
  /** Who is at the gate, and the last turn each will wait. */
  gate: readonly { id: LodgerId; until: number }[];
  /** Who has been and gone, and the first turn each may turn up again. */
  gone: Readonly<Partial<Record<LodgerId, number>>>;
}
type Done = { ok: true; game: Game } | { ok: false; message: string };

/** How many can live here. Anything that makes more room for them adds to this. */
export const placesFor = (_game: Game): number => LODGERS.places;
export const livingHere = (game: Game, id: LodgerId): boolean => game.lodgers.here.some((l) => l.id === id);
export const atGate = (game: Game, id: LodgerId): boolean => game.lodgers.gate.some((l) => l.id === id);

const say = (game: Game, text: string): Game => ({ ...game, house: note(game.house, { what: 'news', text }) });
/** Change who is where, and lend the village whatever that changes about its buildings. */
function moved(game: Game, change: Partial<LodgersState>): Game {
  const lodgers = { ...game.lodgers, ...change }, { quirks: _, ...village } = game.village;
  const quirks = lodgers.here.flatMap(({ id }) => QUIRKS[id].map((q) => ({ ...q, name: LODGER_TEXT[id].name })));
  return { ...game, lodgers, village: quirks.length ? { ...village, quirks } : village };
}
const without = <T extends { id: LodgerId }>(list: readonly T[], id: LodgerId): T[] => list.filter((l) => l.id !== id);
const away = (game: Game, id: LodgerId, weeks: number): LodgersState['gone'] => ({ ...game.lodgers.gone, [id]: turnOf(game.house) + weeks });

/** Let one in from the gate. */
export function takeIn(game: Game, id: LodgerId): Done {
  const { here, gate } = game.lodgers, places = placesFor(game);
  if (!atGate(game, id)) return { ok: false, message: LODGER_WORDS.notHere };
  if (here.length >= places) return { ok: false, message: LODGER_WORDS.full(places) };
  return { ok: true, game: say(moved(game, { here: [...here, { id, since: turnOf(game.house) }], gate: without(gate, id) }), LODGER_WORDS.movesIn(LODGER_TEXT[id].short)) };
}

/** Say no at the gate. It may try again in a while. */
export function sendOn(game: Game, id: LodgerId): Done {
  if (!atGate(game, id)) return { ok: false, message: LODGER_WORDS.notHere };
  return { ok: true, game: say(moved(game, { gate: without(game.lodgers.gate, id), gone: away(game, id, LODGERS.sentOn) }), LODGER_WORDS.sentOn(LODGER_TEXT[id].short)) };
}

/** Find one that lives here somewhere better. */
export function findHome(game: Game, id: LodgerId): Done {
  if (!livingHere(game, id)) return { ok: false, message: LODGER_WORDS.notHere };
  return { ok: true, game: say(moved(game, { here: without(game.lodgers.here, id), gone: away(game, id, LODGERS.settled) }), LODGER_TEXT[id].leaves) };
}

const arrive = (game: Game, id: LodgerId): Game =>
  say(moved(game, { gate: [...game.lodgers.gate, { id, until: turnOf(game.house) + LODGERS.waits }] }), LODGER_WORDS.arrives(LODGER_TEXT[id].name));

/** For the quest board: call this with every quest that goes well. Whoever they met follows them home, even if it was sent away before. */
export function turnUp(game: Game, quest: QuestId): Game {
  const id = LODGER_IDS.find((l) => LODGER_TEXT[l].quest === quest);
  return !id || livingHere(game, id) || atGate(game, id) ? game : arrive(game, id);
}

// ── The week ───────────────────────────────────────────────────────────────

/** What the griffin found and what the key had to say, before the week's training. */
function busyWeek(game: Game, dice: Rng): Game {
  let { house } = game;
  if (livingHere(game, 'griffin') && dice.next() < GRIFFIN.finds) house = change(house, { crowns: dice.int(...GRIFFIN.crowns) }, LODGER_WORDS.found(dice.pick(FINDS)));
  // Nobody trains while they are owed wages, whoever is shouting at them.
  if (livingHere(game, 'key') && !house.owed) house = opinions(house, dice);
  return house === game.house ? game : { ...game, house };
}
function opinions(house: HouseState, dice: Rng): HouseState {
  const home = atHome(house);
  if (!home.length) return house;
  // It would sooner tell somebody who can still learn, and settles for anybody else.
  const keen = home.filter((k) => learns(k.age)), pupil = dice.pick(keen.length ? keen : home), others = home.filter((k) => k !== pupil), told = giveXp(note(house, { what: 'news', knightId: pupil.id, text: LODGER_WORDS.advice(pupil.name, dice.pick(ADVICE)) }), pupil.id, KEY.advice, LODGER_TEXT.key.short, 'key');
  if (!others.length || dice.next() >= KEY.locks) return told;
  const { id, name } = dice.pick(others);
  // What they learnt in the yards before the door shut, they keep.
  return note({ ...told, taught: { ...told.taught, [id]: Math.max(TRAINING.week, told.taught?.[id] ?? 0) } }, { what: 'news', knightId: id, text: LODGER_WORDS.locked(name) });
}

/** Last thing in the week: a building may be singed for the next one, and the gate gets busy or quiet. */
function weekOver(game: Game, dice: Rng): Game {
  // Lent afresh every week, so a save from before a change of numbers gets the new ones.
  const turn = turnOf(game.house), { village: { shut, ...open } } = moved(game, {});
  let next: Game = { ...game, village: open };
  if (!shut && livingHere(next, 'dragon') && dice.next() < DRAGON.singes) {
    const near = open.buildings.filter((b) => TRADES[b.id].places > 0);
    if (near.length) {
      const { uid, id } = dice.pick(near);
      next = say({ ...next, village: { ...open, shut: [{ uid, why: LODGER_WORDS.shut }] } }, LODGER_WORDS.singed(building(id).name.toLowerCase()));
    }
  }
  for (const { id, until } of next.lodgers.gate) if (until <= turn) next = say(moved(next, { gate: without(next.lodgers.gate, id), gone: away(next, id, LODGERS.sentOn) }), LODGER_WORDS.givesUp(LODGER_TEXT[id].short));
  const { here, gate, gone } = next.lodgers, first = !here.length && !Object.keys(gone).length;
  if (gate.length || turn < LODGERS.first || (!first && dice.next() >= (here.length < placesFor(next) ? LODGERS.chance : LODGERS.chanceFull))) return next;
  const free = LODGER_IDS.filter((id) => !livingHere(next, id) && (gone[id] ?? 0) <= turn);
  return free.length ? arrive(next, dice.pick(free)) : next;
}

const isList = (v: unknown, turn: string): boolean => Array.isArray(v) && v.every((l) => isRecord(l) && isLodgerId(l.id) && Number.isInteger(l[turn])) && new Set(v.map((l: { id: string }) => l.id)).size === v.length;

export const lodgers: System<Game, 'lodgers'> = {
  id: 'lodgers',
  fresh: () => ({ here: [], gate: [], gone: {} }),
  check: (v) => (isRecord(v) ? firstProblem([isList(v.here, 'since') && isList(v.gate, 'until'), 'somebody strange has got in'], [isRecord(v.gone) && Object.entries(v.gone).every(([id, t]) => isLodgerId(id) && Number.isInteger(t)), 'nobody knows who has gone']) : 'not an object'),
  steps: [{ id: 'lodgers', when: 'village', run: (game, { dice }) => busyWeek(game, dice) }, { id: 'lodgers-gate', when: 'season', run: (game, { dice }) => weekOver(game, dice) }],
  screens: [{
    id: 'lodgers', label: 'Lodgers', place: 'inside', at: 'keep', when: ({ lodgers: l }) => l.here.length + l.gate.length > 0,
    notice: ({ lodgers: { gate: [who] } }) => (who ? `At the gate: ${LODGER_TEXT[who.id].short}` : null),
    load: () => import('../ui/screens/lodgers'),
  }],
};
