// src/knights/families/words.ts — what the game says about any family. What one family says for itself is in content.ts.
import { PLOT_NAMES, type PlotGround, type PlotId } from '../land';
import type { Family } from './types';

/** To start a sentence with. */
const up = (text: string): string => text[0]!.toUpperCase() + text.slice(1);
/** "has" for one person and "have" for a family. */
const has = (f: Family): string => (f.one ? 'has' : 'have');
const GROUND: Readonly<Record<PlotGround | 'any', string>> = { soil: 'good soil', grazing: 'grazing', timber: 'timber', any: 'any ground at all' };
/** "Hobb’s Acre", but "the Long Rows". */
const plot = (id: PlotId): string => PLOT_NAMES[id].replace(/^The /, 'the ');

export const FAMILY_WORDS = {
  up,
  ground: (g: PlotGround | 'any'): string => GROUND[g],
  // At court.
  work: { say: 'There\u2019s work until the season ends, and a dry barn.', more: 'They work, sleep in the barn, and ask for land when the season ends' },
  away: 'I\u2019m sorry. There\u2019s nothing for you here.',
  shelter: { say: 'Come in out of the snow. There\u2019s a fire in the barn.', more: 'They stay in the barn, and ask again when the season ends' },
  plot: (id: PlotId): string => `${up(plot(id))} is yours.`,
  plotMore: (id: PlotId, ground: PlotGround): string => `They live on ${plot(id)}, ${GROUND[ground]}, from this week`,
  wait: (g: PlotGround | 'any', none: boolean): string => (none ? (g === 'any' ? 'I\u2019ve no land free. Give me another season.' : `I\u2019ve no ${GROUND[g]} free. Give me another season.`) : 'Not yet. Work another season for me.'),
  waitMore: 'They go back to the barn, and ask again when there is land',
  waited: (f: Family): string => `${up(f.name)} ${f.one ? 'goes' : 'go'} back to the barn. It\u2019s a good barn. Nobody ever dreamed of a barn, though.`,
  noPlot: 'There\u2019s no land for you here.',
  goesTo: (lord: string | null): string => (lord ? `They leave, and ${lord} takes them in` : 'They leave, and nobody else has offered'),
  minds: (badly: readonly Family[], gladly: readonly Family[]): string[] => [...badly.map((f) => `${f.name} will mind`), ...gladly.map((f) => `${f.name} will be glad`)].map(up),
  never: (f: Family, lord: string | null): string => `${f.name} will leave${lord ? ` for ${lord}\u2019s` : ', and nobody else has offered'}.`,
  moved: (f: Family, id: PlotId): string => `By supper there is a frame up on ${plot(id)}, and somebody is arguing about where the door goes. ${up(f.name)} ${has(f)} a home.`,
  // In the week's news.
  came: (f: Family): string => `${up(f.name)} ${has(f)} come to work on your land, and ${f.one ? 'is' : 'are'} sleeping in the barn.`,
  settled: (f: Family, id: PlotId): string => `${up(f.name)} ${has(f)} settled on ${plot(id)}.`,
  left: (f: Family, lord: string | null): string => (lord ? `${up(f.name)} ${has(f)} gone to ${lord}\u2019s.` : `${up(f.name)} ${has(f)} gone down the south road.`),
  landLost: (f: Family): string => `${up(f.name)} ${has(f)} lost the land under ${f.one ? 'their' : 'their'} cottage, and ${f.one ? 'is' : 'are'} back in the barn.`,
  // In the village.
  lives: (id: PlotId): string => `Lives on ${plot(id)}`,
  building: (id: PlotId): string => `Building on ${plot(id)}`,
  barn: 'Works for you, and sleeps in the barn',
  atCourt: 'Waiting at court',
  suits: 'Would suit',
  noOne: 'Nobody has asked for land like this yet.',
  empty: 'Nobody lives here yet.',
  give: (f: Family): string => `Give it to ${f.name}`,
  asksLater: (f: Family): string => `${up(f.name)}, when the season ends`,
  asksNow: (f: Family): string => up(f.name),
  noFriend: 'Nobody yet', noFoe: 'Nobody. They\u2019ve had enough of that',
} as const;
