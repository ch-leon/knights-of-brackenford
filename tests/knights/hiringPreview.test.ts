import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LAST, tryoutAt, tryoutFrame, tryoutPose } from '../../src/art/knights/tryout';
import { newGame, wearing, type Desk, type Game } from '../../src/knights/game';
import { feeFor } from '../../src/knights/contracts';
import { makeRecruit, ORDERS } from '../../src/knights/people';
import { open } from '../../src/knights/ui/screens/hiring';
import { StubNode, stubDocument } from '../ui/stubDom';

vi.mock('../../src/knights/ui/faces', () => ({ face: () => new StubNode('span'), statIcon: () => new StubNode('span'), crowns: (n: number) => new StubNode('span', String(n)) }));
vi.mock('../../src/knights/joust/canvas', () => ({ toCanvas: () => new StubNode('canvas') }));

describe('the practice green', () => {
  it('gives each order a guard and finishes in one steady unarmed flourish', () => {
    for (const mode of ['foot', 'mounted'] as const) {
      const guards = new Set<string>();
      for (const order of ORDERS) {
        const r = makeRecruit(12, { order });
        const pose = (at: number) => tryoutPose(r, mode, tryoutAt(at));
        const { near, far } = pose(600);
        guards.add(JSON.stringify([near, far]));
        expect(pose(0).near).not.toEqual(near);
        expect(pose(1700).near).not.toEqual(near);
        expect(pose(1700)).toEqual(pose(60000));
        for (let frame = 0; frame <= LAST; frame++) expect(tryoutPose(r, mode, frame).held).toBe('none');
      }
      expect(guards.size).toBe(ORDERS.length);
    }
  });
  it('retains the coat, headgear, traits and house banner without issuing equipment', () => {
    const r = makeRecruit(12, { order: 'Archer' });
    const who = { ...r, traits: ['geese'], look: { ...r.look, face: { ...r.look.face, headgear: 'antlers' as const } } };
    const image = (one: typeof who) => tryoutFrame(one, 'emerald', 'mounted', LAST).data.join();
    const pixels = image(who);
    expect(pixels).not.toBe(image({ ...who, mount: { coat: who.mount.coat === 'grey' ? 'bay' : 'grey' } }));
    expect(pixels).not.toBe(image({ ...who, traits: [] }));
    expect(pixels).not.toBe(image(wearing(who, { badge: 'boot', pattern: 'halves' })));
    expect(pixels).not.toBe(tryoutFrame({ ...who, look: { ...who.look, face: { ...who.look.face, headgear: 'none' } } }, 'emerald', 'mounted', LAST).data.join());
    expect(who.look.armour).toBeUndefined();
  });
});

describe('the selected hiring card', () => {
  const queue = new Map<number, FrameRequestCallback>();
  let serial = 0, now = 0, pixels = '';
  function step(ms: number): void {
    now += ms;
    for (const [k, f] of [...queue]) if (queue.delete(k)) f(now);
  }
  beforeEach(() => {
    stubDocument(); queue.clear(); now = serial = 0; pixels = '';
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => { queue.set(++serial, f); return serial; });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => queue.delete(id));
    vi.spyOn(StubNode.prototype, 'getContext').mockReturnValue({
      createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: (image: ImageData) => { pixels = image.data.join(); },
    } as never);
  });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  function fixture(crowns = 9000) {
    const g = newGame({ name: 'House Finch', seed: 17, colours: 'emerald' });
    let game = { ...g, house: { ...g.house, crowns } };
    const set = vi.fn((next: Game) => { game = next; }), saveNow = vi.fn(() => true);
    const page = open({ game: () => game, set, saveNow, say: vi.fn() } as unknown as Desk<Game>), node = page.node as unknown as StubNode;
    const pick = (i: number) => node.querySelectorAll('.kh-pick')[i]!.click();
    const press = (text: string) => node.all().find((b) => b.tagName === 'BUTTON' && b.textContent.includes(text))!.click();
    return { game: () => game, set, saveNow, node, pick, press, close: page.close! };
  }

  it('changes immediately, keeps one canvas and cancels all work when dismissed', () => {
    const { game, set, saveNow, node, pick, close } = fixture();
    const before = JSON.stringify(game()), canvas = node.querySelector('.kh-sitting')!.children[1];
    expect(pixels).toBe(tryoutFrame(game().hiring.candidates[0]!.recruit, 'emerald', 'foot', 0).data.join());
    for (let i = 1; i <= 20; i++) {
      const at = i % 5, who = game().hiring.candidates[at]!.recruit;
      pick(at);
      expect(node.querySelector('.kh-sitting')!.children[1]).toBe(canvas);
      expect(pixels).toBe(tryoutFrame(who, 'emerald', 'foot', 0).data.join());
      expect(queue.size).toBe(1);
      step(400);
    }
    close(); expect(queue.size).toBe(0);
    expect(JSON.stringify(game())).toBe(before);
    expect(set).not.toHaveBeenCalled(); expect(saveNow).not.toHaveBeenCalled();
  });

  it('replays independently of contract changes and charges once on signing', () => {
    const { game, set, saveNow, node, press, close } = fixture(), r = game().hiring.candidates[0]!.recruit;
    press('Mount'); step(1900);
    const end = pixels;
    expect(end).toBe(tryoutFrame(r, 'emerald', 'mounted', LAST).data.join());
    press('3 seasons'); expect(queue.size).toBe(0);
    press('Replay'); expect(queue.size).toBe(1); step(2000);
    expect(pixels).toBe(end); expect(set).not.toHaveBeenCalled(); expect(saveNow).not.toHaveBeenCalled();
    const hire = node.querySelector('.kn-main')!;
    hire.click(); hire.click();
    expect(saveNow).toHaveBeenCalledTimes(1);
    expect(game().house.crowns).toBe(9000 - feeFor(r.fee, 3));
    expect(game().house.knights.filter((k) => k.id === r.id)).toHaveLength(1);
    expect(pixels).toBe(end);
    close();
  });

  it('offers labelled stills and retains the fee, wage and reason when blocked', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { node, game, press, saveNow, close } = fixture(0), r = game().hiring.candidates[0]!.recruit;
    expect(node.textContent).toContain('Your colours · Still'); expect(node.textContent).not.toContain('Replay');
    expect(node.textContent).toContain(`${r.fee} crowns now, ${r.wage} a week`);
    expect(node.textContent).toContain('you have 0');
    press('Mount'); press('Take on');
    expect(pixels).toBe(tryoutFrame(r, 'emerald', 'mounted', LAST).data.join());
    expect(queue.size).toBe(0); expect(saveNow).not.toHaveBeenCalled();
    close();
  });
});
