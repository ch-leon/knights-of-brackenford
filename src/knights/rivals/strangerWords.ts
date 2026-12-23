// src/knights/rivals/strangerWords.ts — every word in the mystery of the Masked Stranger. The rules are in stranger.ts.
//
// Writing one: `{name}` is your knight and `{who}` is whoever was under the mask. Both are "they". A clue
// has to be true. A smell of fresh bread is not a clue: the Crier and the names knights earn mention it
// whoever it is, so never say what it proves. Only the house sees the face, because the Crier still doesn't
// know, so every reveal swears you to secrecy or gives a reason nobody else saw. Tone: docs/hub/tone.md, in armour.
import type { Build } from '../../art/knights/roster';
import type { Order } from '../people';

/** The mask hides a face and not much else. */
const SHAPES: Readonly<Record<Build, string>> = {
  heavy: 'The mask hides the face, but there is a lot of Stranger left over. Whoever it is, they are built like a barn door.',
  balanced: 'The mask hides the face. The rest is neither big nor small, and you wrote down "normal" and underlined it.',
  nimble: 'The mask hides the face, but you noticed the Stranger vault onto the horse without using the steps. Somebody light on their feet.',
  compact: 'The mask hides the face. The Stranger is not tall, and asked the squire who mentioned it to repeat that.',
};

/** What each class can't help doing, mask or no mask. */
const HABITS: Readonly<Record<Order, string>> = {
  Paladin: 'The Stranger stopped to help an old man over the fence. He did not want to go over the fence. A Paladin, then.',
  Squire: 'The Stranger held your horse for you without thinking, then remembered themselves. Once a Squire.',
  Archer: 'The Stranger checked the wind before a joust. Nobody checks the wind before a joust except an Archer.',
  Templar: 'The Stranger queued for a pie in perfect silence, standing to attention. That is a Templar.',
  Crusader: 'The Stranger asked the way to the field, thanked everybody and marched off the wrong way. A Crusader.',
  Berserker: 'The Stranger bit the lance to see if it was a good one. That narrows it down to the Berserkers.',
  Cleric: 'Somebody sneezed and the Stranger blessed them, then the horse, then the fence. A Cleric.',
  Commander: 'The Stranger told the pie queue to form two lines, and it did. That is a Commander.',
};

export const CLUES = {
  build: (build: Build): string => SHAPES[build],
  /** Whether their name starts with A to M. */
  early: (early: boolean): string => `The Stranger dropped a handkerchief with an initial on it. There is jam on it, but it is somewhere from ${early ? 'A to M' : 'N to Z'}.`,
  order: (order: Order | null): string => (order ? HABITS[order] : 'The Stranger saluted you with their spare weapon. It was a rolling pin.'),
  house: (house: string): string => `There is a loose thread on the Stranger's glove, in ${house} colours. They ate it when they saw you looking.`,
  yours: 'There is a loose thread on the Stranger\'s glove, and it is in your colours. They knew where the good pies were, too.',
  apron: 'There is a loose thread on the Stranger\'s glove. It is from an apron.',
} as const;

/** Once there is nothing left to find out. */
export const COLD: readonly string[] = [
  'Nothing new. You are fairly sure the Stranger winked, but it is a very small eyehole.',
  'Nothing new. Your squire has a theory, and has been asked to stop explaining it.',
  'Nothing new. The Stranger has started waving to you like an old friend.',
];

export const REVEALS = {
  rival: [
    'The mask came off behind the pie tent: {who}, of all people. "Nobody clapped when I was just me," they said, and made {name} promise not to tell.',
    '{name} lifted the visor and there was {who}, very red. They have asked for the mask back, and for this never to come up.',
    'It was {who} the whole time. {name} has sworn to keep it quiet, and has been smiling at them across fields ever since.',
  ],
  old: [
    'It was {who}, who used to live down your corridor. They only wanted to see how you were getting on. They still have one of your spoons.',
    'The mask came off and {name} knew the face: {who}, late of this very house. They hugged. Then they agreed that nobody saw anything.',
    'It was {who}, who once ate at your table and has been practising ever since. "You could have written," they said, and swore {name} to secrecy.',
  ],
  baker: [
    'It was the baker. It was actually the baker. {name} has promised to say nothing, in exchange for buns, for life.',
    'Under the mask, against all odds: the baker. "Dough is heavier than it looks," they said. {name} has been sworn to secrecy over a warm loaf.',
  ],
} as const;
export const BAKER = 'The baker';
