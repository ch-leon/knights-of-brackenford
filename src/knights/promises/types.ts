// src/knights/promises/types.ts — a promise you made a knight. Plain data, kept on the knight, so it is saved with them and leaves with them.

/** Saved, so never change one or use it again. */
export const PROMISE_IDS = ['grand', 'raise', 'place', 'stay', 'captain', 'pupil'] as const;
export type PromiseId = (typeof PROMISE_IDS)[number];

/** `Promise` is taken. */
export interface GivenWord {
  id: PromiseId;
  /** The turn you gave it. */
  since: number;
  /** The last turn it is about. It is settled as that week ends. */
  until: number;
}

/** What the long memory says a promise was about. The id is kept in the save. */
export const aboutPromise = (id: PromiseId): string => `promise:${id}`;
export const promiseIn = (about: string | undefined): PromiseId | undefined => PROMISE_IDS.find((id) => about === aboutPromise(id));
