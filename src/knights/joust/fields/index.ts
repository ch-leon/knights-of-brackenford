// src/knights/joust/fields/index.ts — which field each competition is ridden on.
import type { CompetitionId } from '../../tourney/content';
import { bridge, ogre } from './bridge';
import { garden } from './garden';
import { grand } from './grand';
import { pigfair } from './pigfair';
import { banners, heavies, honour, stranger } from './serious';
import { tiltyard } from './tiltyard';
import type { Field } from './types';
import { cheese, neighbours, novices, trial } from './village';

/** Any competition not listed rides in the ordinary tiltyard. */
const FIELDS: Partial<Readonly<Record<CompetitionId, Field>>> = { grand, novices, heavies, pigfair, grudge: honour, stranger, goose: trial, neighbours, banners, cheese, garden, bridge, ogre };
export const fieldOf = (id: CompetitionId): Field => FIELDS[id] ?? tiltyard;
/** The competitions with a field of their own. */
export const OWN_FIELD = Object.keys(FIELDS) as CompetitionId[];
export type { Dressing, Field, Landing, Mood } from './types';
