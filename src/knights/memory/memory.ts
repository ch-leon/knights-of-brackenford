// src/knights/memory/memory.ts — one record of who did what to whom: writing in it, and asking it why. Pure:
// every function takes the memory and gives back a new one, or an answer.
import { HOUSES, type HouseId } from '../../art/knights/palette';
import { MATTER_NAMES, type MatterId } from '../court/words';
import { SEASON } from '../house/tuning';
import type { AmbitionId } from '../loyalty/types';
import { AMBITIONS } from '../loyalty/words';
import { promiseIn } from '../promises/types';
import { PROMISE_TEXT } from '../promises/words';
import { QUESTS, type QuestId } from '../quests/content';
import { COMPETITIONS, type CompetitionId } from '../tourney/content';
import { MEMORY, SCARS } from './tuning';
import { FACT_KINDS, type Fact, type Memory, type Party, type Who } from './types';
import { SOMEBODY, TELL, WHEN } from './words';

export const newMemory = (): Memory => ({ facts: [], names: {} });

/** One from a newer version of the game. It is kept as it is, and nobody is told about it. */
const isKnown = ({ what }: Fact): boolean => FACT_KINDS.includes(what);
const isScar = (f: Fact): boolean => !isKnown(f) || SCARS[f.what];

/** How much it still counts, whichever way: half as much after each season, or always the same for a scar. */
export const strength = (f: Fact, turn: number): number => Math.abs(f.weight) * (isScar(f) ? 1 : MEMORY.fade ** (Math.max(0, turn - f.turn) / SEASON.weeks));

// ── Writing ────────────────────────────────────────────────────────────────

const peopleIn = ({ by, to, other, knows = [] }: Fact): string[] => [by, to, ...(other ? [other] : []), ...knows].flatMap((p) => p.people);

/** The faintest ordinary ones go, and the oldest of those if they are level. */
function trimmed(facts: readonly Fact[], turn: number): readonly Fact[] {
  const ordinary = facts.filter((f) => !isScar(f)), over = ordinary.length - MEMORY.most;
  if (over <= 0) return facts;
  const gone = new Set([...ordinary].sort((a, b) => strength(a, turn) - strength(b, turn) || a.turn - b.turn).slice(0, over));
  return facts.filter((f) => !gone.has(f));
}

/** Write these down. `people` is anybody with an id and a name, and has to include everyone in the facts who isn't known already. */
export function record(m: Memory, turn: number, facts: readonly Omit<Fact, 'turn'>[], people: readonly { id: string; name: string }[]): Memory {
  if (!facts.length) return m;
  const kept = trimmed([...m.facts, ...facts.map((f) => ({ turn, ...f }))], turn), names = { ...m.names, ...Object.fromEntries(people.map((p) => [p.id, p.name])) };
  return { facts: kept, names: Object.fromEntries([...new Set(kept.flatMap(peopleIn))].filter((id) => id in names).map((id) => [id, names[id]!])) };
}

// ── Asking ─────────────────────────────────────────────────────────────────

const isIn = (p: Party, who: Who): boolean => ('person' in who ? p.people.includes(who.person) : p.house === who.house && !p.people.length);
export const knownTo = (f: Fact, who: Who): boolean => !f.knows || [f.by, ...f.knows].some((p) => isIn(p, who));

/** Everything with all of these in it, on any side, oldest first. */
export const involving = (m: Memory, ...all: readonly Who[]): Fact[] =>
  m.facts.filter((f) => isKnown(f) && all.every((who) => [f.by, f.to, ...(f.other ? [f.other] : [])].some((p) => isIn(p, who))));

/** The few things that count most today in how `who` sees `them`, the strongest first and then the newest. Only what `who` knows about. */
export const reasons = (m: Memory, who: Who, them: Who, turn: number): Fact[] => involving(m, who, them).filter((f) => knownTo(f, who))
  .sort((a, b) => strength(b, turn) - strength(a, turn) || b.turn - a.turn).slice(0, MEMORY.reasons);

/** What it was about, in words. A quest and a competition can share an id, so quests are kept as "quest:geese". */
function titleOf({ what, about = '' }: Fact): string {
  if (what === 'wish') return AMBITIONS[about as AmbitionId]?.told ?? 'got what they wanted';
  const promise = promiseIn(about);
  if (promise) return PROMISE_TEXT[promise].about;
  // Whoever it reached them through, or the horse's name.
  if (what === 'felt' || what === 'horseDied' || what === 'horseRisked' || what === 'rivalHorse' || what === 'horseGiven' || what === 'horseSold') return about;
  // A quest's title can be a whole sentence, so it goes in quotes.
  const quest = about.startsWith('quest:') ? QUESTS[about.slice(6) as QuestId] : undefined;
  return quest ? `\u201c${quest.title}\u201d` : COMPETITIONS[about as CompetitionId]?.title ?? MATTER_NAMES[about as MatterId] ?? '';
}
/**
 * One fact in plain words, as told to the player: "You left Cael out of the Grand Tourney and sent Bram. Season 1, week 12."
 * `about` is whoever the talk is of, so that a week which hit the whole house is told as theirs.
 */
export function tell(m: Memory, f: Fact, yours: HouseId, about?: string): string {
  const names = ({ house, people }: Party): string => {
    if (!people.length) return house === yours ? 'You' : `the house of ${HOUSES[house].name}`;
    const [last, ...rest] = (about !== undefined && people.includes(about) ? [about] : [...people]).map((id) => m.names[id] ?? SOMEBODY).reverse();
    return rest.length ? `${rest.reverse().join(', ')} and ${last}` : last!;
  };
  const title = titleOf(f), by = names(f.by), to = names(f.to), other = f.other ? names(f.other) : null;
  const inside = (name: string): string => name.replace(/^(You$|The )/, (start) => start.toLowerCase());
  const said = TELL[f.what]({ by, to: inside(to), other: other && inside(other), about: inside(title), good: f.weight > 0 });
  return `${said[0]!.toUpperCase()}${said.slice(1)} ${WHEN(Math.ceil(f.turn / SEASON.weeks), ((f.turn - 1) % SEASON.weeks) + 1)}`;
}
/** The answer to "why?": `reasons`, in words. */
export const why = (m: Memory, person: string, them: Who, turn: number, yours: HouseId): string[] => reasons(m, { person }, them, turn).map((f) => tell(m, f, yours, person));
