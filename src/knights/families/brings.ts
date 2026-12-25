// src/knights/families/brings.ts — what each family does for you: every number, and how it is said. When it happens is
// src/knights/game/brings.ts. First guesses, for the bots to correct.
//
// Three rules hold for all of them. It is something you can watch happen or read where you use it. Nobody does any of it from
// the barn, or while they are Grumbling or worse. And whatever is a nuisance about them goes on either way.
import type { FamilyId } from './content';

export const BRINGS = {
  hobb: { /** Off the tiredness of whoever at home is most tired. A week at home takes off 25. */ rest: 12 },
  tull: { /** Sacks on top of what anybody else would get from the same land. */ sacks: 6 },
  harrow: { /** The week the foal is born. It is ready to ride as the season ends. */ week: 3 },
  vane: { /** Experience for the knight they drill. 10 is a point in something. */ xp: 10 },
  pike: { /** What the thing on her anvil costs, of what the smith would ask. */ price: 0.75 },
  sallow: { /** The week the wool goes to market, and the sacks that come back. */ week: 8, sacks: 8, /** What is left of the grain a harvest supper takes. */ supper: 0.5 },
  larch: { cost: 0.9 },
  crabb: { /** What the two plots beside hers bring in. */ harvest: 1.25, /** What her bees do to a horse, once a season. A joust adds 30. */ stung: 25 },
  brandt: { /** Weeks off a job at the smithy. */ weeks: 1, /** As happy as anybody can be in that smoke: the top of Settled. */ smoke: 79 },
  dunnock: { /** Points of archery on the day. */ archery: 8, sports: ['popinjay', 'castle'] as readonly string[] },
  mossop: { feast: 0.67, /** What one very slow morning adds to somebody's legs, once a season. */ slow: 25 },
  quince: { weeks: 1, /** Renown when you send out somebody she has called unfit. */ ignored: -1 },
  fennimore: { renown: 5 },
  rook: { /** How the liege feels about each winter of it. */ deer: -2 },
  cole: { /** What everybody else thinks of you for it, once a season has gone by. Nobody is grateful while heavy dues are felt, or a full valley could be squeezed for good. */ mood: 4 },
  /** An old knight, or an old rival, with a cottage: experience for one beginner a week. */
  hands: { xp: 10, /** The best a beginner can be, overall. */ beginner: 60, /** Weeks an old rival waits to hear. */ asks: 4 },
  /** Weeks of what they have done that anybody can look back at. */
  lately: 12,
} as const;

const less = (share: number): string => `${Math.round((1 - share) * 100)}%`;

/** What they do, in one line with the numbers in it, for the card and for the court. 110 characters at most, and no full stop. */
export const DOES: Readonly<Record<FamilyId, string>> = {
  hobb: 'A pie each week for your most tired knight at home, who rests half as well again',
  tull: `${BRINGS.tull.sacks} more sacks at harvest than anybody else gets from the same land`,
  harrow: 'A foal every spring, ready to ride when the season ends, if there is a stall free',
  vane: 'They drill one knight a week, whoever you choose: about a point a week',
  reed: 'Cael hears from them each season, and is more loyal for it',
  pike: `Mends one thing a week herself, ${less(BRINGS.pike.price)} cheaper, and you have it back the same day`,
  sallow: `Their wool swaps for ${BRINGS.sallow.sacks} sacks of grain in week ${BRINGS.sallow.week}, and a harvest supper takes half the grain`,
  finch: 'Before a joust, he has seen what the best rider there is really bringing',
  cole: 'After a season here, every other family is happier for knowing them, unless you have been taking heavy dues',
  larch: `Anything you build in the village costs ${less(BRINGS.larch.cost)} less`,
  crabb: 'The two plots beside hers bring in a quarter more at harvest',
  brandt: 'The smithy makes things better a week sooner: Fine the same day, and Master in two weeks',
  dunnock: `Your archers shoot as if they were ${BRINGS.dunnock.archery} points better, at the Popinjay and the Wooden Castle`,
  mossop: 'A feast costs a third less',
  quince: 'Anybody hurt for long is up a week sooner, once a season each',
  fennimore: `${BRINGS.fennimore.renown} more renown from a tourney of your own`,
  rook: 'They and the two families beside them need no grain in winter. Nobody asks what they eat',
};
/** What living near them costs you, if it costs anything. It goes on however they feel. */
export const TROUBLE: Readonly<Partial<Record<FamilyId, string>>> = {
  crabb: 'Once a season her bees find one of your horses, and it is tired for it.',
  brandt: 'The smoke. Nobody on the two plots beside them can be happier than Settled.',
  mossop: 'Once a season one of your knights has a very slow morning.',
  quince: 'Send out a knight who is Spent and everybody hears that she told you not to.',
  rook: 'The deer belong to your liege. He thinks a little less of you each winter.',
  reed: 'If they are unhappy, Cael hears about that too.',
};

