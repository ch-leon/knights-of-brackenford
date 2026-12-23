// The liege in the house game: when he turns up, what his decree does to a competition, and his part of the save.
import { describe, expect, it } from 'vitest';
import {
  answerLiege, canEnter, chances, CHECKS, decreeNow, enterCompetition, feeFor, finish, gameFrom, isOver, leaveThemToIt, mustAnswer, newGame, nextWeek, onThisWeek, prizesFor, saveOf, seatsFor, SCREENS, whyNotEnter, type Game,
} from '../../src/knights/game';
import { checkLiege, DECREES, FAVOUR, startLiege, type Answer, type DecreeId } from '../../src/knights/liege';
import { COMPETITION_NUMBERS } from '../../src/knights/tourney';
import { comfortProblems } from '../../src/knights/ui/rules';
import { LIEGE_CSS } from '../../src/knights/ui/screens/liege';

const start = (seed = 7): Game => newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
const weeks = (g: Game, n: number): Game => (n ? weeks(nextWeek(g), n - 1) : g);
/** A new house in week 1 with this decree already answered. */
function under(id: DecreeId, answer: Answer = 'obey', seed = 7): Game {
  const g = start(seed), said = answerLiege({ ...g, liege: { ...g.liege, decree: { ...g.liege.decree, id, from: 1, visitChance: 0 } } }, answer);
  if (!said.ok) throw new Error(said.message);
  return said.game;
}
const ride = (g: Game): ReturnType<typeof finish> => {
  const entered = enterCompetition(g, onThisWeek(g)[0]!.id, ['torra']);
  if (!entered.ok) throw new Error(entered.message);
  let at = entered.game;
  while (!isOver(at.competitions.running!)) at = leaveThemToIt(at);
  return finish(at);
};

describe('the first decree', () => {
  it('waits until a new house has had its first tourney', () => {
    let g = start();
    const screen = SCREENS.find((s) => s.id === 'liege')!;
    for (let week = 1; week < FAVOUR.firstWeek; week++) {
      expect(decreeNow(g)).toBeNull(); expect(mustAnswer(g)).toBe(false); expect(screen.post!(g)).toBeNull(); expect(answerLiege(g, 'obey').ok).toBe(false);
      g = nextWeek(g);
    }
    expect(mustAnswer(g)).toBe(true); expect(screen.post!(g)).toEqual({ from: 'Your liege', note: DECREES[decreeNow(g)!.id].title, waiting: true });
    expect(g.house.lastWeek!.lines.filter((l) => l.text.includes(DECREES[decreeNow(g)!.id].law))).toHaveLength(1);
    expect(nextWeek(g).liege.decree.answer).toBe('ignore');
  });
  it('is never followed by a visit before it was read out', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const { visited } = weeks(start(seed), 11).liege.decree;
      if (visited !== null) expect(visited).toBeGreaterThan(FAVOUR.firstWeek);
    }
  });
  it('comes on the first morning of every later season', () => {
    const g = weeks(start(), 12);
    expect(g.house).toMatchObject({ season: 2, week: 1 }); expect(mustAnswer(g)).toBe(true); expect(g.liege.past).toHaveLength(1);
  });
});

describe('a decree in a competition', () => {
  it('changes the fee you are shown, the fee you pay and the odds you are given', () => {
    const plain = under('geese', 'ignore'), g = under('geese'), offer = onThisWeek(g)[0]!, { fee } = COMPETITION_NUMBERS[offer.competition];
    expect([feeFor(plain, offer), feeFor(g, offer)]).toEqual([fee, fee + 10]);
    const entered = enterCompetition(g, offer.id, ['torra']);
    expect(entered.ok && entered.game.house.crowns).toBe(400 - fee - 10);
    expect(chances(g, offer, ['torra'])!.crowns).toBeCloseTo(chances(plain, offer, ['torra'])!.crowns - 10);
    const poor = { ...g, house: { ...g.house, crowns: fee + 9 } };
    expect(canEnter(poor, offer)).toBe(false); expect(whyNotEnter(poor, offer, ['torra'])).toMatch(/decree/);
  });
  it('pays what the odds were worked out from', () => {
    let paid = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const full = ride(under('modesty', 'ignore', seed)), less = ride(under('modesty', 'obey', seed));
      expect(less.result.crowns).toBe(Math.round(full.result.crowns * 0.8)); expect(less.game.competitions.finished[0]!.crowns).toBe(less.result.crowns);
      paid += full.result.crowns;
    }
    expect(paid).toBeGreaterThan(0);
  });
  it('shows the prizes and the places as they will be', () => {
    const at = (id: DecreeId, competition: 'quarterday' | 'neighbours'): [Game, ReturnType<typeof onThisWeek>[number]] => { const g = under(id); return [g, { ...onThisWeek(g)[0]!, competition }]; };
    const { prizes, enter } = COMPETITION_NUMBERS.quarterday;
    expect(prizesFor(...at('modesty', 'quarterday')).map((p) => p.crowns)).toEqual(prizes.map((p) => Math.round(p.crowns * 0.8)));
    expect(seatsFor(...at('hats', 'quarterday'))).toEqual(enter); expect(seatsFor(...at('solo', 'quarterday'))).toEqual([1, 1]);
    expect(seatsFor(...at('solo', 'neighbours'))).toEqual(COMPETITION_NUMBERS.neighbours.enter);
  });
  it('closes team events under the Law of One', () => {
    const g = under('solo'), team = { ...onThisWeek(g)[0]!, competition: 'neighbours' as const, id: 'team' };
    expect(canEnter(g, team)).toBe(false); expect(canEnter(under('solo', 'ignore'), team)).toBe(true);
    expect(whyNotEnter(g, team, ['torra', 'cael', 'aldous'])).toMatch(/team/);
  });
});

describe('his part of the save', () => {
  it('comes back the same at any point', () => {
    for (const g of [start(), under('hats'), weeks(under('umbrella'), 14)]) {
      const { sections } = JSON.parse(JSON.stringify(saveOf(g))) as ReturnType<typeof saveOf>;
      expect(CHECKS['liege']!(sections.liege)).toBeNull(); expect(gameFrom(sections)).toEqual(g);
    }
  });
  it('gives a house that was going before he turned up a decree there and then', () => {
    const { liege: _, ...older } = saveOf(weeks(start(), FAVOUR.firstWeek)).sections, g = gameFrom(older)!;
    expect(g.house.week).toBe(FAVOUR.firstWeek + 1); expect(mustAnswer(g)).toBe(true); expect(g.liege.favour).toBe(FAVOUR.start);
  });
  it('is refused when it makes no sense', () => {
    const good = startLiege({ seed: 1, season: 1, week: 1 });
    expect(checkLiege(good)).toBeNull();
    for (const bad of [{ ...good, favour: 101 }, { ...good, favour: '50' }, { ...good, past: null }, { ...good, decree: { ...good.decree, id: 'toString' } }, { ...good, decree: { ...good.decree, answer: 'maybe' } }]) expect(checkLiege(bad)).not.toBeNull();
  });
});

it('the screen is comfortable on a phone', () => { expect(comfortProblems(LIEGE_CSS)).toEqual([]); });
