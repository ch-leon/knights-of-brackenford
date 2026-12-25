// src/knights/house/supper.ts — one line from the mess hall at the end of a week, about what really happened.
// It reads the week's summary and nothing else. The same house and the same lines already said always give the same one.
import type { Rng } from '../../utils/rng';
import { diceFor } from '../quests/dice';
import { questDef, QUEST_IDS, QUESTS, type QuestId } from '../quests';
import { COMPETITION_IDS, COMPETITION_NUMBERS, COMPETITIONS } from '../tourney';
import { atHome, knightIn } from './house';
import { SUPPER_LINES, type SupperLine, type SupperTopic } from './supperWords';
import { SUPPER } from './tuning';
import type { HouseKnight, HouseState, Line } from './types';
import { WORDS } from './words';

export interface Overheard {
  /** Which line it was: "won.forks". Keep the last few and hand them back, so nobody repeats themselves. */
  id: string;
  topic: SupperTopic;
  text: string;
  /** Who it is about, if they still live here, for a portrait. */
  knightId: string | null;
}

/** Something to talk about. */
interface Subject {
  topic: SupperTopic;
  name: string;
  knight?: HouseKnight;
  /** What `on` in supperWords.ts is matched against. */
  on: readonly string[];
  words: Readonly<Record<string, string>>;
  /** Everybody it happened to. None of them can be `{other}`. */
  there: readonly string[];
}

const about = (topic: SupperTopic, knight: HouseKnight, more: Partial<Subject> = {}): Subject =>
  ({ topic, name: knight.name, knight, on: [], words: {}, there: [knight.name], ...more });

// The diary keeps a quest's story as it was told, so find out which one it was by its unchanging words.
const plain = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ENDINGS = QUEST_IDS.flatMap((id) => (['success', 'failure'] as const).map((end) => ({
  id, won: end === 'success', told: new RegExp(`^${QUESTS[id][end].split(/\{(?:party|lead)\}/).map(plain).join('(.+?)')}$`),
})));

function questIn(text: string): { id: QuestId; won: boolean; names: string[] } | null {
  for (const { id, won, told } of ENDINGS) {
    const found = told.exec(text);
    if (found) return { id, won, names: (found[1] ?? '').split(/, | and /) };
  }
  return null;
}

/** "The Pig Fair Tilt", in the middle of a sentence. */
const inPassing = (title: string): string => title.replace(/^The /, 'the ');

/** Everything in the week worth a mention: what happened, then the small talk for when there is nothing left to say about that. */
function subjects(h: HouseState, lines: readonly Line[], table: readonly HouseKnight[], dice: Rng): Subject[][] {
  const out: Subject[] = [], small: Subject[] = [], hurt = new Set(lines.filter((l) => l.what === 'hurt').map((l) => l.knightId));
  // Nobody makes jokes about the day a horse died under them.
  const grieving = new Set(lines.filter((l) => l.what === 'horse').map((l) => l.knightId));
  let title: string = WORDS.result;
  for (const l of lines) {
    const k = l.knightId ? knightIn(h, l.knightId) : undefined;
    if (l.what === 'result' && !l.knightId) {
      title = l.text;
      // Anything but jousting has no jousts to its name. What it taught them, or did to them, says who went.
      const id = COMPETITION_IDS.find((c) => COMPETITIONS[c].title === title && (COMPETITION_NUMBERS[c].sport ?? 'joust') !== 'joust');
      const went = id && lines.find((o) => o.knightId && (o.what === 'stat' || o.what === 'hurt') && o.text.endsWith(`(${title})`));
      const who = went && knightIn(h, went.knightId!);
      if (who) out.push(about('contest', who, { on: [id], words: { event: inPassing(title) } }));
    }
    else if (l.what === 'result' && k) {
      if (grieving.has(k.id)) continue;
      const [, ridden, won] = (/ rode (\d+) and won (\d+)$/.exec(l.text) ?? []).map(Number);
      if (!ridden || won === undefined) continue;
      const id = COMPETITION_IDS.find((c) => COMPETITIONS[c].title === title), event = title === WORDS.result ? 'the competition' : inPassing(title);
      // The only way to be hurt at a competition is to come off the horse.
      out.push(about(hurt.has(k.id) ? 'fell' : won === ridden ? 'won' : won ? 'mixed' : 'lost', k, { on: id ? [id] : [], words: { event } }));
    } else if (l.what === 'news') {
      const quest = questIn(l.text), party = quest ? h.knights.filter((o) => quest.names.includes(o.name)) : [];
      if (!quest || !party.length) continue;
      const { kind, title: name } = questDef(quest.id);
      out.push(about(quest.won ? 'questWon' : 'questLost', dice.pick(party), { on: [quest.id, kind], words: { quest: name }, there: quest.names }));
    } else if (l.what === 'joined') {
      const who = h.knights.find((o) => WORDS.joined(o.title) === l.text);
      if (who && table.includes(who)) out.push(about('joined', who));
    } else if (l.what === 'left' || l.what === 'retired') {
      const name = l.text.replace(WORDS[l.what](''), '');
      out.push({ topic: 'left', name, on: [], words: {}, there: [name] });
    } else if ((l.what === 'raise' || l.what === 'fit') && k && table.includes(k)) out.push(about(l.what, k));
    else if (l.what === 'stat' && k && l.stat) small.push(about('stat', k, { on: [l.stat] }));
  }
  if (table.length) {
    if (h.owed > 0) out.push(about('unpaid', dice.pick(table)));
    else if (lines.some((l) => l.what === 'wages' && l.text === WORDS.backPay)) out.push(about('backPay', dice.pick(table)));
    small.push(about('quiet', dice.pick(table)));
  }
  const chat = small.filter((s) => table.includes(s.knight!)), all = [out, chat].filter((s) => s.length);
  return all.length ? all : [[{ topic: 'empty', name: '', on: [], words: {}, there: [] }]];
}

