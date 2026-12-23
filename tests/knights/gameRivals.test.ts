// The rivals in the house game: noted as each competition is paid, saved with it, and turning up to a grudge.
import { describe, expect, it } from 'vitest';
import { CHECKS, chances, enterCompetition, finish, gameFrom, leaveThemToIt, isOver, newGame, nextWeek, saveOf, talkBefore, type Game } from '../../src/knights/game';
import { newLedger, recordOf, RIVALS_TUNING, type RivalLedger } from '../../src/knights/rivals';
import { rivalHouses, type Offer } from '../../src/knights/tourney';

const start = (seed: number): Game => newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
const saved = (game: Game): Game => {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
};
const sore = (id: string): RivalLedger => ({ ...newLedger(), rivals: { [id]: { met: 5, won: 0, metNow: 5, wonNow: 0, heat: RIVALS_TUNING.levels[3], owed: true, settled: 0, last: { season: 1, week: 1 } } } });
/** A game with a Matter of Honour on this week, and a sworn enemy to have it with. */
function grudge(seed: number): { game: Game; offer: Offer; id: string } {
  const game = start(seed), offer: Offer = { id: 's1-w1-grudge', competition: 'grudge', season: 1, week: 1, seed: seed * 97 };
  const id = rivalHouses(seed, 1, 'lastlight-teal')[seed % 7]!.riders[seed % 3]!.id;
  return { offer, id, game: { ...game, competitions: { ...game.competitions, calendar: [offer] }, rivals: sore(id) } };
}
const enter = (g: Game, offer: Offer): Game => { const done = enterCompetition(g, offer.id, ['torra']); if (!done.ok) throw new Error(done.message); return done.game; };

describe('rivals in the house game', () => {
  it('brings your sworn enemy to a Matter of Honour, with something to say, and pays for settling it', () => {
    let won = 0, lost = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const { game, offer, id } = grudge(seed), odds = chances(game, offer, ['torra'])!;
      expect(odds.win).toBeLessThan(1);
      let g = saved(enter(game, offer));
      expect(g.competitions.running!.entrants[1]!.id).toBe(id);
      expect(talkBefore(g)).toMatchObject({ feud: 3, renown: 14, record: 'Sixth time this season. You have won none of them.' });
      while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
      expect(talkBefore(g)).toBeNull();
      const done = finish(g), up = done.game.house.renown - g.house.renown;
      if (done.result.renown) {
        won++; expect(up).toBe(done.result.renown + 14); expect(done.news).toMatchObject([{ kind: 'settled', renown: 14 }]);
        expect(done.game.house.diary.lines.map((l) => l.text)).toContain(done.news[0]!.line); expect(recordOf(done.game.rivals, id).owed).toBe(false);
      } else { lost++; expect(up).toBe(0); expect(recordOf(done.game.rivals, id).owed).toBe(true); }
    }
    expect(won).toBeGreaterThan(3); expect(lost).toBeGreaterThan(3);
  });

  it('remembers a competition the week finished for you, comes back the same from a save, and turns the season', () => {
    const { game, offer, id } = grudge(3);
    let g = nextWeek(enter(game, offer));
    expect(recordOf(g.rivals, id).met).toBe(6); expect(saved(g)).toEqual(g);
    for (let week = 2; week <= 12; week++) g = nextWeek(g);
    expect(g.rivals).toMatchObject({ season: 2, noted: [] }); expect(recordOf(g.rivals, id)).toMatchObject({ met: 6, metNow: 0 });
    expect(talkBefore(g)).toBeNull();
  });

  it('refuses a smudged ledger', () => {
    const good = sore('rival-0-0'), one = good.rivals['rival-0-0']!;
    expect(CHECKS.rivals!(good)).toBeNull();
    for (const bad of [{ ...one, heat: -1 }, { ...one, owed: undefined }, { ...one, last: null }]) expect(CHECKS.rivals!({ ...good, rivals: { 'rival-0-0': bad } })).not.toBeNull();
  });
});
