// src/labs/knights/popinjay/state.ts — which knight and which dice, kept in the address.
import { isKnightId, KNIGHT_IDS, KNIGHTS, type Figure, type KnightId } from '../../../art/knights';
import { asArcher, startPopinjay, skipTo, type Popinjay } from '../../../knights/archery';
import { rivalHouses } from '../../../knights/tourney';
import { POPINJAY_LAB_HASH } from '../route';

export interface LabState { knight: KnightId; seed: number }
/** `#popinjaylab?knight=cael&seed=12`. Anything missing or silly gets a sensible value. */
export function stateFromHash(hash: string, fallback: number): LabState {
  const q = new URLSearchParams(hash.split('?')[1] ?? ''), seed = Number(q.get('seed') || NaN), knight = q.get('knight');
  return { knight: isKnightId(knight) ? knight : 'cael', seed: Number.isInteger(seed) && seed > 0 && seed < 1e6 ? seed : fallback };
}
export const hashFor = (s: LabState): string => `${POPINJAY_LAB_HASH}?knight=${s.knight}&seed=${s.seed}`;
export const nextSeed = (seed: number): number => (seed * 7919 + 104_729) % 99_991 + 1;
export const nextKnight = (id: KnightId): KnightId => KNIGHT_IDS[(KNIGHT_IDS.indexOf(id) + 1) % KNIGHT_IDS.length]!;

const YOURS = 'lastlight-teal';
/** The same rival houses every time, one archer from each of five of them. */
export function open({ knight, seed }: LabState): { game: Popinjay; figures: Record<string, Figure> } {
  const rivals = rivalHouses(7, 1, YOURS).slice(0, 5).map((h) => h.riders.reduce((a, b) => (b.stats.archery > a.stats.archery ? b : a)));
  const archers = [{ id: knight, name: KNIGHTS[knight].name, house: YOURS, stats: KNIGHTS[knight].stats } as const, ...rivals].map(asArcher);
  return { game: skipTo(startPopinjay({ seed, archers }), knight), figures: { [knight]: KNIGHTS[knight], ...Object.fromEntries(rivals.map((r) => [r.id, r])) } };
}
