import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { figureKey, knightFrame, KNIGHTS, type Figure } from '../../src/art/knights';
import { withReaction } from '../../src/art/knights/reaction';
import { trudgeFrame } from '../../src/art/knights/village/trudge';
import { newGame, saveOf } from '../../src/knights/game';
import { openJoust, type FilmControls } from '../../src/knights/joust';
import { JoustScene } from '../../src/knights/joust/scene';
import { musterCall } from '../../src/knights/melee';
import { openMelee } from '../../src/knights/melee/screen';
import { MeleeScene } from '../../src/knights/melee/screen/scene';
import { makeRecruit } from '../../src/knights/people';
import { questFigures, storyFigure } from '../../src/knights/postcard/moments';
import { castFor } from '../../src/knights/ui/roadside';
import { matchFor } from '../../src/labs/knights/joust/state';
import { boutFromHash, musterFor } from '../../src/labs/knights/melee/state';
import { standing } from '../../src/labs/knights/villageCast';
import { ridePass } from '../../src/match/joust';
import { StubNode, stubDocument } from '../ui/stubDom';

describe('one expression per picture', () => {
  it('keeps ready, victory and defeat apart in the cache without changing the original', () => {
    for (const who of [KNIGHTS.pip, makeRecruit(42)]) {
      const saved = JSON.stringify(who), won = withReaction(who, 'victory'), lost = withReaction(won, 'defeat');
      expect(new Set([who, won, lost].map(figureKey)).size).toBe(3);
      expect(withReaction(lost, undefined)).toStrictEqual(who);
      expect(JSON.stringify(who)).toBe(saved);
    }
  });

  it('keeps the reaction visible even at the village scale, riding and trudging home', () => {
    const house = 'lastlight-teal';
    const riding = (knight: Figure) => standing(knightFrame({ knight, house, mode: 'mounted', state: 'walk', frame: 0 }), 'mounted').data.join();
    const walking = (knight: Figure) => standing(trudgeFrame(knight, house, 0, false, true), 'foot').data.join();
    for (const who of [KNIGHTS.pip, makeRecruit(42)]) {
      expect(riding(withReaction(who, 'victory')) === riding(who)).toBe(false);
      expect(walking(withReaction(who, 'defeat')) === walking(who)).toBe(false);
    }
  });

  it('uses this outing or story only, with no expression left on the roster or in a save', () => {
    const game = newGame({ seed: 2, name: 'House Test', colours: 'lastlight-teal' });
    const saved = JSON.stringify(saveOf(game)), party = game.house.knights.slice(0, 2), knights = party.map((k) => k.id);
    const story = { knightId: knights[0]!, line: '', headline: '', under: '' };
    for (const [mood, ending, kind, reaction] of [
      ['won', 'won', 'questWon', 'victory'], ['lost', 'lost', 'questLost', 'defeat'], ['out', 'away', 'joined', undefined],
    ] as const) {
      const road = castFor(game, { key: mood, party: { knights, mood, words: '', cargo: null } });
      expect(road.map((t) => t.figure.look.reaction)).toEqual([reaction, reaction]);
      expect(questFigures(game, party, ending).map((k) => k.look.reaction)).toEqual([reaction, reaction]);
      expect(storyFigure(game, { ...story, kind })!.look.reaction).toBe(reaction);
    }
    expect(JSON.stringify(saveOf(game))).toBe(saved);
  });
});

describe('the screen waits for a public result', () => {
  let next: FrameRequestCallback, now: number;
  beforeEach(() => {
    stubDocument();
    now = 0;
    const ctx = new Proxy({}, { get: (_t, k) => k === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => undefined });
    vi.spyOn(StubNode.prototype, 'getContext').mockReturnValue(ctx as never);
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.stubGlobal('Image', class {});
    vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => { next = f; return 1; });
    vi.stubGlobal('cancelAnimationFrame', () => {});
  });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('reveals both riders with the verdict, and restores both on replay and seek', () => {
    const dresses = vi.spyOn(JoustScene.prototype, 'dress');
    const joust = matchFor({ left: 'torra', right: 'bram', seed: 2 });
    const figures = { left: KNIGHTS.torra, right: makeRecruit(4) };
    let film!: FilmControls;
    const screen = openJoust(document.body, { joust, figures, onCall: (left, m) => ridePass(m, { left }), endings: [], inspect: (f) => { film = f; } });
    const root = screen.root as unknown as StubNode, face = () => root.querySelector('.jl-face')!.children[0]!;
    const ready = face(), cast = () => dresses.mock.lastCall![1];
    root.querySelector('[data-call="high"]')!.click();
    expect(screen.joust().verdict?.winner).toBe('left');
    film.seek(film.script!.contact);
    expect(cast()).toEqual(figures);
    expect(face()).toBe(ready);
    film.seek(film.script!.length);
    expect(cast().left.look.reaction).toBe('victory');
    expect(cast().right.look.reaction).toBe('defeat');
    const result = face();
    expect(result).not.toBe(ready);
    film.replay();
    expect(face()).not.toBe(result);
    expect(cast()).toEqual(figures);
    film.seek(film.script!.length);
    expect(cast().right.look.reaction).toBe('defeat');
    film.seek(0);
    expect(cast()).toEqual(figures);
    film.seek(film.script!.length);
    const other = { left: KNIGHTS.cael, right: KNIGHTS.osric };
    expect(screen.load(matchFor({ left: 'cael', right: 'osric', seed: 3 }), other)).toBe(true);
    for (let i = 0; i < 4; i++) next(now += 100);
    expect(cast()).toEqual(other);
    screen.close();
  });

  it('reacts by team, including fallen knights, and clears every face for a replay', () => {
    const dresses = vi.spyOn(MeleeScene.prototype, 'dress');
    const muster = musterFor(boutFromHash('', 12));
    const screen = openMelee(document.body, { muster, figures: KNIGHTS, onCall: (call, m) => musterCall(m, call), endings: [] });
    const press = (label: string) => (screen.root as unknown as StubNode).all().find((n) => n.tagName === 'BUTTON' && n.textContent === label)!.click();
    press('Sound the horn');
    while (screen.phase() !== 'after' && now < 100000) {
      expect(dresses.mock.lastCall![1]).toBe(KNIGHTS);
      next(now += 100);
    }
    expect(screen.phase()).toBe('after');
    const [fight, cast] = dresses.mock.lastCall!;
    for (const { who, side } of fight.men) expect(cast[who.id]!.look.reaction).toBe(side === fight.verdict!.winner ? 'victory' : 'defeat');
    press('Replay');
    expect(dresses.mock.lastCall![1]).toBe(KNIGHTS);
    screen.close();
  });
});
