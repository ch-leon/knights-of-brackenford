// src/knights/game/hats.ts — riding for hats in the house game. competitions.ts hands over each joust as it
// is ridden, so the winner has the hat on by the next round, and it is saved with the result.
import { isHouseId, type Figure } from '../../art/knights';
import { HEADGEAR, METAL_TONES } from '../../art/knights/people/face';
import { hatOf, wearing as inHat } from '../../art/knights/people/trophy';
import { knightIn, note } from '../house';
import { hatsAfter, hatsBefore, joustKey, newRack, onHead, onlyFor, type HatOwner, type HatRack, type HatTalk } from '../rivals';
import { nextJoust } from '../tourney';
import { isRival } from '../tourney/field';
import { wearing } from './banner';
import { rivalsOf } from './competitions';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

function ownerIn({ house }: Game, id: string): HatOwner | null {
  const mine = knightIn(house, id), who = mine ?? (isRival({ id }) ? rivalsOf(house).flatMap((h) => h.riders).find((r) => r.id === id) : undefined);
  return who ? { id, name: who.name, hat: hatOf(who.look, mine ? house.colours : (who as { house: typeof house.colours }).house) } : null;
}

/** The joust you are about to ride or are riding, if it is with a rival. */
function facing(game: Game): { joust: number; mine: HatOwner; them: HatOwner } | null {
  const c = game.competitions.running, next = c && nextJoust(c);
  if (!next?.yours) return null;
  const mine = ownerIn(game, next.left), them = ownerIn(game, next.right);
  return mine && them ? { joust: c!.bouts.length, mine, them } : null;
}

/**
 * The hats riding on the joust in front of you, or null. A `dare` that hasn't been `accepted` needs a yes
 * from `takeDare` before the first pass, and lapses without one. The other kinds are always on.
 */
export function hatTalk(game: Game): (HatTalk & { accepted: boolean }) | null {
  const at = facing(game), c = game.competitions.running;
  const talk = at && hatsBefore(game.hats, game.rivals, c!.offer, at.joust, at.mine, at.them);
  if (!talk) return null;
  const accepted = talk.kind !== 'dare' || game.hats.dared === joustKey(c!.offer, at!.joust);
  return accepted || !c!.calls.length ? { ...talk, accepted } : null;
}

/** Say yes. Nothing happens if there is no dare to take. */
export function takeDare(game: Game): Game {
  const talk = hatTalk(game), { offer, bouts } = game.competitions.running ?? {};
  return talk && !talk.accepted ? { ...game, hats: { ...game.hats, dared: joustKey(offer!, bouts!.length) } } : game;
}

/** Hand over the hats for every joust in the running competition since the first `from`, and put it in the week's diary. */
export function settleHats(game: Game, from: number): Game {
  const { offer, bouts, mine } = game.competitions.running!;
  return bouts.slice(from).reduce((g, b, i) => {
    const left = mine.includes(b.left);
    if (left === mine.includes(b.right)) return g;
    const [me, them] = [ownerIn(g, left ? b.left : b.right), ownerIn(g, left ? b.right : b.left)];
    if (!me || !them) return g;
    const { rack, news } = hatsAfter(g.hats, offer, from + i, me, them, b.winner === me.id);
    return rack === g.hats ? g : { ...g, hats: rack, house: note(g.house, ...news.map((n) => ({ what: 'news' as const, text: n.line, knightId: me.id }))) };
  }, game);
}

const dressed = new WeakMap<Figure, { rack: HatRack; as: Figure }>();
/** Anyone as they look today: in the hat they won, without the one they lost, and under your banner if they are yours. Draw your knights and the rivals through this. */
export function asSeen<F extends Figure & { id: string }>(game: Game, who: F): F {
  const now = inHatNow(game, who);
  return knightIn(game.house, who.id) ? wearing(now, game.banner.raised) : now;
}

function inHatNow<F extends Figure & { id: string }>(game: Game, who: F): F {
  if (!game.hats.taken.some((t) => t.by === who.id || t.owner === who.id)) return who;
  // The village asks for every frame, so they are only dressed again when a hat has moved.
  let known = dressed.get(who);
  if (known?.rack !== game.hats) dressed.set(who, known = { rack: game.hats, as: inHat(who, onHead(game.hats, { id: who.id, hat: null })) });
  return known!.as as F;
}

const isHat = (v: unknown): boolean => isRecord(v) && v.headgear !== 'none' && (HEADGEAR as readonly unknown[]).includes(v.headgear) && typeof v.metal === 'string' && v.metal in METAL_TONES && typeof v.house === 'string' && isHouseId(v.house);
const isTaken = (t: unknown): boolean => isRecord(t) && typeof t.owner === 'string' && typeof t.by === 'string' && isRival({ id: t.owner }) !== isRival({ id: t.by }) && isHat(t.hat);

export const hats: System<Game, 'hats'> = {
  id: 'hats',
  fresh: newRack,
  check: (v) => (isRecord(v) ? firstProblem([Array.isArray(v.taken) && v.taken.every(isTaken), 'a hat has gone missing'], [v.dared === null || typeof v.dared === 'string', 'the dare is not a joust']) : 'not an object'),
  morning: (game) => ({ ...game, hats: onlyFor(game.hats, game.house.knights.map((k) => k.id)) }),
};
