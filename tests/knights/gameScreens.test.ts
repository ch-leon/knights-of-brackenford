// The house game's screens: comfortable on a phone, every one of them found, and the picks they make for you.
import { describe, expect, it } from 'vitest';
import { COMPETITION_IDS, COMPETITIONS } from '../../src/knights/tourney';
import { canEnter, enterCompetition, finish, leaveThemToIt, isOver, LINES, newGame, nextWeek, onThisWeek, SCREENS, playable, sportFor, whyNotEnter, type Game } from '../../src/knights/game';
import { GAME_CSS } from '../../src/knights/ui/gameStyle';
import { comfortProblems } from '../../src/knights/ui/rules';
import { OPENERS } from '../../src/knights/ui/screens/contest';
import { firstPick } from '../../src/knights/ui/screens/entry';
import { howItWent, howMany, list, shapeOf, whoFor } from '../../src/knights/ui/words';

const start = (seed = 7): Game => newGame({ seed, name: 'House Test', colours: 'lastlight-teal' });

describe('the look', () => {
  it('keeps the phone comfort rules', () => expect(comfortProblems(GAME_CSS)).toEqual([]));
  it('keeps every line of the steward short enough for the strip', () => {
    for (const line of Object.values(LINES)) expect(line.length, line).toBeLessThanOrEqual(90);
  });
});

describe('the list of screens', () => {
  it('has one of each, and a file behind every one', async () => {
    expect(new Set(SCREENS.map((s) => s.id)).size).toBe(SCREENS.length);
    for (const s of SCREENS) expect(typeof (await s.load()).open, s.id).toBe('function');
  }, 30_000);
  it('shows a new player nothing but the village', () => {
    expect(SCREENS.filter((s) => s.place === 'home' && s.when?.(start()) !== false)).toEqual([]);
  });
  it('has the knights, the calendar, the paper and the post from week 2', () => {
    const game = nextWeek(start());
    expect(SCREENS.filter((s) => s.place === 'home' && s.when?.(game) !== false).map((s) => s.id).sort()).toEqual(['calendar', 'crier', 'knights', 'letters']);
  });
});

describe('a competition on the calendar', () => {
  it('has a screen to play it on, and nothing else has', () => {
    for (const id of COMPETITION_IDS) expect(playable(id), id).toBe(sportFor(id) === 'joust' || OPENERS[sportFor(id)] !== undefined);
  });
});

describe('who is picked already', () => {
  it('is Torra for the goose', () => { const g = start(); expect(firstPick(g, onThisWeek(g)[0]!)).toEqual(['torra']); });
  it('can always be entered as they stand, for two seasons', () => {
    let game = start(12), entered = 0;
    for (let week = 0; week < 24; week++) {
      for (const offer of onThisWeek(game)) {
        if (!canEnter(game, offer)) continue;
        const ids = firstPick(game, offer);
        expect(whyNotEnter(game, offer, ids), COMPETITIONS[offer.competition].title).toBeNull();
        const into = enterCompetition(game, offer.id, ids);
        if (!into.ok) throw new Error(into.message);
        game = into.game; entered++;
        while (!isOver(game.competitions.running!)) game = leaveThemToIt(game);
        game = finish(game).game;
        const { finished } = game.competitions, done = finished[finished.length - 1]!;
        expect(howItWent(game, done)).toContain(done.finishes[0]!.for);
      }
      game = nextWeek(game);
    }
    expect(entered).toBeGreaterThan(12);
  });
});

describe('the words', () => {
  it('say what a competition is and who it is for', () => {
    expect(shapeOf('goose')).toBe('Single joust');
    expect(shapeOf('bridge')).toBe('Hold the bridge, 5 challengers');
    expect(shapeOf('pies')).toBe('Odd contest, 5 knights');
    expect(whoFor('goose')).toBeNull();
    expect(whoFor('garden')).toBe('Paladins, Clerics and Commanders only. Houses with 20 renown.');
    expect(howMany('neighbours')).toBe('Send 3 knights');
    expect(list(['a', 'b', 'c'])).toBe('a, b and c');
  });
});
