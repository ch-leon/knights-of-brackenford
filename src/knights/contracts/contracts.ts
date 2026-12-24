// src/knights/contracts/contracts.ts — how long a knight is yours for, and what they ask to stay. Pure. A contract always
// ends as a season does, so everything about when is counted in seasons and kept as a turn.
import type { LoyaltyWord } from '../loyalty/types';
import { CONTRACTS, LENGTHS, type Length } from './tuning';

/** Kept on the knight. */
export interface Contract {
  /** The turn it was signed. */
  signed: number;
  /** The last turn it covers, which is always the last week of a season. */
  until: number;
  /** Crowns. Any house that pays them can take the knight, unless you talk them round. Left out, nobody can. */
  release?: number;
  /** The house that has met the release price. They go there as this season ends, unless they sign with you again first. */
  met?: string;
  /** It has run out and they are off, as soon as they have mended or come home. */
  over?: true;
}

/** Weeks in a season. The house's own number is in src/knights/house/tuning.ts, which is built on this folder. */
const WEEKS = 12;
const weekOf = (turn: number): number => ((turn - 1) % WEEKS) + 1;
const endOf = (season: number): number => season * WEEKS;
export const seasonOf = (turn: number): number => Math.ceil(turn / WEEKS);

/**
 * The last turn of a contract for this many seasons, signed on this one. The season it is signed in counts as the first, unless
 * it is too late in it: then it would be over before anybody had time to talk about another.
 */
export const lastsUntil = (turn: number, seasons: number): number => endOf(seasonOf(turn) + seasons - (weekOf(turn) < CONTRACTS.talks - 1 ? 1 : 0));
export const newContract = (turn: number, seasons: number, release?: number): Contract => ({ signed: turn, until: lastsUntil(turn, seasons), ...(release === undefined ? {} : { release }) });

/** Whether this is the season it ends in. */
export const lastSeasonOf = (c: Contract, turn: number): boolean => seasonOf(turn) >= seasonOf(c.until);
/** Whether they will talk about another. They have until the week it ends. */
export const canTalk = (c: Contract, turn: number): boolean => !c.over && lastSeasonOf(c, turn) && weekOf(turn) >= CONTRACTS.talks;

/** Everything a wage is made of, as shares of what they are worth, so a screen can say why. */
export interface Ask {
  /** Crowns a week, with a release price written in. */
  wage: number;
  /** The same without one. */
  tied: number;
  /** What anybody as good would ask a stranger. */
  worth: number;
  /** What their loyalty does to it: -0.1 is a tenth less. */
  loyalty: number;
  /** What the other houses do to it, and how many of them would have this knight. */
  wanted: number;
  houses: number;
}
/** What they want to stay, or null for somebody who won't at any price. `houses` is how many of the seven would have them. */
export function askFor(worth: number, word: LoyaltyWord, houses: number): Ask | null {
  if (word === 'leaving') return null;
  const loyalty = Math.round((CONTRACTS.loyalty[word] - 1) * 100) / 100, wanted = word === 'devoted' || word === 'loyal' ? 0 : (CONTRACTS.wanted * houses) / 7;
  const wage = Math.max(1, Math.round(worth * (1 + loyalty + wanted)));
  return { wage, tied: Math.max(wage + 1, Math.round(wage * (1 + CONTRACTS.noRelease))), worth, loyalty, wanted, houses };
}

const toFive = (n: number): number => Math.max(5, Math.round(n / 5) * 5);
export const signingFee = (wage: number, seasons: Length): number => toFive(wage * CONTRACTS.signing[seasons]);
export const releaseFor = (wage: number): number => toFive(wage * CONTRACTS.release);
/** A stranger's fee, for this long. */
export const feeFor = (fee: number, seasons: Length): number => toFive(fee * CONTRACTS.hiring[seasons]);
/** How long somebody this old will sign for. */
export const lengthsFor = (age: number | undefined): readonly Length[] => (age !== undefined && age >= CONTRACTS.oneAtATime ? [1] : LENGTHS);

/** One to three seasons for everybody in a house saved before there were any, spread evenly. */
export const spread = <K extends { contract?: Contract }>(knights: readonly K[], turn: number): (K & { contract: Contract })[] =>
  knights.map((k, i) => ({ ...k, contract: k.contract ?? newContract(turn, (i % LENGTHS.length) + 1) }));

const isTurn = (n: unknown): boolean => Number.isInteger(n) && (n as number) >= 1;
export function isContract(v: unknown): boolean {
  if (v === null || typeof v !== 'object') return false;
  const c = v as Record<string, unknown>;
  return isTurn(c.signed) && isTurn(c.until) && (c.release === undefined || isTurn(c.release)) && (c.met === undefined || typeof c.met === 'string') && (c.over === undefined || c.over === true);
}
