// src/knights/contracts/words.ts — everything said about contracts. A knight is always "they".
const seasons = (n: number): string => (n === 1 ? '1 season' : `${n} seasons`);

export const CONTRACT_WORDS = {
  seasons,
  /** In the week's news. */
  signed: (name: string, n: number, wage: number): string => `${name} has signed for ${seasons(n)}, at ${wage} crowns a week`,
  met: (name: string, house: string, price: number): string => `${house} will pay ${name}’s release price of ${price} crowns. ${name} goes to them when the season ends, unless you talk them round.`,
  walked: (title: string): string => `${title}’s contract ran out, and they walked out of the gate`,
  bought: (title: string, house: string): string => `${title} has gone to ${house}, who paid the release price`,
  waiting: (name: string): string => `${name}’s contract is over. They will go as soon as they can.`,
  stayed: (name: string, wage: number): string => `${name}’s contract ran out. They are staying one more season at ${wage} crowns a week, and grumbling`,
  joined: (title: string, house: string): string => `${title}, who used to be yours, rides for ${house} now`,
  volunteer: 'There was nobody left, so they came up from the village and offered.',
  volunteers: (names: string): string => `The hall was empty, so ${names} came up from the village to help. Neither has been asked to leave yet.`,
  no: {
    closed: (name: string): string => `${name} won’t talk about it until week 8 of their last season.`,
    leaving: (name: string): string => `${name} won’t sign again. Win back some loyalty first.`,
    retiring: (name: string): string => `${name} is stopping when this season ends.`,
    over: (name: string): string => `${name} has already packed.`,
    length: (name: string): string => `${name} will only sign for one season at a time now.`,
    owing: 'Nobody signs with a house that owes wages.',
  },
} as const;
