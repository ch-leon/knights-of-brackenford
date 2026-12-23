// src/knights/game/banner.ts — the house banner: a pattern, a badge and a motto to go with the colours. Every
// knight of the house rides under it. A house from before there were banners has none, and looks as it did.
import { BADGES, isBadge, isPattern, PATTERNS, type Arms } from '../../art/knights/arms';
import type { Figure } from '../../art/knights/roster';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

export interface Banner extends Arms { motto: string }
/** `raised` is null until the house has one. */
export interface BannerState { raised: Banner | null }

export const MOTTO_MOST = 36;
/** What a new house is offered. Anybody can write their own. */
export const MOTTOES = [
  'Mostly Upright', 'We Were Told There Would Be Pie', 'Never Knowingly on Time', 'Honour, Glory, Lunch', 'It Was Like That When We Got Here', 'Onward, After You',
  'Fear Us, Within Reason', 'The Horse Knows the Way', 'Brave Until Teatime', 'We Have Seen Worse', 'Falling With Style', 'Ask Us About the Goose',
  'Strong in the Arm', 'By Sword and by Spoon', 'Undefeated on Mondays', 'Sorry in Advance', 'Our Other Banner Is Nicer', 'Loud but Fair',
] as const;

/** One at random. `dice(n)` gives 0 to n - 1. */
export function rollBanner(dice: (sides: number) => number): Banner {
  return { pattern: PATTERNS[dice(PATTERNS.length)]!, badge: BADGES[dice(BADGES.length)]!, motto: MOTTOES[dice(MOTTOES.length)]! };
}

export const tidyMotto = (motto: string): string => motto.replace(/\s+/g, ' ').trim().slice(0, MOTTO_MOST).trim();
export const raise = (game: Game, { pattern, badge, motto }: Banner): Game => ({ ...game, banner: { raised: { pattern, badge, motto: tidyMotto(motto) } } });

// The same knight gives back the same figure, so a picture of them is only painted once.
const worn = new WeakMap<Figure['look'], { by: string; look: Figure['look'] }>();
/** Someone as they look under this banner: its badge and pattern, and their own hat and shield. */
export function wearing<F extends Figure>(who: F, arms: Arms | null): F {
  if (!arms) return who;
  const by = armsText(arms);
  let as = worn.get(who.look);
  if (as?.by !== by) worn.set(who.look, as = { by, look: { ...who.look, emblem: arms.badge, pattern: arms.pattern } });
  return { ...who, look: as.look };
}

/** For the title page, which has only a save's summary to go on. */
export const armsText = ({ pattern, badge }: Arms): string => `${pattern} ${badge}`;
export function armsFrom(text: string | undefined): Arms | null {
  const [pattern, badge] = typeof text === 'string' ? text.split(' ') : [];
  return isPattern(pattern) && isBadge(badge) ? { pattern, badge } : null;
}

export const banner: System<Game, 'banner'> = {
  id: 'banner',
  fresh: () => ({ raised: null }),
  check: (v) => {
    if (!isRecord(v) || v.raised === undefined) return 'not a banner';
    const b = v.raised;
    if (b === null) return null;
    return isRecord(b) ? firstProblem([isPattern(b.pattern), 'no such pattern'], [isBadge(b.badge), 'no such badge'], [typeof b.motto === 'string' && b.motto.length <= MOTTO_MOST, 'no motto']) : 'not a banner';
  },
  screens: [{ id: 'banner', label: 'Banner', place: 'inside', at: 'keep', load: () => import('../ui/screens/banner') }],
};
