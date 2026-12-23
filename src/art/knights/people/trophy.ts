// src/art/knights/people/trophy.ts — a hat that isn't theirs: what somebody has on their head that could be
// taken, and how they look without it or in somebody else's.
import type { HouseId } from '../palette';
import type { Figure, Head, Look, Metal } from '../roster';
import type { Face, Headgear } from './face';

/** A hat and nothing else about its owner: enough to draw it, still in their colours, on anyone. */
export interface Hat { headgear: Exclude<Headgear, 'none'>; metal: Metal; house: HouseId }

/** The hand-drawn heads' hats, as the nearest one that can be put on somebody else. */
const WORN: Readonly<Record<Head, Headgear>> = {
  bascinet: 'bascinet', hood: 'hood', cap: 'cap', winged: 'winglet', greatHelm: 'greathelm', horned: 'horned', tonsure: 'none', crowned: 'circlet',
};

/**
 * The eight named knights under their own hats, by the head each of them is drawn with. They are close
 * to the painted portraits where those show a face, with hair that shows under a brim. Nobody had seen Torra's or Hesper's until somebody won their helm.
 */
const UNDERNEATH: Readonly<Record<Head, Omit<Face, 'headgear'>>> = {
  bascinet: { skin: 'rosy', hair: 'braids', hairColour: 'ginger', beard: 'none', expression: 'stern', iris: 'green', mark: 'plaster' },
  hood: { skin: 'tan', hair: 'bob', hairColour: 'brown', beard: 'none', expression: 'wry', iris: 'green', mark: 'none' },
  cap: { skin: 'fair', hair: 'curls', hairColour: 'chestnut', beard: 'none', expression: 'bright', iris: 'green', mark: 'freckles' },
  winged: { skin: 'tan', hair: 'long', hairColour: 'ash', beard: 'none', expression: 'stern', iris: 'blue', mark: 'none' },
  greatHelm: { skin: 'deep', hair: 'bun', hairColour: 'black', beard: 'none', expression: 'sleepy', iris: 'amber', mark: 'none' },
  horned: { skin: 'tan', hair: 'bald', hairColour: 'brown', beard: 'full', expression: 'fierce', iris: 'brown', mark: 'none' },
  tonsure: { skin: 'fair', hair: 'tonsure', hairColour: 'grey', beard: 'none', expression: 'stern', iris: 'brown', mark: 'none', lined: true },
  crowned: { skin: 'fair', hair: 'crop', hairColour: 'white', beard: 'full', expression: 'stern', iris: 'grey', mark: 'none', lined: true },
};

/** The hat they came with, in their own house's colours, or null if they go bareheaded. */
export function hatOf({ head, face, metal }: Look, house: HouseId): Hat | null {
  const headgear = face ? face.headgear : WORN[head];
  return headgear === 'none' ? null : { headgear, metal, house };
}

/** The same person in this hat, or bareheaded for null. */
export function wearing<F extends Figure>(who: F, hat: Hat | null): F & { look: Look & { face: Face } } {
  const face: Face = { ...(who.look.face ?? UNDERNEATH[who.look.head]), headgear: hat?.headgear ?? 'none', ...(hat ? { hatHouse: hat.house, hatMetal: hat.metal } : {}) };
  return { ...who, look: { ...who.look, face } };
}