export const BRINGS_WORDS = {
  does: 'What they do for you', trouble: 'The trouble', lately: 'Lately', next: 'Their neighbours',
  /** Why there is nothing from them today. */
  noHome: 'Nothing until they have a home.', building: 'Nothing until the roof is on, next week.', unhappy: 'Nothing while they feel like this.',
  hobb: (k: string): string => `Nan left a pie out for ${k}, who ate it standing up and slept for a day.`,
  tull: (n: number): string => `The Tulls brought in ${n} sacks more than that land has ever given.`,
  born: (name: string, coat: string): string => `There is a foal in Bess Harrow\u2019s yard: ${coat}, all legs, and called ${name}.`,
  grown: (name: string): string => `${name} has grown up, and walked into your stable as if it had paid for it.`,
  noStall: (name: string): string => `${name} is ready to ride, but there is no stall free. Bess will keep the foal until there is.`,
  leftWith: (name: string): string => `Bess took ${name} with her. The foal was never yours until it was in your stable.`,
  waiting: (name: string, ready: boolean): string => (ready ? `${name} is ready to ride. It needs a free stall.` : `${name} is growing up in the yard, and joins your stable when the season ends.`),
  vane: (k: string): string => `Old Corin drilled ${k} until the light went.`,
  vaneAsk: 'Who should they drill?', vaneAny: 'Whoever needs it most', vaneNow: (k: string): string => `This week, ${k}.`, vaneOld: 'Nobody here is young enough to be taught anything.',
  pike: (what: string): string => `Marta Pike had ${what} mended before the smith had looked up.`,
  pikeNote: (crowns: number): string => `${crowns} crowns. Marta Pike does it today`,
  sallow: (n: number): string => `The Sallows\u2019 wool went to market, and ${n} sacks of grain came back. One sheep did too.`,
  finch: 'Jory Finch has been talking to grooms', finchOf: (name: string): string => `Jory Finch saw ${name}\u2019s things being packed`,
  cole: 'They remember you taking the Coles in.',
  larch: `The Larches are cutting the timber, so everything costs ${less(BRINGS.larch.cost)} less.`,
  crabbHelped: (names: readonly string[]): string => `Widow Crabb\u2019s bees did well by ${names.join(' and ')}, who brought in a quarter more.`,
  crabb: (horse: string): string => `Widow Crabb\u2019s bees took against ${horse}, who ran most of the way to the river.`,
  brandt: 'The Brandts\u2019 charcoal burns hotter: a week sooner.', smoke: 'The Brandts\u2019 smoke gets into everything.',
  dunnock: (n: number): string => `Wat Dunnock has made the arrows: ${n} better at archery, everybody you send.`,
  mossop: (k: string): string => `${k} had one with the Mossops, then a very slow morning.`, mossopFeast: 'The Mossops are brewing for it, so everything costs a third less.',
  quince: (k: string): string => `Orla Quince had ${k} up a week early. She says ${k} was making it worse by lying there.`,
  quinceWarns: (k: string): string => `Orla Quince says ${k} isn\u2019t fit. If you send ${k} anyway, everybody will hear.`,
  quinceTold: (k: string): string => `Orla Quince told everybody that ${k} wasn\u2019t fit to go. She was asked twice, to be sure.`,
  fennimore: (n: number): string => `The Fennimores did your tourney as a play, with everybody in it: ${n} more renown.`,
  rook: (n: number): string => `The Rook twins kept ${n} mouths out of the grain. It was venison. Nobody said the word.`,
  deer: 'Your liege has counted his deer, and has gone quiet.',
  reedGood: 'Ansa Reed told Cael he had landed on his feet here. He pretended not to have noticed.',
  reedBad: 'Ansa Reed told Cael how they are being treated. He has stopped whistling.',
  // Old hands.
  hand: { retired: 'Used to ride for you', rival: (house: string): string => `Used to ride for ${house}`, dues: 'Pays no dues, and eats like a knight.', offer: (ground: string): string => `Uses up a plot of ${ground}. No dues, but they train one beginner a week`, sore: (names: readonly string[]): string => `${names.join(' and ')} used to be put on the ground by them, and will mind`,
    teaching: (k: string): string => `Has ${k} this week.`, nobody: 'Nobody here is new enough to teach this week.',
    does: 'Trains one beginner a week: about a point a week.', by: (k: string, who: string): string => `${who} had ${k} doing it again until it was right.`,
    moved: (who: string, plot: string): string => `${who} has hung a lance over the door of a cottage on ${plot}.`, lost: (who: string): string => `The land under ${who}\u2019s cottage is gone, and ${who} with it.`,
    promised: (who: string): string => `Kept for ${who}, when the season ends.`, plot: 'A knight\u2019s cottage' },
  // The crowd.
  crowd: (names: string, many: boolean): string => `${names} ${many ? 'are' : 'is'} at the front, making most of the noise.`,
} as const;
