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
  /** A plot, in the middle of a sentence. */
  on: plot,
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
  // What they want, what they fall out over, and asking for a friend to come home.
  noAnswer: (names: readonly string[]): string => `${up(names.join(' and '))} will take it as a no.`,
  home: {
    says: (g: Family): string => `${up(g.name)} ${has(g)} written to us. It says they\u2019re very happy there. It says so four times, and somebody else has read it first. Could they come home?`,
    pay: 'Fetch them. I\u2019ll pay whatever is asked.',
    payThen: (g: Family): string => `It costs more to get ${g.name} back than it would have to keep them. They sleep in the barn, in the same corner, and nobody mentions it.`,
    night: (k: string): string => `${k} can go and get them. After dark.`,
    nightTitle: 'Fetching somebody home after dark',
    nightThen: (g: Family, k: string): string => `${k} is back before dawn with ${g.name}, a cart, and one chicken that nobody can account for. A letter about the chicken arrives by noon.`,
    more: 'They start again, in the barn',
    no: 'They have a home. It isn\u2019t here.',
    noThen: (f: Family, g: Family): string => `${up(f.name)} ${f.one ? 'says' : 'say'} that\u2019s what the letter will have to say, then. ${up(g.name)} won\u2019t be told who decided it. They will guess.`,
    never: (f: Family): string => `${up(f.name)} wrote back without you. It was a short letter.`,
  },
  back: (f: Family): string => `${up(f.name)} ${has(f)} come home, and ${f.one ? 'is' : 'are'} sleeping in the barn.`,
  // In the week's news.
  came: (f: Family): string => `${up(f.name)} ${has(f)} come to work on your land, and ${f.one ? 'is' : 'are'} sleeping in the barn.`,
  settled: (f: Family, id: PlotId): string => `${up(f.name)} ${has(f)} settled on ${plot(id)}.`,
  left: (f: Family, lord: string | null): string => (lord ? `${up(f.name)} ${has(f)} gone to ${lord}\u2019s.` : `${up(f.name)} ${has(f)} gone down the south road.`),
  unhappy: (f: Family, lord: string | null): string => `${up(f.name)} ${has(f)} had enough, and packed. ${lord ? `${lord} has given ${f.one ? 'them' : 'them all'} a roof.` : 'Nobody saw which way they went.'}`,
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
