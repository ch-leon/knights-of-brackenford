// src/knights/keep/content.ts — the rooms: what each is called, the rule it changes, and what is said about it.

export const ROOM_IDS = ['hall', 'maps', 'guests', 'cheese', 'baths', 'trophies', 'library', 'costumes', 'press', 'pages'] as const;
export type RoomId = (typeof ROOM_IDS)[number];

export interface RoomText {
  name: string;
  /** The rule, in full. The player is choosing by this, so it says exactly what happens. */
  rule: string;
  about: string;
}

export const ROOMS: Readonly<Record<RoomId, RoomText>> = {
  hall: {
    name: 'Great hall',
    rule: 'In any week you win a competition, every knight in the house learns from it, even the ones in bed.',
    about: 'One long table, and nobody leaves until the winner has acted it out twice.',
  },
  maps: {
    name: 'Map room',
    rule: 'Knights who come back from a competition in one piece are free again that same week, to ride again or to train.',
    about: 'It turns out the old road went round by an aunt’s.',
  },
  guests: {
    name: 'Guest wing',
    rule: 'You hold a Quarter-Day of your own in week 6 of every season.',
    about: 'Eight riders, eight horses, and one of them always wants a different pillow.',
  },
  cheese: {
    name: 'Cheese dungeon',
    rule: 'Once a season, a week’s wages are paid in cheese: the first you can’t pay, or else the last. Not paying still costs renown.',
    about: 'It has held no prisoners since the cheese moved in. Nobody would do that to a prisoner.',
  },
  baths: {
    name: 'Bath house',
    rule: 'However badly a knight is hurt, they never miss more than one week.',
    about: 'Hot water, dried lavender, and a sign about running.',
  },
  trophies: {
    name: 'Trophy room',
    rule: 'The first time you win each kind of competition from now on, it pays three times the renown.',
    about: 'One shelf, freshly dusted. The dusting was the easy part.',
  },
  library: {
    name: 'Library',
    rule: 'At each season’s end, any stat that has reached its limit can grow 3 points further.',
    about: 'Forty books, one of them about something other than horses.',
  },
  costumes: {
    name: 'Dressing-up room',
    rule: 'Any knight can enter any competition, whatever their class and however good they are.',
    about: 'False beards, borrowed halos, and a sash that says BEGINNER.',
  },
  press: {
    name: 'Printing room',
    rule: 'Lose a competition and you still get the winner’s renown, because your paper says you won.',
    about: 'The Crier moved in for the light. It has been very fair to you ever since.',
  },
  pages: {
    name: 'Pages’ loft',
    rule: 'At each season’s end a beginner moves in for no fee, if there is a bed. They do want wages.',
    about: 'Straw, a ladder, and somebody’s mother waving from the road.',
  },
};

export const KEEP_WORDS = {
  bought: (room: string): string => `The builders finished: ${room}`,
  hosting: 'Your own Quarter-Day',
  supper: 'supper',
  cheese: (owed: number): string => `${owed} crowns of wages were paid in cheese. Nobody is owed anything. Nobody is happy.`,
  cheeseWeek: 'The last week’s wages, paid in cheese',
  baths: (name: string): string => `${name} has been in the bath since the accident and will be back early.`,
  cup: (title: string): string => `A new cup on the shelf: ${title}`,
  press: (title: string): string => `${title}, as your own paper remembers it`,
  chapter: (name: string): string => `${name} finished a book and has started thinking there may be more to learn.`,
  page: (title: string): string => `${title} moved into the pages’ loft, with one bag and a great many questions.`,
  noBed: 'A page came to the door, saw there was no bed, and went home.',
  no: {
    full: 'All four rooms are taken. Pull one down first.',
    twice: 'You have one of those already.',
    gone: 'There is no such room here.',
    poor: (short: number): string => `Needs ${short} more crowns`,
  },
} as const;
