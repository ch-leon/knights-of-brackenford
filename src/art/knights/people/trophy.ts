// src/art/knights/people/trophy.ts — a hat that isn't theirs: what somebody has on their head that could be
// taken, and how they look without it or in somebody else's.
import type { HouseId } from '../palette';
import type { Figure, Head, Look, Metal } from '../roster';
import type { Face, Headgear } from './face';
import { UNDER } from './under';

/** A hat and nothing else about its owner: enough to draw it, still in their colours, on anyone. */
export interface Hat { headgear: Exclude<Headgear, 'none'>; metal: Metal; house: HouseId }

/** The hand-drawn heads' hats, as the nearest one that can be put on somebody else. */
const WORN: Readonly<Record<Head, Headgear>> = {
  bascinet: 'bascinet', hood: 'hood', cap: 'cap', winged: 'winglet', greatHelm: 'greathelm', horned: 'horned', tonsure: 'none', crowned: 'circlet',
};

/** The hat they came with, in their own house's colours, or null if they go bareheaded. */
export function hatOf({ head, face, metal }: Look, house: HouseId): Hat | null {
  const headgear = face ? face.headgear : WORN[head];
  return headgear === 'none' ? null : { headgear, metal, house };
}

/** The same person in this hat, or bareheaded for null. */
export function wearing<F extends Figure>(who: F, hat: Hat | null): F & { look: Look & { face: Face } } {
  const face: Face = { ...(who.look.face ?? UNDER[who.look.head]), headgear: hat?.headgear ?? 'none', ...(hat ? { hatHouse: hat.house, hatMetal: hat.metal } : {}) };
  return { ...who, look: { ...who.look, face } };
}
