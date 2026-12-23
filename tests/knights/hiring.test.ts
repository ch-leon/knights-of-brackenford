// Hiring in the house game: a board that keeps up with the house, one fee for one knight, and a save that holds it all.
import { describe, expect, it } from 'vitest';
import { afterHiring, CHECKS, gameFrom, OPENS, newGame, nextWeek, saveOf, SCREENS, takeOn, type Game } from '../../src/knights/game';
import { HOUSE, letGo, turnOf, wageBill, welcome } from '../../src/knights/house';
import { makeRecruit, openBoard, nextWeek as turnBoard } from '../../src/knights/people';
import { standing, staying } from '../../src/knights/ui/screens/hiring';

const start = (seed = 7): Game => newGame({ seed, name: 'House Test', colours: 'lastlight-teal' });
const rich = (g: Game, crowns = 5000): Game => ({ ...g, house: { ...g.house, crowns } });
const must = (done: ReturnType<typeof takeOn>): Game => { if (!done.ok) throw new Error(done.message); return done.game; };
const refused = (done: ReturnType<typeof takeOn>): string => { if (done.ok) throw new Error('Should have been refused'); return done.message; };

describe('taking somebody on', () => {
  it('takes the fee once, moves them in and takes them off the board', () => {
    const g = rich(start()), { recruit } = g.hiring.candidates[0]!, after = must(takeOn(g, recruit.id));
    expect(after.house.crowns).toBe(5000 - recruit.fee);
    expect(after.house.knights.map((k) => k.id)).toEqual([...g.house.knights.map((k) => k.id), recruit.id]);
    expect(after.hiring.candidates).toHaveLength(4);
    expect(wageBill(after.house)).toBe(afterHiring(g.house, recruit).bill.to);
    expect(refused(takeOn(after, recruit.id))).toContain('moved on');
    expect(nextWeek(after).hiring.candidates).toHaveLength(5);
  });
  it('says why not when the purse is short, wages are owed or the beds are full', () => {
    const g = rich(start()), { id } = g.hiring.candidates[0]!.recruit;
    expect(refused(takeOn(rich(g, 0), id))).toContain('you have 0');
    expect(refused(takeOn({ ...g, house: { ...g.house, owed: 10 } }, id))).toContain('owes wages');
    let full = g;
    while (full.house.knights.length < HOUSE.most) full = full.hiring.candidates.length ? must(takeOn(full, full.hiring.candidates[0]!.recruit.id)) : rich(nextWeek(full));
    if (!full.hiring.candidates.length) full = rich(nextWeek(full));
    expect(refused(takeOn(full, full.hiring.candidates[0]!.recruit.id))).toContain(`${HOUSE.most} beds`);
  });
  it('gives a promised knight the bed of one who is sent away', () => {
    let g = rich(start());
    while (g.house.knights.length < HOUSE.most) g = g.hiring.candidates.length ? must(takeOn(g, g.hiring.candidates[0]!.recruit.id)) : rich(nextWeek(g));
    const promised = makeRecruit(99, { tier: 'solid' });
    g = { ...g, house: welcome(g.house, promised) };
    expect(g.house.waiting).toHaveLength(1);
    const gone = letGo(g.house, 'aldous');
    if (!gone.ok) throw new Error(gone.message);
    const after = nextWeek({ ...g, house: gone.house });
    expect(after.house.waiting).toHaveLength(0);
    expect(after.house.knights.some((k) => k.id === promised.id)).toBe(true);
  });
  it('counts the weeks of wages left', () => {
    const { house } = start();
    expect(afterHiring({ ...house, crowns: 300 }, { fee: 100, wage: 100 - wageBill(house) })).toEqual({ bill: { from: wageBill(house), to: 100 }, weeks: 2 });
    expect(afterHiring({ ...house, crowns: 50 }, { fee: 100, wage: 10 }).weeks).toBe(0);
  });
});

describe('the board', () => {
  it('never offers a name the house already has, over two years', () => {
    let g = rich(start(3));
    for (let week = 0; week < 24; week++) {
      const own = [...g.house.knights, ...g.house.waiting].map((k) => k.name);
      for (const { recruit } of g.hiring.candidates) expect(own).not.toContain(recruit.name);
      if (g.house.knights.length < HOUSE.most) g = must(takeOn(g, g.hiring.candidates[week % 5]!.recruit.id));
      g = rich(nextWeek(g));
      expect(g.hiring.week).toBe(turnOf(g.house));
    }
  }, 30_000);
  it('sends away anybody whose name has just been taken, and is no different when nobody is known', () => {
    const board = openBoard(5), long = board.candidates.find((c) => c.weeksLeft > 1)!;
    expect(turnBoard(board).candidates).toContainEqual({ ...long, weeksLeft: long.weeksLeft - 1 });
    expect(turnBoard(board, [{ name: long.recruit.name }]).candidates.map((c) => c.recruit.name)).not.toContain(long.recruit.name);
  });
  it('comes back from a save the same, and starts afresh in a house from before there was one', () => {
    const g = nextWeek(start()), { sections } = JSON.parse(JSON.stringify(saveOf(g))) as ReturnType<typeof saveOf>;
    for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
    expect(gameFrom(sections)!.hiring).toEqual(g.hiring);
    const { hiring: _, ...older } = sections, fresh = gameFrom(older)!;
    expect(fresh.hiring.week).toBe(2);
    expect(fresh.hiring.candidates).toHaveLength(5);
  });
});

describe('the screen', () => {
  const weeksOn = (g: Game, n: number): Game => (n > 0 ? weeksOn(nextWeek(g), n - 1) : g);
  it(`opens from the barracks in week ${OPENS.hiring}, and not before`, () => {
    const def = SCREENS.find((s) => s.id === 'hiring')!, before = weeksOn(start(), OPENS.hiring - 2);
    expect(def.at).toBe('barracks');
    expect(def.when!(before)).toBe(false);
    expect(def.when!(nextWeek(before))).toBe(true);
  });
  it('puts them beside your own', () => {
    const { house } = start();
    expect(standing(house, { overall: 99 })).toContain('best');
    expect(standing(house, { overall: 1 })).toContain('Nobody here is worse');
    expect(staying({ weeksLeft: 1 })).toContain('end of this week');
    expect(staying({ weeksLeft: 2 })).toBe('Here for 1 more week after this one');
  });
});
