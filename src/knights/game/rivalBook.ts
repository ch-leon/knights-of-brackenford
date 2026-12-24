// src/knights/game/rivalBook.ts — everything the house knows about its rivals, sorted for the Rivals page.
import { asOf, feudOf, grudgeWith, metHouse, recordOf, ridingOf, RIVALS_TUNING, type FeudLevel, type Riding, type RivalRecord } from '../rivals';
import type { Rival, RivalHouse } from '../tourney';
import { lookUp, rivalsOf } from './houses';
import type { Game } from './systems';

export interface RiderPage {
  rider: Rival;
  record: RivalRecord;
  feud: FeudLevel;
  /** Your next Matter of Honour is with them. */
  honour: boolean;
}

export interface HousePage {
  house: RivalHouse['house'];
  /** Jousts against any of them, all career, and how many of those you won. */
  met: number;
  won: number;
  /** The worst feud with anyone in it. */
  feud: FeudLevel;
  riding: Riding | null;
  /** Jousts until you find out more about how they ride, or 0 when there is no more to find out. */
  more: number;
  riders: readonly RiderPage[];
}

/** The seven houses, always in the same order, so nobody moves about the page between visits. */
export function rivalBook(game: Game): HousePage[] {
  const ledger = asOf(game.rivals, game.house.season), honour = grudgeWith(ledger), houseOf = lookUp(game), { rumour, habit } = RIVALS_TUNING.learn;
  return rivalsOf(game).map(({ house, riders }) => {
    const first = riders[0]!, met = metHouse(ledger, first.id, houseOf);
    const pages = riders.map((rider): RiderPage => ({ rider, record: recordOf(ledger, rider.id), feud: feudOf(ledger, rider.id), honour: rider.id === honour }));
    return {
      house, met, won: pages.reduce((n, p) => n + p.record.won, 0), feud: Math.max(...pages.map((p) => p.feud)) as FeudLevel,
      riding: ridingOf(ledger, first, houseOf), more: met < rumour ? rumour - met : Math.max(0, habit - met), riders: pages,
    };
  });
}

/** Which house to open the page at: the one with this house or rider in it, or else where the trouble is, or the one you have met most. */
export function openAt(book: readonly HousePage[], about?: string): HousePage {
  return book.find((h) => h.house === about || h.riders.some((r) => r.rider.id === about))
    ?? book.find((h) => h.riders.some((r) => r.honour)) ?? book.reduce((a, b) => (b.met > a.met ? b : a));
}
