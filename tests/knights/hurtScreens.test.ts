// The quest page as it is drawn: the weeks it says a party is hurt for are the weeks they are really away, and nobody Spent goes without a warning.
import { beforeEach, expect, it, vi } from 'vitest';
import { homeThisWeek, newGame, nextWeek, sendParty, type Desk, type Game } from '../../src/knights/game';
import { whereabouts } from '../../src/knights/house';
import { TOURNEY_TUNING } from '../../src/knights/tourney';
import { open } from '../../src/knights/ui/screens/quests';
import { StubNode, stubDocument } from '../ui/stubDom';

vi.mock('../../src/knights/ui/faces', () => ({ face: () => new StubNode('span'), crowns: (n: number) => new StubNode('span', String(n)) }));
vi.mock('../../src/knights/joust/canvas', () => ({ toCanvas: () => new StubNode('canvas') }));

beforeEach(() => { stubDocument(); });

function siege(seed: number, traits: Readonly<Record<string, readonly string[]>>, baths: boolean): Game {
  const g = newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
  return { ...g, keep: { ...g.keep, rooms: baths ? ['baths'] : [] }, house: { ...g.house, knights: g.house.knights.map((k) => ({ ...k, traits: [...(traits[k.id] ?? [])] })) },
    quests: { ...g.quests, offers: [{ id: 'q0', questId: 'siege', since: 1, lastWeek: 9 }] } };
}
/** The first seed where Torra and Aldous come home without it. */
function lost(traits: Readonly<Record<string, readonly string[]>>, baths: boolean): Game {
  for (let seed = 1; ; seed++) {
    const sent = sendParty(siege(seed, traits, baths), 'q0', ['torra', 'aldous']);
    if (!sent.ok) throw new Error(sent.message);
    let g = sent.game;
    while (!homeThisWeek(g).length) g = nextWeek(g);
    if (!homeThisWeek(g)[0]!.success) return g;
  }
}
const page = (g: Game): string => (open({ game: () => g, say: () => {} } as unknown as Desk<Game>).node as unknown as StubNode).textContent;
const away = (g: Game, id: string): number => { const w = whereabouts(g.house, id); return w.at === 'hurt' ? w.weeks : 0; };

const GLASS = { torra: ['glass-jaw'], aldous: ['glass-jaw'] };
it.each([['nobody special', {}, false], ['Glass Jaws', GLASS, false], ['one of each', { torra: ['glass-jaw'], aldous: ['thick-skull'] }, false], ['Glass Jaws and the baths', GLASS, true]] as const)('%s', (_, traits, baths) => {
  const g = lost(traits, baths), [torra, aldous] = [away(g, 'torra'), away(g, 'aldous')], words = (n: number): string => `${n} week${n === 1 ? '' : 's'}`;
  expect(torra).toBeGreaterThan(0);
  expect(page(g)).toContain(torra === aldous ? `Hurt for ${words(torra)}` : `Hurt: Torra for ${words(torra)}, Aldous for ${words(aldous)}`);
});

it('says that sending a Spent knight costs loyalty, and says nothing about anybody else', () => {
  const g = { ...siege(1, {}, false), legs: { tiredness: { torra: TOURNEY_TUNING.legs.from.spent } } }, node = open({ game: () => g, say: () => {} } as unknown as Desk<Game>).node as unknown as StubNode;
  const pick = (name: string): void => node.all().find((n) => n.tagName.toLowerCase() === 'button' && n.textContent.startsWith(name))!.click();
  pick('Cael'); expect(node.textContent).not.toContain('costs loyalty');
  pick('Torra'); expect(node.textContent).toContain('Torra is spent. Being sent out like this costs loyalty.');
});
