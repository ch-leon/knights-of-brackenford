// src/knights/ui/villagers.ts — what the people who come to court from the village look like. The same portraits as the
// knights have, without the weapons.
import type { Face, Figure } from '../../art/knights';
import type { VillagerId } from '../court';
import { FAMILIES, type FamilyId } from '../families';

const person = (face: Omit<Face, 'mark'>, look: Partial<Figure['look']> = {}): Figure => ({
  look: { build: 'balanced', head: 'cap', metal: 'iron', weapon: 'dagger', unarmed: true, emblem: 'leaf', robe: true, raises: 'banner', ...look, face: { mark: 'none', ...face } }, mount: { coat: 'dun' },
});

export const VILLAGER_LOOKS: Readonly<Record<VillagerId, Figure>> = {
  hobb: person({ skin: 'tan', hair: 'shaggy', hairColour: 'grey', beard: 'full', expression: 'stern', iris: 'brown', headgear: 'cap', lined: true }, { build: 'heavy' }),
  maud: person({ skin: 'rosy', hair: 'bun', hairColour: 'white', beard: 'none', expression: 'sleepy', iris: 'blue', headgear: 'none', lined: true }, { build: 'compact' }),
  agnes: person({ skin: 'deep', hair: 'crop', hairColour: 'black', beard: 'none', expression: 'stern', iris: 'brown', headgear: 'coif' }, { emblem: 'cross' }),
  quill: person({ skin: 'pale', hair: 'curls', hairColour: 'chestnut', beard: 'moustache', expression: 'wry', iris: 'green', headgear: 'none' }, { build: 'nimble', emblem: 'star' }),
  wat: person({ skin: 'brown', hair: 'crop', hairColour: 'black', beard: 'full', expression: 'wry', iris: 'brown', headgear: 'none' }, { build: 'heavy', emblem: 'star' }),
  joan: person({ skin: 'olive', hair: 'braids', hairColour: 'brown', beard: 'none', expression: 'bright', iris: 'amber', headgear: 'wrap' }, { emblem: 'pie' }),
};

/** Whoever speaks for a family. Hobb looks the same whatever he has come about. */
export const familyLook = (id: FamilyId): Figure => (id === 'hobb' ? VILLAGER_LOOKS.hobb : person(FAMILIES[id].face));
