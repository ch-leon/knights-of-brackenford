// src/knights/contest/content.ts — every word in the odd contests. {name} is whoever is having a go; use
// they and their, so any knight can be dropped in. The numbers are in tuning.ts.
import type { Move } from './types';

export interface MoveText { name: string; hint: string; went: readonly string[]; wrong: readonly string[] }
export interface ContestText {
  /** What the points are. */
  unit: string;
  /** What builds up as you push your luck. */
  strain: string;
  how: string;
  /** One of these is true each round, and everybody can see which. Same order as the omens in tuning.ts. */
  omens: readonly string[];
  moves: Readonly<Record<Move, MoveText>>;
}

export const CONTESTS = {
  pies: {
    unit: 'slices', strain: 'Fullness', how: 'Five pies. Eat the most. Get too full and you are done, but you keep what you ate.',
    omens: ['A plain pork pie. Honest work.', 'This one is still on fire.', 'Eel and custard. Nobody made eye contact with the cook.', 'A small pie. The baker is sorry.'],
    moves: {
      safe: {
        name: 'Dainty bites', hint: 'Lets the last one settle',
        went: ['{name} dabs their mouth with a napkin. The crowd boos.', '{name} chews each bite thirty times and compliments the pastry.', '{name} asks for a fork. Nobody has ever asked for a fork.'],
        wrong: ['{name} takes one dainty bite too many and slides gently under the table.', '{name} stops, thinks about pastry, and has to go for a walk.'],
      },
      solid: {
        name: 'Steady munch', hint: 'A slice at a time',
        went: ['{name} munches on like a cow with a mortgage.', '{name} finds a rhythm. It is not a pretty rhythm.', '{name} clears the plate and starts eyeing the plate.'],
        wrong: ['{name} turns the colour of a pond and is led away.', '{name} lies down "just for a minute". The minute is still going.'],
      },
      bold: {
        name: 'Whole pie, one go', hint: 'Fills you up fast',
        went: ['{name} unhinges something and the pie is simply gone.', '{name} inhales it. A child in the front row starts crying.', '{name} eats the pie, the crust and a bit of the tin.'],
        wrong: ['{name} gets it in. It does not stay in.', 'The pie wins. {name} is rolled out of the tent by two squires.'],
      },
    },
  },
  dragons: {
    unit: 'furlongs', strain: 'Temper', how: 'Four laps on a borrowed dragon. Annoy it and it wanders off, taking most of the lap with it.',
    omens: ['Clear skies. The dragon hums.', 'A field of sheep. The dragon has noticed.', 'A headwind that smells of other dragons.', 'A long straight. Go on, then.'],
    moves: {
      safe: {
        name: 'Offer a snack', hint: 'Calms it down',
        went: ['{name} hands over a sausage. The dragon purrs, and so does the saddle.', '{name} tells the dragon it is pretty. It speeds up a bit to show off.', '{name} scratches behind the horns. A back leg starts kicking.'],
        wrong: ['{name} offers a carrot. The dragon has never been so insulted.', 'The dragon takes the snack, the bag and one of {name}\'s gloves, and lands to eat them.'],
      },
      solid: {
        name: 'Hold on tight', hint: 'Let it do the flying',
        went: ['{name} shuts their eyes and gets round. Nobody mentions the screaming.', '{name} hangs on with everything, including teeth.', '{name} and the dragon agree not to talk about it.'],
        wrong: ['{name} holds on to the ticklish bit. They land in a duck pond.', 'The dragon stops to look at a cloud. {name} does not get a vote.'],
      },
      bold: {
        name: 'Spurs and shouting', hint: 'It hates this',
        went: ['{name} yells something rude and the dragon goes like a cork.', '{name} takes the corner upside down. Not on purpose, but they wave anyway.', 'The dragon is furious. The dragon is also winning.'],
        wrong: ['The dragon lands, sits on {name}, and has a nap.', '{name} is handed back to the ground from about eight feet up.'],
      },
    },
  },
  poetry: {
    unit: 'cheers', strain: 'Heckling', how: 'Four verses for a crowd that keeps changing its mind. Read the room, and never do the same bit twice running.',
    omens: ['A couple in the front row are holding hands.', 'The cider has arrived.', 'The Duke just tripped over his own dog.', 'It has started to rain, and nobody will admit it.'],
    moves: {
      safe: {
        name: 'Something tender', hint: 'Settles the hecklers',
        went: ['{name} rhymes "heart" with "cart". A blacksmith weeps openly.', '{name} reads one about their nan. There is not a dry visor in the tent.', '{name} says "moon" very slowly. It works.'],
        wrong: ['{name} forgets the word for love and says "ham". Twice.', '{name} gets so choked up that only the dog can hear the ending.'],
      },
      solid: {
        name: 'Something funny', hint: 'Needs quick wits',
        went: ['{name} does the one about the bishop and the ladder. It kills.', '{name} impersonates a goose, then the Duke. Nobody can tell which is which.', '{name} pauses just long enough. The tent goes up.'],
        wrong: ['{name} explains the joke. Then explains the explanation.', 'Somebody shouts the punchline first. {name} sits down.'],
      },
      bold: {
        name: 'Something rude', hint: 'Wakes the hecklers',
        went: ['{name} rhymes something with "Duke". The Duke asks for a copy.', '{name} gets four lines in before the vicar covers the children\'s ears.', '{name} insults every village in order. Each one cheers for the others.'],
        wrong: ['It turns out that was about somebody\'s mother, and she is here.', 'A turnip arrives, at speed. {name} takes the hint.'],
      },
    },
  },
  hats: {
    unit: 'hats', strain: 'Nerves', how: 'Four rounds of shooting hats off scarecrows. Probably scarecrows. A miss scores nothing and does your nerves no good.',
    omens: ['Not a breath of wind.', 'A stiff breeze from the pig field.', 'The sun is right in everyone\'s eyes.', 'The scarecrows have been given bigger hats.'],
    moves: {
      safe: {
        name: 'The nearest hat', hint: 'Steadies the nerves',
        went: ['{name} takes the easy one and nods as if it wasn\'t.', 'Off it comes. The scarecrow looks relieved.', '{name} breathes out, shoots, and picks up a bonnet.'],
        wrong: ['{name} misses the near one. The scarecrow is embarrassed for them.', '{name} hits the scarecrow in the turnip. No hat, no points.'],
      },
      solid: {
        name: 'The far row', hint: 'A proper shot',
        went: ['Clean through the brim. {name} pretends to yawn.', '{name} takes two hats and a startled pigeon\'s dignity.', 'The arrow sings, the hat leaves, {name} bows.'],
        wrong: ['{name} shoots a perfectly good fence.', 'The arrow is last seen heading for the cake tent.'],
      },
      bold: {
        name: 'Backwards, mirror', hint: 'Hard on the nerves',
        went: ['{name} takes the whole row over one shoulder. The horses clap.', '{name} winks at the mirror. The mirror nearly faints. Hats everywhere.', 'Three hats, one arrow. {name} asks if that was good.'],
        wrong: ['{name} takes a hat off, but it is the judge\'s.', 'The mirror breaks. So does a window, somewhere behind the church.'],
      },
    },
  },
} as const satisfies Record<string, ContestText>;

export type ContestId = keyof typeof CONTESTS;
export const CONTEST_IDS = Object.keys(CONTESTS) as ContestId[];
