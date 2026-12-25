// src/knights/crier/crier.ts — the editor: finds everything that happened in a week, puts the best of it on
// the front, and writes it up. The same week and the same back issues always print the same paper.
import { diceFor } from '../quests/dice';
import { questDef, type News } from '../quests';
import { weeksHurt } from '../house';
import { isOver, numbersOf, settle, textOf, type Competition } from '../tourney';
import type { Rng } from '../../utils/rng';
import { ADS, HEADLINES, HURT_NOTES } from './content';
import { CRIER, NEWSWORTHY } from './tuning';
import type { CrierHouse, CrierWeek, Edition, Story, StoryKind, WeekLine } from './types';

/** Something that happened, before anyone has written it up. */
export interface Lead {
  kind: StoryKind;
  /** What it happened at. Only the best story from each gets in. */
  event: string;
  /** What `on` in content.ts is matched against. */
  on?: string;
  knightId: string | null;
  words: Readonly<Record<string, string>>;
  score: number;
  /** Already filled in. Goes after the line under the headline. */
  hurt?: string;
  report?: string;
}

const fill = (text: string, words: Readonly<Record<string, string>>): string => text.replace(/\{(\w+)\}/g, (all, w: string) => words[w] ?? all);
/** A name or a title dropped in at the start of a sentence may need its capital back. */
const capital = (text: string): string => text.replace(/(^"?|[.!?] )([a-z])/g, (_, before: string, letter: string) => before + letter.toUpperCase());
const weeks = (n: number): string => (n === 1 ? 'a week' : `${n} weeks`);
const special = (kind: StoryKind, on?: string): boolean => Object.values(HEADLINES[kind]).some((l) => l.on?.some((o) => o === on));

function lead(kind: StoryKind, event: string, knightId: string | null, words: Lead['words'], more: Pick<Lead, 'on' | 'hurt' | 'report'> & { prize?: number } = {}): Lead {
  const { prize = 0, ...rest } = more;
  return { kind, event, knightId, words, score: NEWSWORTHY[kind] + prize + (special(kind, rest.on) ? CRIER.special : 0), ...rest };
}

/** Everything worth printing from one finished competition. */
function fromCompetition(c: Competition, house: string, lines: readonly WeekLine[]): Lead[] {
  if (!isOver(c) || !c.mine.length) return [];
  const id = c.offer.competition, { shape, riders, asHouse } = numbersOf(c.offer), result = settle(c), out: Lead[] = [];
  const event = textOf(c.offer).title.replace(/^The /, 'the '), mine = (who: string): boolean => c.mine.includes(who);
  const nameOf = (who: string): string => c.entrants.find((e) => e.id === who)!.name.replace(/^The /, 'the ');
  const { crowns, renown, most } = CRIER.prize, prize = Math.min(most, result.crowns / crowns + result.renown / renown);
  const add = (kind: StoryKind, who: string | null, words: Lead['words'] = {}, extra = 0): void => {
    const hurt = who ? weeksHurt(lines, [who]) : 0, name = who ? nameOf(who) : '';
    out.push(lead(kind, c.offer.id, who, { house, event, ...(who ? { name } : {}), ...words }, {
      ...(c.offer.hosted ? {} : { on: id }), prize: extra, ...(hurt ? { hurt: fill(HURT_NOTES.rider, { name, weeks: weeks(hurt) }) } : {}),
    }));
  };
  if (asHouse) add(result.finishes[0]!.place === 1 ? 'houseWin' : 'houseLoss', null, {}, result.finishes[0]!.place === 1 ? prize : 0);
  else for (const { knightId, place } of result.finishes) {
    const won = result.record[knightId]!.won;
    if (place === 1) add('win', knightId, {}, prize);
    else if (shape === 'bridge' && won >= CRIER.heldFrom) add('held', knightId, { count: String(won) });
    else if (place === 2 && riders > 2 && shape !== 'bridge') add('runnerUp', knightId);
    else add('loss', knightId);
  }
  for (const b of c.bouts) {
    const loser = b.winner === b.left ? b.right : b.left, words = { rival: nameOf(mine(b.winner) ? loser : b.winner) };
    if (mine(b.winner) && mine(loser)) add('ownSide', b.winner, words);
    else if (b.fallen && mine(b.fallen)) add('fall', b.fallen, words);
    else if (b.fallen && mine(b.winner)) add('unhorsing', b.winner, words);
  }
  return out;
}

function fromQuest(n: News, house: string, lines: readonly WeekLine[]): Lead[] {
  if (n.kind !== 'returned') return [];
  const { title, kind } = questDef(n.questId), first = n.party[0]!, hurt = n.success ? 0 : weeksHurt(lines, n.party.map((k) => k.id));
  return [lead(n.success ? 'questWon' : 'questLost', `quest ${n.questId}`, first.id, { house, quest: title, lead: first.name }, {
    on: kind, report: n.story, ...(hurt ? { hurt: fill(HURT_NOTES.party, { weeks: weeks(hurt) }) } : {}),
  })];
}

/** The news in the house's own week: who came, who went, who wants more and who has not been paid. */
function fromHouse(h: CrierHouse, lines: readonly WeekLine[]): Lead[] {
  const out: Lead[] = [], house = h.name;
  if (h.owed > 0) out.push(lead('unpaid', 'wages', null, { house, owed: String(h.owed) }));
  for (const { what, text, knightId, at } of lines) {
    if (what !== 'joined' && what !== 'left' && what !== 'retired' && what !== 'retiring' && what !== 'raise' && what !== 'fit' && what !== 'feast' && what !== 'horse') continue;
    // The line for a new knight has no id on it, only their name in full.
    const k = h.knights.find((o) => (knightId ? o.id === knightId : what === 'joined' && text.includes(o.title)));
    if (!k && (what === 'raise' || what === 'fit' || what === 'retiring')) continue;
    out.push(lead(what, at ?? what, k?.id ?? null, { house, note: text, ...(k ? { name: k.name } : {}) }));
  }
  return out;
}

/** Everything that happened, best story first, and never two from the same event. `last` is last week's lead. */
export function rankStories({ house, competitions = [], quests = [] }: CrierWeek, last?: StoryKind): Lead[] {
  const { name, lastWeek } = house;
  if (!lastWeek) return [];
  const all = [...competitions.flatMap((c) => fromCompetition(c, name, lastWeek.lines)), ...quests.flatMap((n) => fromQuest(n, name, lastWeek.lines)), ...fromHouse(house, lastWeek.lines)]
    .map((l) => (l.kind === last ? { ...l, score: l.score - CRIER.again } : l)).sort((a, b) => b.score - a.score);
  const best = all.filter((l, i) => all.findIndex((o) => o.event === l.event) === i);
  return best.length ? best : [lead('quiet', 'quiet', null, { house: name })];
}

/** Lines written for this very event first, and none used lately if there is any other. `used` is oldest first. */
function writeUp(l: Lead, used: readonly string[], dice: Rng): Story {
  const all = Object.entries(HEADLINES[l.kind]), key = (id: string): string => `${l.kind}.${id}`;
  const own = all.filter(([, t]) => t.on?.some((o) => o === l.on)), general = all.filter(([, t]) => !t.on);
  const fresh = (from: typeof all): typeof all => from.filter(([id]) => !used.includes(key(id)));
  const stalest = [...own, ...general].sort(([a], [b]) => used.lastIndexOf(key(a)) - used.lastIndexOf(key(b))).slice(0, 1);
  const from = [fresh(own), fresh(general), stalest].find((f) => f.length)!;
  const [id, text] = dice.pick(from), under = capital(fill(text.under, l.words));
  return {
    kind: l.kind, line: key(id), headline: capital(fill(text.head, l.words)), under: l.hurt ? `${under} ${l.hurt}` : under,
    knightId: l.knightId, ...(l.report ? { report: l.report } : {}),
  };
}

/** Print the week just gone, or null if there hasn't been one yet. */
export function printCrier(week: CrierWeek): Edition | null {
  const { house, back = [], elsewhere = [] } = week, gone = house.lastWeek;
  if (!gone) return null;
  const { season, week: n, crowns, renown } = gone, recent = back.slice(-CRIER.memory), id = `s${season}-w${n}`;
  const used = recent.flatMap((e) => [e.lead, ...e.others].map((s) => s.line)), seen = new Set(recent.flatMap((e) => e.ads.map((a) => a.id)));
  const stories = rankStories(week, back[back.length - 1]?.lead.kind).slice(0, 1 + CRIER.others).map((l, i) => {
    const story = writeUp(l, used, diceFor(house.seed, n, `crier ${id} ${i}`));
    used.push(story.line);
    return story;
  });
  const shelf = diceFor(house.seed, n, `ads ${id}`).shuffle(Object.keys(ADS));
  const ads = [...shelf.filter((a) => !seen.has(a)), ...shelf.filter((a) => seen.has(a))].slice(0, CRIER.ads).map((a) => ({ id: a, text: ADS[a]! }));
  return { id, season, week: n, lead: stories[0]!, others: stories.slice(1), ...(elsewhere.length ? { elsewhere: [...elsewhere] } : {}), crowns: { ...crowns }, renown: { ...renown }, ads };
}
