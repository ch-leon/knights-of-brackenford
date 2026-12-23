// src/knights/save/envelope.ts — the text of one save: writing it, and judging what comes back.
//
//   {"checksum":"…","format":"brackenford-house","version":1,"revision":7,"savedAt":…,
//    "summary":{…},"sections":{"house":{…},"competitions":{…},…}}
//
// `format` and `version` must stay where they are in every later version: they are how an old
// build knows that a save is newer than it is, before it judges anything else.

import { cyrb53 } from '../../utils/hash';
import { SAVE_VERSION, UPGRADES, type UpgradableSave } from './upgrades';

/** What a slot shows before its house is opened. */
export interface HouseSummary {
  houseName: string;
  /** The id of the house's colour set. */
  colours: string;
  season: number;
  week: number;
  crowns: number;
  /** Its banner in a few words, as src/knights/game/banner.ts writes it. A house without one leaves both out. */
  arms?: string;
  motto?: string;
}

/** One system's check of its own section: what is wrong with it, or null when it is good. */
export type SectionCheck = (value: unknown) => string | null;
export type SectionChecks = Readonly<Record<string, SectionCheck>>;

export interface SavedHouse {
  /** Goes up by one with every save of a slot. The higher of a slot's two copies is the latest. */
  revision: number;
  /** When it was saved (ms since the epoch). */
  savedAt: number;
  summary: HouseSummary;
  sections: Record<string, unknown>;
}

export type Decoded =
  | { status: 'ok'; saved: SavedHouse }
  | { status: 'newer'; version: number }
  | { status: 'damaged'; problem: string };

const FORMAT = 'brackenford-house';
const opening = (checksum: string): string => `{"checksum":${JSON.stringify(checksum)},`;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;

export function summaryProblem(value: unknown): string | null {
  if (!isRecord(value)) return 'summary is not an object';
  for (const field of ['houseName', 'colours']) if (typeof value[field] !== 'string') return `summary.${field} is not text`;
  for (const field of ['season', 'week', 'crowns']) if (!Number.isFinite(value[field])) return `summary.${field} is not a number`;
  return null;
}

/** Run a system's own check. A check that throws has found a problem, never a crash. */
export function sectionProblem(name: string, value: unknown, checks: SectionChecks): string | null {
  if (!Object.prototype.hasOwnProperty.call(checks, name)) return null;
  try {
    const problem = checks[name](value);
    return problem === null ? null : `${name}: ${problem}`;
  } catch (error) {
    return `${name}: ${String(error)}`;
  }
}

/** The text to store. Sections arrive as JSON already, so an unchanged one costs nothing to save again. */
export function encodeSave(head: Omit<SavedHouse, 'sections'>, sections: ReadonlyMap<string, string>): string {
  const { revision, savedAt, summary } = head;
  const { houseName, colours, season, week, crowns, arms, motto } = summary;
  const start = JSON.stringify({
    format: FORMAT, version: SAVE_VERSION, revision, savedAt, summary: { houseName, colours, season, week, crowns, arms, motto },
  });
  const body = `${start.slice(1, -1)},"sections":{${[...sections].map(([name, json]) => `${JSON.stringify(name)}:${json}`).join(',')}}}`;
  return opening(cyrb53(body)) + body;
}

/** Read a stored save. Never throws: anything that is not a whole, sound save says why. */
export function decodeSave(text: string, checks: SectionChecks): Decoded {
  const damaged = (problem: string): Decoded => ({ status: 'damaged', problem });
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return damaged('cut short or not JSON');
  }
  if (!isRecord(raw) || raw.format !== FORMAT) return damaged('not a house save');
  if (!isCount(raw.version) || raw.version < 1) return damaged('no version');
  // Before anything else is judged: a newer build may have changed all the rest.
  if (raw.version > SAVE_VERSION) return { status: 'newer', version: raw.version };
  const start = opening(String(raw.checksum));
  if (!text.startsWith(start) || cyrb53(text.slice(start.length)) !== raw.checksum) return damaged('checksum does not match');
  if (!isCount(raw.revision) || !isCount(raw.savedAt)) return damaged('no revision or time');
  if (!isRecord(raw.sections)) return damaged('no sections');

  let save: UpgradableSave = { summary: raw.summary, sections: raw.sections };
  try {
    for (let version = raw.version; version < SAVE_VERSION; version++) save = UPGRADES[version](save);
  } catch (error) {
    return damaged(`could not be upgraded from version ${raw.version}: ${String(error)}`);
  }
  const { summary, sections } = save;
  const problem = summaryProblem(summary)
    ?? Object.entries(sections).map(([name, value]) => sectionProblem(name, value, checks)).find((p) => p !== null);
  if (problem) return damaged(problem);
  return { status: 'ok', saved: { revision: raw.revision, savedAt: raw.savedAt, summary: summary as HouseSummary, sections } };
}
