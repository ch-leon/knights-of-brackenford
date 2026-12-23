// src/art/knights/people/under.ts — the eight named knights without their hats, by the head each is drawn
// with. The one place this is decided: a helmet knocked off in a fall and a hat lost in a dare both show it.
//
// They follow the painted portraits as far as those show a face, with hair that reaches below a borrowed brim.
// Nobody has ever seen Torra or Hesper, so theirs are made up.
import type { Head } from '../roster';
import type { Face } from './face';

export const UNDER: Readonly<Record<Head, Face>> = {
  bascinet: { skin: 'rosy', hair: 'braids', hairColour: 'ginger', beard: 'none', expression: 'stern', iris: 'green', mark: 'plaster', headgear: 'none' },
  hood: { skin: 'tan', hair: 'bob', hairColour: 'brown', beard: 'none', expression: 'wry', iris: 'green', mark: 'none', headgear: 'none' },
  cap: { skin: 'fair', hair: 'curls', hairColour: 'brown', beard: 'none', expression: 'bright', iris: 'green', mark: 'freckles', headgear: 'none' },
  winged: { skin: 'tan', hair: 'long', hairColour: 'ash', beard: 'none', expression: 'stern', iris: 'blue', mark: 'none', headgear: 'none' },
  greatHelm: { skin: 'brown', hair: 'braids', hairColour: 'black', beard: 'none', expression: 'stern', iris: 'amber', mark: 'none', headgear: 'none' },
  horned: { skin: 'tan', hair: 'shaggy', hairColour: 'brown', beard: 'full', expression: 'fierce', iris: 'brown', mark: 'none', headgear: 'none' },
  tonsure: { skin: 'fair', hair: 'tonsure', hairColour: 'grey', beard: 'none', expression: 'stern', iris: 'brown', mark: 'none', headgear: 'none', lined: true },
  crowned: { skin: 'fair', hair: 'crop', hairColour: 'white', beard: 'long', expression: 'stern', iris: 'blue', mark: 'none', headgear: 'none', lined: true },
};
