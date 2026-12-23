// src/knights/people/joustTraits.ts — what each contest trait does once its owner is on a horse.
//
// Rows for the hook in src/match/joust/effects.ts, which says what each rule means. A trait with no row
// here does nothing in a joust. If a row changes, change the trait's `effect` in traits.ts to match:
// players read those as promises.
import type { Effect } from '../../match/joust';
import { trait } from './traits';

type Row = Omit<Effect, 'id' | 'name'>;
/** Two rows for a trait that helps at one time and hurts at another. `uses` last a whole competition. */
const ROWS: Readonly<Record<string, readonly Row[]>> = {
  'iron-seat': [{ uses: 1, line: '{name} should be on the floor. {name} has not noticed.', rules: [{ kind: 'turn', lance: 'rival', from: 'unhorse', to: 'shatter' }] }],
  'loose-stirrups': [{ when: { calls: ['high', 'spur'] }, line: '{name} left the saddle some time before the horse did.', rules: [{ kind: 'turn', lance: 'rival', from: 'crack', to: 'unhorse' }] }],
  'carrot-pockets': [
    { when: { calls: ['spur'] }, line: '{name}\'s horse was promised a carrot.', rules: [{ kind: 'tire', times: 0 }, { kind: 'turn', lance: 'own', from: 'glance', to: 'shatter' }] },
  ],
  'cool-head': [{ when: { pass: 'late' }, line: '{name} was out-called and could not care less.', rules: [{ kind: 'edge', lost: 0 }] }],
  'wobbly-knees': [{ when: { pass: 'late' }, line: '{name}\'s knees are playing a tune.', rules: [{ kind: 'turn', lance: 'own', from: 'shatter', to: 'glance' }, { kind: 'tell', honest: 1 }] }],
  'fast-starter': [
    { when: { pass: 'first' }, line: '{name} was off before the trumpet finished.', rules: [{ kind: 'turn', lance: 'own', from: 'glance', to: 'shatter' }] },
    { when: { pass: 'late' }, line: '{name} has run out of puff.', rules: [{ kind: 'turn', lance: 'own', from: 'shatter', to: 'glance' }] },
  ],
  'slow-burner': [
    { when: { pass: 'first' }, line: '{name} is still waking up.', rules: [{ kind: 'turn', lance: 'own', from: 'shatter', to: 'glance' }] },
    { when: { pass: 'late' }, line: '{name} has finally warmed up.', rules: [{ kind: 'turn', lance: 'own', from: 'glance', to: 'shatter' }] },
  ],
  hothead: [
    { when: { score: 'behind' }, line: '{name} is far too cross to hide behind a shield.', rules: [{ kind: 'bar', call: 'brace' }] },
    { when: { score: 'behind' }, line: '{name} has gone a worrying shade of red.', rules: [{ kind: 'turn', lance: 'own', from: 'glance', to: 'shatter' }] },
  ],
  'giant-killer': [{ when: { rival: 'better' }, line: '{name} has not read what they say about {rival}.', rules: [{ kind: 'gap', share: 0.5 }] }],
  'flat-track': [
    { when: { rival: 'weaker' }, line: '{name} is enjoying this a bit too much.', rules: [{ kind: 'turn', lance: 'own', from: 'glance', to: 'shatter' }] },
    { when: { rival: 'better' }, line: '{name} would rather {rival} were smaller.', rules: [{ kind: 'turn', lance: 'own', from: 'shatter', to: 'glance' }] },
  ],
  'lucky-socks': [{ uses: 1, line: '{name} missed. The socks did not.', rules: [{ kind: 'turn', lance: 'own', from: 'miss', to: 'glance' }] }],
  'lone-wolf': [{ line: '{name} works best alone, and proved it.', rules: [{ kind: 'edge', won: 1.5 }] }],
  'show-off': [{ when: { score: 'ahead' }, line: '{name} did that one for the crowd.', rules: [{ kind: 'turn', lance: 'own', from: 'glance', to: 'shatter' }] }],
  daredevil: [{ line: '{name} hit that as if nobody had to pay for shields.', rules: [{ kind: 'worth', outcome: 'crack', points: 4 }] }],
};
const HAY_FEVER: Row = { uses: 1, line: '{name} sneezed. So did the lance.', rules: [{ kind: 'turn', lance: 'own', from: 'shatter', to: 'glance' }] };

/** The traits that can matter in a joust. */
export const JOUST_TRAITS: readonly string[] = [...Object.keys(ROWS), 'hay-fever'];
/** The first weeks of the twelve-week season, while the blossom is out. */
export const SPRING_WEEKS = 3;

/** What these traits do in a joust. Without a week it isn't spring. */
export function joustEffects(traits: readonly string[], week = Infinity): Effect[] {
  return traits.flatMap((id) => {
    const rows = id === 'hay-fever' ? (week <= SPRING_WEEKS ? [HAY_FEVER] : []) : ROWS[id] ?? [];
    return rows.map((row, i) => ({ id: i ? `${id}-${i + 1}` : id, name: trait(id).name, ...row }));
  });
}
