// src/knights/memory/words.ts — how each fact is told. The names arrive ready to use, and `by` is "You" when it was you.
import type { FactKind } from './types';

export interface Told { by: string; to: string; other: string | null; about: string }

export const TELL: Readonly<Record<FactKind, (t: Told) => string>> = {
  won: ({ by, about }) => `${by} won ${about}.`,
  lost: ({ by, about }) => `${by} rode in ${about} and lost.`,
  leftOut: ({ by, to, other, about }) => `${by} left ${to} out of ${about} and sent ${other ?? 'nobody'}.`,
  unpaid: ({ by, to }) => `${by} didn't pay ${to}.`,
  letGo: ({ by, to }) => `${by} sent ${to} away.`,
  sold: ({ by, to, other }) => `${by} sold ${to}${other ? ` to ${other}` : ''}.`,
};
export const WHEN = (season: number, week: number): string => `Season ${season}, week ${week}.`;
/** For an id that isn't in the names, which would be a mistake somewhere. */
export const SOMEBODY = 'somebody';
