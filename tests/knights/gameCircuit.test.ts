// The race to the Grand Tourney in the house game: moving on each week, saved, and deciding who may enter week 12.
import { describe, expect, it } from 'vitest';
import { CHECKS, canEnter, chances, enterCompetition, finish, gameFrom, isOver, leaveThemToIt, newGame, nextWeek, onThisWeek, raceIn, saveOf, whyNot, whyNotEnter, type Game } from '../../src/knights/game';
import { COMPETITION_NUMBERS, rating } from '../../src/knights/tourney';

const start = (seed: number): Game => newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
const saved = (game: Game): Game => {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
};
/** Send the best of whoever is free to everything they may enter. */
function playWeek(game: Game): Game {
  let g = game;
  for (const offer of onThisWeek(g)) {
    if (!canEnter(g, offer)) continue;
    const [fewest] = COMPETITION_NUMBERS[offer.competition].enter;
    const ids = g.house.knights.filter((k) => whyNot(g, offer, k.id) === null).sort((a, b) => rating(b) - rating(a)).slice(0, fewest).map((k) => k.id);
    const done = enterCompetition(g, offer.id, ids);
    if (!done.ok) continue;
    g = done.game;
    while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
    g = finish(g).game;
  }
  return g;
}
const toGrand = (seed: number, play: (g: Game) => Game): Game => { let g = start(seed); while (g.house.week < 12) g = nextWeek(play(g)); return g; };
const grandOf = (g: Game) => onThisWeek(g).find((o) => o.competition === 'grand')!;
/** The same game, with these points and no others. */
const pointed = (g: Game, points: Record<string, number>): Game => ({ ...g, circuit: { ...g.circuit, points } });
const rivalsOn = (g: Game, n: number): Record<string, number> => Object.fromEntries(raceIn(g).filter((r) => !r.yours).map((r) => [r.id, n]));
const news = (g: Game): string[] => g.house.lastWeek!.lines.filter((l) => l.what === 'news').map((l) => l.text);

describe('the race in the house game', () => {
  it('moves on every week, whether you ride or not, and comes back the same from a save', () => {
    let g = start(4);
    expect(raceIn(g)).toHaveLength(21 + g.house.knights.length);
    for (let week = 1; week < 12; week++) {
      const before = Object.values(g.circuit.points).reduce((a, b) => a + b, 0);
      g = nextWeek(week % 2 ? playWeek(g) : g);
      expect(Object.values(g.circuit.points).reduce((a, b) => a + b, 0)).toBeGreaterThan(before);
      expect(saved(g)).toEqual(g);
    }
    expect(g.house.knights.some((k) => (g.circuit.points[k.id] ?? 0) > 0)).toBe(true);
    g = nextWeek(g);
    expect(g.circuit).toEqual({ season: 2, points: {}, counted: [] });
  });

  it('scores what the week finished for you', () => {
    const g = start(9), done = enterCompetition(g, onThisWeek(g)[0]!.id, ['torra']);
    if (!done.ok) throw new Error(done.message);
    expect(nextWeek(done.game).circuit.points.torra).toBeGreaterThan(0);
  });

  it('lets in whoever earned it, and otherwise one local hero', () => {
    const g = toGrand(2, (x) => x), offer = grandOf(g), rich = { ...g, house: { ...g.house, crowns: 900 } };
    expect(raceIn(g).some((r) => r.yours && r.through)).toBe(false);
    expect(news(g).join()).toMatch(/local hero/);
    const [a, b] = g.house.knights.map((k) => k.id) as [string, string];
    expect(canEnter(rich, offer)).toBe(true); expect(whyNotEnter(rich, offer, [a])).toBeNull();
    expect(whyNotEnter(rich, offer, [a, b])).toMatch(/one place/);
    expect(chances(rich, offer, [a])!.win).toBeLessThan(0.9);

    const earned = pointed(rich, { ...rivalsOn(g, 5), [a]: 50 });
    expect(whyNot(earned, offer, a)).toBeNull(); expect(whyNot(earned, offer, b)).toMatch(/in the race/);
    const done = enterCompetition(earned, offer.id, [a]);
    expect(done.ok && done.game.competitions.running!.entrants.filter((e) => e.id.startsWith('wanderer'))).toHaveLength(1);
    const hurt = { ...earned, house: { ...earned.house, hurt: { [a]: 99 } } };
    expect(whyNot(hurt, offer, b)).toBeNull();
  });

  it('is won by somebody, and you hear about it', () => {
    const g = nextWeek(toGrand(3, (x) => x));
    expect(news(g).filter((t) => /won the Grand Tourney/.test(t))).toHaveLength(1);
  });

  it('refuses a smudged table', () => {
    const { circuit } = start(1);
    expect(CHECKS.circuit!(circuit)).toBeNull();
    for (const bad of [{ ...circuit, points: { a: -1 } }, { ...circuit, points: { a: '3' } }, { ...circuit, counted: [1] }]) expect(CHECKS.circuit!(bad)).not.toBeNull();
  });

  it('is in reach of a new house that turns up, but not handed to it', { timeout: 30_000 }, () => {
    const seasons = Array.from({ length: 24 }, (_, i) => toGrand(i + 1, playWeek)), through = seasons.filter((g) => raceIn(g).some((r) => r.yours && r.through)).length;
    if (process.env['RACE_SURVEY']) console.log(`a new house earns a place in ${through} of ${seasons.length}; news: ${seasons.map((g) => news(g).slice(-1)[0]).slice(0, 4).join(' | ')}`);
    expect(through).toBeGreaterThan(4); expect(through).toBeLessThan(24);
  });
});
