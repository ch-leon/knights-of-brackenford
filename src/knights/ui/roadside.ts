// The picture of the party comes from this outing. No changes to the roster,
// the kit that is now in the store or the list of prizes.
import { withReaction } from '../../art/knights/reaction';
import { type Figure } from '../../art/knights';
import { isHorse, ready, thingIn } from '../armoury';
import { asSeen, riderIn, type Game, type Ride } from '../game';
import { knightIn, turnOf } from '../house';
import { kitOn } from '../tourney';

export interface Traveller {
  id: string; name: string; figure: Figure;
  mounted: boolean; hurt: boolean;
}

/** A recorded village loan has a kind but no owned id. A missing named
 * horse is different. Its rider goes on foot, never on a lookalike. */
export function castFor(game: Game, { party, competition }: Ride): Traveller[] {
  const { house, armoury } = game, turn = turnOf(house), taken = new Set<string>();
  const out: Traveller[] = [];
  const reaction = party.mood === 'won' ? 'victory' : party.mood === 'lost' ? 'defeat' : undefined;
  for (const id of new Set(party.knights)) {
    const knight = knightIn(house, id);
    if (!knight) continue;
    const day = competition?.mine.includes(id) && competition.entrants.some((e) => e.id === id) ? competition : undefined;
    const kit = day && kitOn(day, id);
    const figure = day && kit ? riderIn(game, day, id) : asSeen(game, knight);
    const horse = thingIn(armoury, kit ? kit.horse?.id : armoury.wearing[id]?.horse);
    const loan = !!kit?.horse && !kit.horse.id;
    const owned = isHorse(horse) && !taken.has(horse.id) && (!horse.away || horse.away.until <= turn) && (!!kit || ready(horse, turn));
    if (owned) taken.add(horse.id);
    const dressed = owned ? { ...figure, mount: { ...figure.mount, coat: horse.horse.coat } } : figure;
    out.push({ id, name: knight.name, figure: withReaction(dressed, reaction), mounted: loan || owned, hurt: (house.hurt[id] ?? 0) > turn });
  }
  return out;
}