interface Remark { id: string; line: SupperLine; subject: Subject; own: boolean }

/** Every line that would be true of this, with somebody there to say it. */
function remarks(s: Subject, others: readonly HouseKnight[]): Remark[] {
  const is = new Set([s.knight?.id, ...(s.knight?.traits ?? [])]);
  return Object.entries(SUPPER_LINES[s.topic]).flatMap(([key, line]) => {
    const fits = (!line.on || line.on.some((o) => s.on.includes(o))) && (!line.by || line.by.some((b) => is.has(b))) && (others.length || !line.say.includes('{other}'));
    return fits ? [{ id: `${s.topic}.${key}`, line, subject: s, own: Boolean(line.on ?? line.by) }] : [];
  });
}

function weighted<T>(from: readonly T[], weight: (t: T) => number, dice: Rng): T {
  let at = dice.next() * from.reduce((n, t) => n + weight(t), 0);
  return from.find((t) => (at -= weight(t)) < 0) ?? from[from.length - 1]!;
}

const fill = (text: string, words: Readonly<Record<string, string>>): string =>
  text.replace(/\{(\w+)\}/g, (all, w: string) => words[w] ?? all).replace(/(?:^"?|\. )[a-z]/g, (start) => start.toUpperCase());

/**
 * What was said at supper at the end of the week just gone, or null before there has been one. Ask straight after
 * `endWeek()`, before anyone is sent anywhere. `said` is the ids of earlier lines, oldest first.
 */
export function overheard(h: HouseState, said: readonly string[] = []): Overheard | null {
  if (!h.lastWeek) return null;
  const { season, week, lines } = h.lastWeek, dice = diceFor(h.seed, week, `supper s${season}`), table = atHome(h);
  const others = (s: Subject): HouseKnight[] => table.filter((k) => !s.there.includes(k.name));
  // Every topic has a line that needs nobody else, so there is always something. A test holds that.
  const talk = subjects(h, lines, table, dice).map((tier) => tier.map((s) => remarks(s, others(s))));
  const recent = said.slice(-SUPPER.memory), unsaid = (tier: Remark[][]): Remark[][] => tier.map((r) => r.filter((x) => !recent.includes(x.id))).filter((r) => r.length);
  const fresh = talk.map(unsaid).find((tier) => tier.length);
  const stalest = (): Remark => talk.flat(2).sort((a, b) => recent.lastIndexOf(a.id) - recent.lastIndexOf(b.id))[0]!;
  const { id, line, subject } = fresh
    ? weighted(weighted(fresh, (r) => SUPPER.weight[r[0]!.subject.topic], dice), (r) => (r.own ? SUPPER.own : 1), dice) : stalest();
  const seats = others(subject), other = seats.length ? dice.pick(seats).name : '';
  return { id, topic: subject.topic, text: fill(line.say, { ...subject.words, name: subject.name, other }), knightId: subject.knight?.id ?? null };
}
