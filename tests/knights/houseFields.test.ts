// The house game rides each competition on its own field (src/knights/ui/screens/contest.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enterCompetition, newGame, nextWeek, onThisWeek, type Desk, type Game } from '../../src/knights/game';
import { openJoust, type JoustScreenOptions } from '../../src/knights/joust';
import { firstPick } from '../../src/knights/ui/screens/entry';
import { open } from '../../src/knights/ui/screens/contest';
import { StubNode, stubDocument } from '../ui/stubDom';

vi.mock('../../src/knights/joust', async (original) => ({ ...await original<object>(), openJoust: vi.fn(() => ({ close: () => {} })) }));
vi.mock('../../src/knights/ui/faces', () => ({ face: () => document.createElement('i'), crowns: () => document.createElement('i') }));
vi.mock('../../src/knights/ui/settings', () => ({ houseAudio: () => undefined, wordyTells: () => false }));

beforeEach(() => { stubDocument(); vi.mocked(openJoust).mockClear(); });
afterEach(() => vi.unstubAllGlobals());

/** Enter the first thing on this week and open it, as the game does. */
function opened(game: Game): StubNode {
  const offer = onThisWeek(game)[0]!, into = enterCompetition(game, offer.id, firstPick(game, offer));
  if (!into.ok) throw new Error(into.message);
  let now = into.game;
  const desk = { game: () => now, set: (g: Game) => { now = g; }, keep: (g: Game) => { now = g; }, saveNow: () => true, tell: () => {}, home: () => {} } as unknown as Desk<Game>;
  return open(desk).node as unknown as StubNode;
}
const asked = (): JoustScreenOptions => vi.mocked(openJoust).mock.calls[0]![1];

describe('a joust in the house game', () => {
  const start = newGame({ seed: 7, name: 'House Test', colours: 'lastlight-teal' });
  it('goes straight to the goose\'s field in week 1', () => { opened(start); expect(asked().field).toBe('goose'); });
  it('rides the Pig Fair in the mud, from the bracket', () => {
    const node = opened(nextWeek(start));
    expect(openJoust).not.toHaveBeenCalled();
    node.all().find((n) => n.tagName === 'BUTTON' && n.textContent.startsWith('Ride'))!.click();
    expect(asked().field).toBe('pigfair');
  });
});
