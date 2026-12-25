// src/knights/game/horses.ts — horses in the house game: what an event did to them, what the week did, and everybody who has to be
// told when one dies. The rules are in src/knights/armoury/horses.ts.
import { horseLegs, horseNotes, horsesAfter, horsesWeek, horseText, isHorse, onlyKnow, ready, thingIn, type HorseNews, type HorseNote } from '../armoury';
import { knightIn, note, turnOf, type Line, type WeekStep } from '../house';
import { WEIGHTS } from '../memory';
import { textOf, type Competition, type Offer } from '../tourney';
import { packsSpares, setsFor, wantsGear, type Asked } from './armoury';
import { houseOfRider } from './houses';
import { ours, putOnRecord } from './memory';
import { mindings } from './minds';
import type { Game } from './systems';

const asLine = (n: HorseNews, offer?: string): Line => ({ what: n.what === 'died' ? 'horse' : 'news', text: `${horseText(n)}${n.what === 'died' ? '' : '.'}`, ...(n.rider ? { knightId: n.rider.id } : {}), ...(offer ? { at: offer } : {}) });

/** The event is over: tire the horses, and write down whatever else happened to them. Call it once, as the event is put away. */
export function settleHorses(game: Game, c: Competition): { game: Game; horses: readonly HorseNews[] } {
  const { armoury, news } = horsesAfter(game.armoury, c, { turn: turnOf(game.house), at: textOf(c.offer).title });
  const told = { ...game, armoury, house: note(game.house, ...news.map((n) => asLine(n, c.offer.id))) };
  return { horses: news, game: putOnRecord(told, news.filter((n) => n.what === 'died').map(({ horse, rider, knew = [], risked }) => {
    const what = risked ? 'horseRisked' : 'horseDied';
    // With nobody who knew it, it is the house's loss and nobody's in particular.
    return { what, by: ours(game, rider!.id), to: ours(game, ...knew.filter((id) => knightIn(game.house, id))), about: horse, weight: WEIGHTS[what] };
  })) };
}

/** Horses of a rival house that died against one of yours: they remember who was at the other end of the lists. `news` is what `horsesAfter` said about that house. */
export function rivalHorsesDied(game: Game, c: Competition, news: readonly HorseNews[]): Game {
  return putOnRecord(game, news.flatMap(({ what, horse, rider }) => {
    const house = what === 'died' && rider ? houseOfRider(game, rider.id) : null;
    // It shows after a rider's last joust, so whoever they met in that one is who they remember.
    const last = [...c.bouts].reverse().find((b) => b.left === rider?.id || b.right === rider?.id), other = last && (last.left === rider!.id ? last.right : last.left);
    return house && rider && other && c.mine.includes(other) ? [{ what: 'rivalHorse' as const, by: ours(game, other), to: { house, people: [rider.id] }, about: horse, weight: WEIGHTS.rivalHorse }] : [];
  }));
}

/** What to say before these knights ride out as they are: each risk, what a horse makes of its rider, whose is being rested, and who will hold it against you. */
export function horseWarnings(game: Game, offer: Offer, ids: readonly string[], asked: Asked = {}): HorseNote[] {
  const turn = turnOf(game.house), sets = setsFor(game, ids, asked, packsSpares(offer));
  return [...ids.flatMap((id): HorseNote[] => {
    const k = knightIn(game.house, id), { horse, spare } = sets[id] ?? {}, usual = thingIn(game.armoury, (asked[id] ?? game.armoury.wearing[id])?.horse);
    if (!k) return [];
    const taken = [horse, spare?.id].flatMap((t) => { const thing = thingIn(game.armoury, t); return thing ? horseNotes(thing, k, turn) : []; });
    return [...taken, ...(!horse && isHorse(usual) && ready(usual, turn) && horseLegs(usual) === 'tired' ? [{ tone: 'bad' as const, text: `${usual.horse.name} is Tired and stays at home. ${k.name} has the village horse.` }] : [])];
  }), ...(wantsGear(offer) ? mindings(game, sets) : []).map((text) => ({ tone: 'bad' as const, text: `${text}.` }))];
}

/** After the last event of the week, and after the memory has seen who is in the house. */
export const horseWeek: WeekStep<Game> = {
  id: 'horses', when: 'season', run: (game, { turn, lastOfSeason }) => {
    const { armoury, news } = horsesWeek(onlyKnow(game.armoury, game.house.knights.map((k) => k.id)), { turn, lastOfSeason });
    return armoury === game.armoury && !news.length ? game : { ...game, armoury, house: note(game.house, ...news.map((n) => asLine(n))) };
  },
};
