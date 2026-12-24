// src/knights/rivals/hats.ts — riding for their hat. A sore rival may dare your knight before a joust, and
// the winner wears the loser's hat until it is won back. Hats are all anybody can ever stake.
//
// A dare is over each rider's own hat, so nobody ever has more than one of somebody else's. Once a hat has
// been won there is no more asking: it is on the line whenever whoever wears it rides against the house it came from.
import type { Hat } from '../../art/knights/people/trophy';
import { branch } from '../people/roll';
import type { Offer } from '../tourney';
import type { HouseOf } from '../houses';
import { isPassing } from '../tourney/field';
import { HAT_NAMES, HAT_NEWS, HAT_TALK } from './hatWords';
import { asOf, feudOf } from './ledger';
import { RIVALS_TUNING as T } from './tuning';
import type { RivalLedger } from './types';

/** A hat on the wrong head. One of the two is always yours and the other always a rival. */
export interface TakenHat { hat: Hat; owner: string; by: string }

/** Every hat that isn't where it belongs. Save it with the house. */
export interface HatRack {
  taken: readonly TakenHat[];
  /** The joust a dare has been accepted for, as `joustKey` gives it. */
  dared: string | null;
}

/** Somebody about to ride. `hat` is the one they own, wherever it is now, or null if they never wear one. */
export interface HatOwner { id: string; name: string; hat: Hat | null }

export interface HatTalk {
  /** `dare`: yours to accept. `theirs`: your knight wears their house's hat. `yours`: they wear one of yours. */
  kind: 'dare' | 'theirs' | 'yours';
  line: string;
  /** What your knight takes, keeps or brings home by winning. */
  win: Hat;
  /** What goes if they lose, or null for nothing. */
  lose: Hat | null;
}

export interface HatNews {
  /** `won` and `lost` are dares. `home` is one of yours coming back, and `returned` is theirs going back. */
  kind: 'won' | 'lost' | 'home' | 'returned';
  owner: string;
  hat: Hat;
  line: string;
}

export const newRack = (): HatRack => ({ taken: [], dared: null });
export const joustKey = (offer: Offer, joust: number): string => `${offer.id} ${joust}`;

/** What is on their head today. Whoever has won a hat wears it, and whoever has lost theirs goes without. */
export function onHead({ taken }: HatRack, { id, hat }: Pick<HatOwner, 'id' | 'hat'>): Hat | null {
  return taken.find((t) => t.by === id)?.hat ?? (taken.some((t) => t.owner === id) ? null : hat);
}
const inOwnHat = ({ taken }: HatRack, { id, hat }: HatOwner): boolean => hat !== null && !taken.some((t) => t.by === id || t.owner === id);

/** The hats that change heads if their wearer loses this joust. Anybody in none of the seven houses rides for you. */
const atStake = ({ taken }: HatRack, a: string, b: string, houseOf: HouseOf): TakenHat[] =>
  taken.filter((t) => (t.by === a && houseOf(t.owner) === houseOf(b)) || (t.by === b && houseOf(t.owner) === houseOf(a)));

const fill = (line: string, mine: HatOwner, them: HatOwner, hat: Hat): string => line.replace(/{(knight|rival|hat)}/g, (_, w: string) => (w === 'knight' ? mine.name : w === 'rival' ? them.name : HAT_NAMES[hat.headgear]));

/**
 * What there is to say about hats before your knight's joust, or null. `joust` is how many jousts the
 * competition has had already. The same joust always gets the same dare.
 */
export function hatsBefore(rack: HatRack, ledger: RivalLedger, offer: Offer, joust: number, mine: HatOwner, them: HatOwner, houseOf: HouseOf): HatTalk | null {
  // The Masked Stranger dares nobody: it would give the game away.
  if (isPassing(them) || offer.competition === 'stranger') return null;
  const rng = branch(offer.seed, `hats ${joust}`), daring = rng.next();
  const [stake] = atStake(rack, mine.id, them.id, houseOf);
  if (stake) {
    const theirs = stake.by === mine.id;
    return { kind: theirs ? 'theirs' : 'yours', line: fill(rng.pick(HAT_TALK[theirs ? 'theirs' : 'yours']), mine, them, stake.hat), win: stake.hat, lose: theirs ? stake.hat : null };
  }
  if (!inOwnHat(rack, mine) || !inOwnHat(rack, them) || daring >= T.dares[feudOf(asOf(ledger, offer.season), them.id)]) return null;
  return { kind: 'dare', line: fill(rng.pick(HAT_TALK.dare), mine, them, them.hat!), win: them.hat!, lose: mine.hat };
}

/** Hand over the hats after a joust between one of your knights and a rival. */
export function hatsAfter(rack: HatRack, offer: Offer, joust: number, mine: HatOwner, them: HatOwner, won: boolean, houseOf: HouseOf): { rack: HatRack; news: HatNews[] } {
  if (isPassing(them) || offer.competition === 'stranger') return { rack, news: [] };
  const rng = branch(offer.seed, `hats after ${joust}`), loser = won ? them.id : mine.id, news: HatNews[] = [];
  const tell = (kind: HatNews['kind'], owner: string, hat: Hat): void => { news.push({ kind, owner, hat, line: fill(rng.pick(HAT_NEWS[kind]), mine, them, hat) }); };
  const freed = atStake(rack, mine.id, them.id, houseOf).filter((t) => t.by === loser);
  for (const t of freed) tell(won ? 'home' : 'returned', t.owner, t.hat);
  let taken = rack.taken.filter((t) => !freed.includes(t));
  const dared = rack.dared === joustKey(offer, joust);
  if (dared && inOwnHat(rack, mine) && inOwnHat(rack, them)) {
    const [by, from] = won ? [mine, them] : [them, mine];
    taken = [...taken, { hat: from.hat!, owner: from.id, by: by.id }];
    tell(won ? 'won' : 'lost', from.id, from.hat!);
  }
  return news.length || dared ? { rack: { taken, dared: dared ? null : rack.dared }, news } : { rack, news };
}

/** A rival who has ridden their last sends home any hat of yours they won, and lets whoever has theirs keep it for good. */
export const sentHome = (rack: HatRack, rival: string): { rack: HatRack; home: TakenHat[] } =>
  ({ rack: { ...rack, taken: rack.taken.filter((t) => t.by !== rival) }, home: rack.taken.filter((t) => t.by === rival) });

/** Forget the hats of knights who have left. Anything they had won goes back where it came from. */
export function onlyFor(rack: HatRack, knights: readonly string[]): HatRack {
  const taken = rack.taken.filter((t) => knights.includes(t.owner) || knights.includes(t.by));
  return taken.length === rack.taken.length ? rack : { ...rack, taken };
}
