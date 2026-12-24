// src/knights/promises/words.ts — everything said about promises. {name} is the knight, who is always "they", and {when} is "this season" or "next season".
import type { PromiseId } from './types';

export interface PromiseWords {
  /** You, giving it. */
  says: string;
  /** What keeps it, in plain words. */
  rule: string;
  /** The knight, asking for it at court. 190 characters at most. */
  asks: string;
  /** In the news. */
  kept: string;
  broke: string;
  /** In the long memory: "You broke your word to Cael about riding in the Grand Tourney." */
  about: string;
}
export const PROMISE_TEXT: Readonly<Record<PromiseId, PromiseWords>> = {
  grand: { says: 'You\u2019ll ride in the Grand', rule: 'Enter them in the Grand Tourney {when}.',
    asks: 'I\u2019d like to ride in the Grand Tourney {when}. I\u2019ve already told my mother that I am. If you said yes, it would stop being a lie.',
    kept: 'You said {name} would ride in the Grand Tourney, and they did. They have thanked you, the horse and the grass.',
    broke: 'You gave {name} your word about the Grand Tourney. They got dressed for it. They are still dressed for it.', about: 'riding in the Grand Tourney' },
  raise: { says: 'There\u2019s a raise coming', rule: 'Give them a tenth more at the end of {when}.',
    asks: 'I\u2019ve done some sums. They came out as more money. I don\u2019t need it today. I need you to say it out loud, with somebody listening.',
    kept: '{name} has had the raise you promised, and has bought a hat for every day of the week except Tuesday.',
    broke: '{name} was promised a raise, and held out both hands for it. They stood like that until dark.', about: 'a raise' },
  place: { says: 'Nobody will take your place', rule: 'Hire nobody better of their class before the end of {when}.',
    asks: 'There are strangers at the gate, and some of them do what I do. I\u2019m not worried. I\u2019d just like to hear that nobody is taking my place. Twice, if you have time.',
    kept: 'You said nobody would take {name}\u2019s place, and nobody has. {name} has carved their name in it, to be safe.',
    broke: 'You told {name} that nobody would take their place. Somebody better has just hung a coat on their hook.', about: 'taking their place' },
  stay: { says: 'I won\u2019t sell you', rule: 'Don\u2019t sell them or send them away before the end of {when}.',
    asks: 'I dreamt you sold me for a cow. It was a nice cow. I could see why. But I\u2019d like your word that you won\u2019t.',
    kept: 'You said you wouldn\u2019t sell {name}, and you didn\u2019t, even on that one Thursday. They noticed.',
    broke: 'You gave {name} your word that they could stay. The others watched them carry their own bed down the road.', about: 'letting them stay' },
  captain: { says: 'You\u2019ll be captain', rule: 'Make them captain before the end of {when}.',
    asks: 'I\u2019d make a good captain. I\u2019ve been practising on the hens. Will you say it\u2019s mine, when the time comes?',
    kept: '{name} is captain, as you promised. The hens have been stood down.',
    broke: '{name} was going to be captain. You said so. They have had to tell the hens.', about: 'being captain' },
  pupil: { says: 'I\u2019ll find you a pupil', rule: 'Give them a page to teach before the end of {when}.',
    asks: 'I know a great many things, and nobody has asked me about any of them. Could you find me somebody small to tell?',
    kept: 'You found {name} a pupil, as you promised. The pupil has been told about the winter of the big snow, twice.',
    broke: 'You said you would find {name} a pupil. They have been explaining things to a bucket.', about: 'finding them a pupil' },
};
export const PROMISE_WORDS = {
  couldnt: '{name} was hurt, so you couldn\u2019t keep your word about {about}. They know it wasn\u2019t your fault. Mostly.',
  gone: 'They don\u2019t live here.',
  notYet: 'You can\u2019t promise that yet.',
  already: (name: string): string => `You have already given ${name} your word about something`,
  full: (most: number): string => `You have ${most} promises to keep already`,
  leads: (name: string): string => `${name} is your captain already`,
  retiring: (name: string): string => `${name} will have retired by then`,
  noRaise: 'You never promised them one.',
  tooSoon: 'They will want it at the season\u2019s end.',
  when: (seasonsOff: number, season: number): string => (seasonsOff <= 0 ? 'this season' : seasonsOff === 1 ? 'next season' : `season ${season}`),
} as const;
export const fillPromise = (text: string, name: string, when = ''): string => text.split('{name}').join(name).split('{when}').join(when);
