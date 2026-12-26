import type { Look } from './roster';

/** An expression for this picture only. Never write an outcome onto a knight's saved look. */
export function withReaction<T extends { look: Look }>(who: T, reaction: Look['reaction']): T {
  if (who.look.reaction === reaction) return who;
  const { reaction: _old, ...look } = who.look;
  return { ...who, look: reaction ? { ...look, reaction } : look };
}
