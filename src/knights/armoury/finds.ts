// src/knights/armoury/finds.ts — the things quests bring home. There is one of each in the whole valley, and each has one odd rule.
//
// A rule is an effect (src/match/joust/effects.ts), as a trait's is, so it pops up when it matters. None may be worth more than about
// three wins in a hundred: `npx vite-node tests/knights/findBots.ts` says what each comes to, and has to be run again if one changes.
import type { Effect, Kit, KindOf, Step } from '../../match/joust';

export const TREASURE_KINDS = ['helm', 'sword', 'chalice', 'key', 'horn', 'hat', 'claw'] as const;
export type TreasureKind = (typeof TREASURE_KINDS)[number];
export const FIND_IDS = [...TREASURE_KINDS, 'crossed', 'eggshell'] as const;
/** Saved with the thing, so never change one or use it again. */
export type FindId = (typeof FIND_IDS)[number];

type Slotted = { slot: 'shield'; kind: KindOf<'shield'> } | { slot: 'treasure'; kind: TreasureKind };
export type Find = Slotted & {
  /** As it is said in a sentence, after "the". */
  name: string;
  /** What it does when it's this good. The player chooses by this, so it has to be true. */
  about: (step: Step) => string;
  /** The rule itself, in two rows if half of it can be used up. `line` is what the caller says when it matters. */
  rows: (step: Step) => readonly Omit<Effect, 'id' | 'name'>[];
};

const TIMES = ['Once', 'Twice', 'Three times'] as const;
/** One of these, by how well made it is. */
const by = <T>(step: Step, ...of: readonly [T, T, T]): T => of[step];

export const FINDS: Readonly<Record<FindId, Find>> = {
  helm: {
    slot: 'treasure', kind: 'helm', name: 'Griffin-feather helm',
    about: (s) => `The horse thinks there’s a griffin behind it. Spurring never tires it, and ${TIMES[s].toLowerCase()} at each event a miss on a spur scrapes instead.`,
    rows: (s) => [
      { when: { calls: ['spur'] }, line: '{name}’s horse has seen the feathers.', rules: [{ kind: 'tire', times: 0 }] },
      { when: { calls: ['spur'] }, uses: s + 1, line: '{name} missed. The horse, looking over its shoulder, did not.', rules: [{ kind: 'turn', lance: 'own', from: 'miss', to: 'glance' }] },
    ],
  },
  sword: {
    slot: 'treasure', kind: 'sword', name: 'Second-best sword',
    about: (s) => `Against somebody better, ${by(s, 'a tenth', 'a fifth', 'nearly a third')} of the difference stops mattering.`,
    rows: (s) => [{ when: { rival: 'better' }, line: 'Second best is plenty today. {name} isn’t worried about {rival}.', rules: [{ kind: 'gap', share: by(s, 0.9, 0.8, 0.7) }] }],
  },
  chalice: {
    slot: 'treasure', kind: 'chalice', name: 'Spare chalice',
    about: (s) => `Only works when it’s nearly too late. ${TIMES[s]} at each event, a miss in the last pass scrapes instead.`,
    rows: (s) => [{ when: { pass: 'late' }, uses: s + 1, line: '{name} missed. Saint Odd put in a word.', rules: [{ kind: 'turn', lance: 'own', from: 'miss', to: 'glance' }] }],
  },
  key: {
    slot: 'treasure', kind: 'key', name: 'Opinionated key',
    about: (s) => `It won’t let them brace, on principle. Out-calling somebody is worth ${by(s, 'a quarter', 'a third', 'half')} more.`,
    rows: (s) => [{ line: '{name} did as the key said.', rules: [{ kind: 'bar', call: 'brace' }, { kind: 'edge', won: by(s, 1.25, 1.33, 1.5) }] }],
  },
  horn: {
    slot: 'treasure', kind: 'horn', name: 'Horn that waits its turn',
    about: (s) => `Won’t make a sound until they’re behind. Then, ${TIMES[s].toLowerCase()} at each event, a scrape breaks the lance.`,
    rows: (s) => [{ when: { score: 'behind' }, uses: s + 1, line: 'The horn has decided that it’s {name}’s turn.', rules: [{ kind: 'turn', lance: 'own', from: 'glance', to: 'shatter' }] }],
  },
  hat: {
    slot: 'treasure', kind: 'hat', name: 'Hat nobody will own up to',
    about: (s) => `Nobody can look at it and think. Being out-called matters ${by(s, 'a tenth', 'a fifth', 'nearly a third')} less.`,
    rows: (s) => [{ line: '{rival} saw that coming, but was looking at the hat.', rules: [{ kind: 'edge', lost: by(s, 0.9, 0.8, 0.7) }] }],
  },
  claw: {
    slot: 'treasure', kind: 'claw', name: 'Griffin’s claw',
    about: (s) => `Goes on the end of any lance. ${TIMES[s]} at each event, a lance that breaks in the last pass cracks their shield as well.`,
    rows: (s) => [{ when: { pass: 'late' }, uses: s + 1, line: 'That wasn’t a lance. That was a claw.', rules: [{ kind: 'turn', lance: 'own', from: 'shatter', to: 'crack' }] }],
  },
  crossed: {
    slot: 'shield', kind: 'curved', name: 'Shield under the X',
    about: () => 'A curved shield. It never cracks on the first pass. After that it’s only a shield.',
    rows: () => [{ when: { pass: 'first', shield: 'whole' }, line: 'The X held. It always does, the first time.', rules: [{ kind: 'turn', lance: 'rival', from: 'crack', to: 'shatter' }] }],
  },
  eggshell: {
    slot: 'shield', kind: 'small', name: 'Eggshell shield',
    about: (s) => `A small shield. ${TIMES[s]} at each event, while they’re ahead, a lance that should break on it slides off. Nobody wants to be the one who breaks it.`,
    rows: (s) => [{ when: { score: 'ahead', shield: 'whole' }, uses: s + 1, line: '{rival}’s lance slid right off the egg.', rules: [{ kind: 'turn', lance: 'rival', from: 'shatter', to: 'glance' }] }],
  },
};

export const isFind = (id: unknown): id is FindId => typeof id === 'string' && (FIND_IDS as readonly string[]).includes(id);
/** The odd rules of whatever a rider has with them: a shield's, and a treasure's. */
export const findEffects = ({ shield, treasure }: Kit = {}): Effect[] => [shield, treasure].flatMap((p) => {
  if (!p || !isFind(p.find)) return [];
  const { name, rows } = FINDS[p.find];
  return rows(p.step ?? 0).map((row, i) => ({ id: `find-${p.find}${i ? `-${i + 1}` : ''}`, name, ...row }));
});
