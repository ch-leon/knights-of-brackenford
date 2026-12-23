// src/knights/people/moves.ts — signature moves: what a knight earns by winning the same way again and again.
//
// Every joust won is won in exactly one way, and each way has one move. A move is a row for the hook in
// src/match/joust/effects.ts: it bends one thing for one pass, once a competition, and only when asked for.
//
// To change one, change its row and its `promise` together: players read the promise before they spend it.
// Call riders "they", and mind that any of the lines may be about somebody else's knight. Tone: docs/hub/tone.md.
import type { Effect, JoustMatch, Rule, When } from '../../match/joust';

/** How a joust was won: a fall by the call that did it, the wire, or points in one of four styles. */
export const WAYS = ['fall-high', 'fall-spur', 'fall-brace', 'extra', 'comeback', 'cracks', 'shutout', 'steady'] as const;
export type Way = (typeof WAYS)[number];
/** How many jousts somebody has won in each way. Anything missing is none. */
export type Ways = Readonly<Partial<Record<Way, number>>>;

export interface SignatureMove {
  id: string;
  name: string;
  /** The way of winning that earns it, and how many times it takes. */
  way: Way;
  times: number;
  /** For the news: "{name} has ...". */
  because: string;
  /** What it does, for the card and the button. */
  promise: string;
  /** What the caller says when it works, and when it was spent for nothing. `{rival}` is the other rider. */
  line: string;
  flop: string;
  /** When it can be used, if not always. */
  when?: When;
  /** When a rider nobody is calling for uses it: as soon as this holds too. */
  asked: When;
  rules: readonly Rule[];
}

export const SIGNATURE_MOVES = [
  {
    id: 'long-goodbye', name: 'The Long Goodbye', way: 'fall-high', times: 5,
    because: '{name} has put five riders on the ground by aiming high. They all had time to wave.',
    promise: 'With Aim high, any solid hit is a fall.',
    line: '{rival} is leaving. Slowly. Still leaving. Gone.', flop: '{name} said a long goodbye. {rival} stayed for tea.',
    when: { calls: ['high'] }, asked: {}, rules: [{ kind: 'turn', lance: 'own', from: 'crack', to: 'unhorse' }, { kind: 'turn', lance: 'own', from: 'shatter', to: 'unhorse' }],
  },
  {
    id: 'runaway-wardrobe', name: 'The Runaway Wardrobe', way: 'fall-spur', times: 3,
    because: '{name} has flattened three riders at full gallop. One of them said it was like meeting furniture.',
    promise: 'With Spur on, a scrape or a broken lance cracks the shield.',
    line: '{rival} has been hit by something the size of a wardrobe.', flop: 'The wardrobe went straight past. It was a very fast wardrobe.',
    when: { calls: ['spur'] }, asked: {}, rules: [{ kind: 'turn', lance: 'own', from: 'glance', to: 'crack' }, { kind: 'turn', lance: 'own', from: 'shatter', to: 'crack' }],
  },
  {
    id: 'closed-for-lunch', name: 'Closed for Lunch', way: 'fall-brace', times: 2,
    because: '{name} has unseated two riders from behind a shield. They rode into it. It is still their fault.',
    promise: 'With Set shield, the rival can do no better than a scrape.',
    line: '{rival} knocked very hard. Nobody came to the door.', flop: '{name} closed for lunch. {rival} hadn\'t planned to call.',
    when: { calls: ['brace'] }, asked: {}, rules: [{ kind: 'turn', lance: 'rival', from: 'unhorse', to: 'glance' }, { kind: 'turn', lance: 'rival', from: 'crack', to: 'glance' }, { kind: 'turn', lance: 'rival', from: 'shatter', to: 'glance' }],
  },
  {
    id: 'encore', name: 'The Unwanted Encore', way: 'extra', times: 3,
    because: '{name} has won three jousts after everyone had started packing up. The trumpeter has asked for more money.',
    promise: 'From the last pass on, out-calling the rival is worth three times as much.',
    line: '{name} came back on for one more. Nobody had asked.', flop: '{name} did an encore. Somebody coughed.',
    when: { pass: 'late' }, asked: {}, rules: [{ kind: 'edge', won: 3 }],
  },
  {
    id: 'second-breakfast', name: 'The Second Breakfast', way: 'comeback', times: 2,
    because: '{name} has come from behind to win twice. They say they were never worried. They were eating.',
    promise: 'When behind, a broken lance scores four.',
    line: '{name} has found a second helping of points.', flop: '{name} went back for seconds. The kitchen was shut.',
    when: { score: 'behind' }, asked: {}, rules: [{ kind: 'worth', outcome: 'shatter', points: 4 }],
  },
  {
    id: 'tin-opener', name: 'The Tin Opener', way: 'cracks', times: 2,
    because: '{name} has won two jousts by taking shields apart. The shield maker sends them a card every winter.',
    promise: 'A scrape cracks the shield instead.',
    line: '{name} found the edge of the shield, and then the lid came off.', flop: '{name} got the tin opener out. It was the wrong sort of tin.',
    asked: {}, rules: [{ kind: 'turn', lance: 'own', from: 'glance', to: 'crack' }],
  },
  {
    id: 'nobody-home', name: 'Nobody Home', way: 'shutout', times: 4,
    because: '{name} has won four jousts while hardly being touched. Two of the rivals aren\'t sure they turned up.',
    promise: 'A lance that would break on them misses instead.',
    line: '{rival} hit the exact place where {name} had just been.', flop: '{name} was nowhere to be found. {rival} wasn\'t looking.',
    asked: {}, rules: [{ kind: 'turn', lance: 'rival', from: 'shatter', to: 'miss' }],
  },
  {
    id: 'sensible-option', name: 'The Sensible Option', way: 'steady', times: 10,
    because: '{name} has won ten jousts without doing anything exciting at all. A small crowd now comes to watch them not do it.',
    promise: 'A miss breaks the lance anyway.',
    line: '{name} had packed a spare lance, just in case.', flop: '{name} was so sensible that nobody noticed.',
    asked: {}, rules: [{ kind: 'turn', lance: 'own', from: 'miss', to: 'shatter' }],
  },
] as const satisfies readonly SignatureMove[];
export type SignatureMoveId = (typeof SIGNATURE_MOVES)[number]['id'];

