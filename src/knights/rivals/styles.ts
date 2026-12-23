// src/knights/rivals/styles.ts — how each rival house rides: seven habits, one a house, there to be learned.
//
// A habit only changes which calls a rider leans towards, through `lean` in src/match/joust/effects.ts. It
// never adds to a stat. The words never say what to do about it, because working that out is the game.
//
// Each style belongs to one of the seven lords and ladies who write the letters, and has the same id as they
// do. `dealStyles` deals them out with the same dice, so a house rides the way its letters talk.
import type { Call, Effect, JoustMatch, Side } from '../../match/joust';
import { branch } from '../people/roll';

export interface RidingStyle {
  name: string;
  /** What you hear once you have met the house a little. */
  rumour: string;
  /** What they do, said plainly, once you have met them often. It has to be true. */
  habit: string;
  /** The rules of it. `id` is added by `styleEffects`. */
  rows: readonly Pick<Effect, 'when' | 'rules'>[];
}

/** In the order of the lords and ladies in src/knights/neighbours/content.ts. Changing it changes who gets which. */
export const STYLE_IDS = ['soup', 'hedge', 'cows', 'noon', 'bills', 'moon', 'blunt'] as const;
export type StyleId = (typeof STYLE_IDS)[number];

export const STYLES: Readonly<Record<StyleId, RidingStyle>> = {
  soup: { name: 'Second Helpings',
    rumour: 'If they liked it the first time, they will be back with a bigger bowl.',
    habit: 'They tend to make the same call again.',
    rows: [{ rules: [{ kind: 'lean', to: 'again', times: 6 }] }] },
  hedge: { name: 'Borrowed Moves',
    rumour: 'They watch you very closely, and it is not admiration.',
    habit: 'They tend to copy the call you made last pass.',
    rows: [{ rules: [{ kind: 'lean', to: 'theirs', times: 6 }] }] },
  cows: { name: 'No Need to Rush',
    rumour: 'Their horses have been taught by cows.',
    habit: 'They hardly ever spur.',
    rows: [{ rules: [{ kind: 'lean', to: 'spur', times: 0.1 }] }] },
  noon: { name: 'Late Risers',
    rumour: 'Half asleep at the start. By the end, somebody has found the coffee.',
    habit: 'They tend to set the shield in the first pass, and to spur from the last pass on.',
    rows: [
      { when: { pass: 'first' }, rules: [{ kind: 'lean', to: 'brace', times: 5 }] },
      { when: { pass: 'late' }, rules: [{ kind: 'lean', to: 'spur', times: 6 }] },
    ] },
  bills: { name: 'By the Books',
    rumour: 'They look at the scoreboard more than they look at you.',
    habit: 'They tend to spur when level, set the shield when ahead, and aim high when behind.',
    rows: [
      { when: { score: 'level' }, rules: [{ kind: 'lean', to: 'spur', times: 5 }] },
      { when: { score: 'ahead' }, rules: [{ kind: 'lean', to: 'brace', times: 6 }] },
      { when: { score: 'behind' }, rules: [{ kind: 'lean', to: 'high', times: 6 }] },
    ] },
  moon: { name: 'Too Good to Be True',
    rumour: 'When something works, they assume it is a trap.',
    habit: 'They drop a call that has just worked, and stick with one that hasn\'t.',
    rows: [
      { when: { last: 'won' }, rules: [{ kind: 'lean', to: 'again', times: 0.05 }] },
      { when: { last: 'lost' }, rules: [{ kind: 'lean', to: 'again', times: 8 }] },
    ] },
  blunt: { name: 'Straight to Your Face',
    rumour: 'They will tell you exactly what they think, and where they are aiming it.',
    habit: 'They tend to aim high.',
    rows: [{ rules: [{ kind: 'lean', to: 'high', times: 8 }] }] },
};

/** Which style each of the seven houses has, in the order `rivalHouses` lists them. The same all career. */
export const dealStyles = (seed: number): StyleId[] => branch(seed, 'neighbours').shuffle(STYLE_IDS);

/** A style as the joust reads it. */
export const styleEffects = (id: StyleId | undefined): Effect[] => (id ? STYLES[id].rows.map((row, i) => ({ id: `style-${id}-${i}`, name: STYLES[id].name, line: STYLES[id].habit, ...row })) : []);

/** The call a style points to in the pass about to be ridden, or null when it has nothing to say. For bots and tests. */
export function expects(id: StyleId, m: JoustMatch, side: Side): Call | null {
  const last = m.passes[m.passes.length - 1], lead = m.score[side] - m.score[side === 'left' ? 'right' : 'left'];
  switch (id) {
    case 'soup': return last?.calls[side] ?? null;
    case 'hedge': return last?.calls[side === 'left' ? 'right' : 'left'] ?? null;
    case 'cows': return null;
    case 'noon': return !last ? 'brace' : m.passes.length >= 2 ? 'spur' : null;
    case 'bills': return lead > 0 ? 'brace' : lead < 0 ? 'high' : 'spur';
    case 'moon': return last?.edge && last.edge !== side ? last.calls[side] : null;
    case 'blunt': return 'high';
  }
}
