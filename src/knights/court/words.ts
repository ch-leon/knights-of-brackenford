// src/knights/court/words.ts — who comes from the village, and what the court calls things. What each person says is with
// their matter, in src/knights/game/matters/.

/**
 * Everything anybody can come about, and what to call it afterwards: "You said no to Cael about the turnip."
 * The long memory keeps the id, so never change one or use it again. None can be the id of a competition.
 */
export const MATTER_NAMES = {
  leftAtHome: 'being left at home', backPay: 'the wages', quarrel: 'the quarrel', tiredLegs: 'a week off', plaque: 'the plaque', enough: 'how things have been', thanks: 'returning a favour', lastSeason: 'the last season', contract: 'a new contract', follow: 'going after them', askWord: 'a promise',
  sameHorse: 'the horse', smithsTime: 'the smith\u2019s time', horseOffer: 'the offer for a horse', oldHorse: 'an old horse',
  askWork: 'work on your land', askPlot: 'a plot of land', askShelter: 'shelter from the snow', askLeave: 'how they are treated', askCottage: 'a cottage of their own', askHand: 'the old rider in the barley',
  barley: 'the sheep in the barley', millstream: 'the dam', bees: 'the bees and the mare', oldSoldier: 'the play about the soldier', smoke: 'the smoke', hammer: 'the hammer', ropes: 'the ropes in the wood', truth: 'who tells the truth',
  seedlings: 'the seedlings', tam: 'Tam Tull', mare: 'the mare', drillYard: 'a yard to drill in', midwinter: 'Cael at midwinter', buckles: 'the buckles', gate: 'a gate that shuts', questions: 'not asking', bill: 'Lady Strake\u2019s bill',
  oak: 'the old oak', flowers: 'the flowers', shed: 'the shed', debt: 'the debt', firstSack: 'the first of the barley', shoulder: 'doing as Orla says', frontRow: 'the play', deer: 'the deer', comeHome: 'letting somebody come home',
  turnip: 'the turnip', snoring: 'the snoring', bellRope: 'the bell rope', portrait: 'the portrait', wedding: 'the wedding', gooseBed: 'the goose',
} as const;
export type MatterId = keyof typeof MATTER_NAMES;

/** People from the village. What they look like is in src/knights/ui/villagers.ts. */
export const VILLAGERS = {
  hobb: { name: 'Farmer Hobb', role: 'Turnips, mostly' },
  maud: { name: 'Maud', role: 'Lives by the green' },
  agnes: { name: 'Sister Agnes', role: 'Keeps the chapel' },
  quill: { name: 'Master Quill', role: 'Painter, he says' },
  joan: { name: 'Joan', role: 'Runs your kitchen' },
  wat: { name: 'Wat', role: 'Your smith, one at a time' },
} as const satisfies Readonly<Record<string, { name: string; role: string }>>;
export type VillagerId = keyof typeof VILLAGERS;

export const COURT_WORDS = {
  gone: 'They have already gone home.',
  costs: (crowns: number, has: number): string => `Costs ${crowns} crowns and you have ${has}`,
  dull: (renown: number): string => `Costs ${renown} renown, which you haven\u2019t got`,
  away: (names: string): string => `${names} can\u2019t ride this week`,
  word: 'A promise. Break it and everybody at home sees',
  remembers: (names: string): string => `${names} will remember`,
  everyone: 'Everybody',
  notice: (first: string, more: number): string => (more ? `At court: ${first} and ${more} more` : `At court: ${first}`),
  waits: { now: 'They go home when this week ends', next: 'They wait until next week ends' },
} as const;