/** The move with this id, or undefined for one that has since been taken out of the game. */
export const moveOf = (id: string | undefined): (SignatureMove & { id: SignatureMoveId }) | undefined => SIGNATURE_MOVES.find((m) => m.id === id);

/** How this joust was won, or null if it isn't over. */
export function wayWon({ verdict, passes, score }: JoustMatch): Way | null {
  if (!verdict) return null;
  const { winner, by } = verdict, loser = winner === 'left' ? 'right' : 'left', last = passes[passes.length - 1]!, before = passes[passes.length - 2];
  if (by === 'unhorsing') return `fall-${last.calls[winner]}`;
  if (by !== 'points') return 'extra';
  if (before && before.score[winner] < before.score[loser]) return 'comeback';
  if (passes.filter((p) => p.strikes[winner].outcome === 'crack').length > 1) return 'cracks';
  return score[loser] <= 1 ? 'shutout' : 'steady';
}

export const addWays = (a: Ways, b: Ways): Ways => {
  const sum: Partial<Record<Way, number>> = { ...a };
  for (const w of WAYS) if (b[w]) sum[w] = (sum[w] ?? 0) + b[w];
  return sum;
};

/** The move these wins have earned: the one they are furthest past the mark for, or null. */
export function moveEarned(ways: Ways): SignatureMoveId | null {
  const past = SIGNATURE_MOVES.map((m) => ({ id: m.id, far: (ways[m.way] ?? 0) / m.times })).filter((m) => m.far >= 1);
  return past.length ? past.reduce((best, m) => (m.far > best.far ? m : best)).id : null;
}

/** The move as the joust knows it. A rider with none, or with one nobody remembers, has no effects from it. */
export function moveEffects(id: string | undefined): Effect[] {
  const m = moveOf(id);
  return m ? [{ id: m.id, name: m.name, line: m.line, flop: m.flop, ...(m.when ? { when: m.when } : {}), uses: 1, asked: m.asked, rules: m.rules }] : [];
}
