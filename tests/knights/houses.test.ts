// The seven rival houses in the save: the same people an older save knew, kept from then on, and an id that is
// a rider's own whichever house they are in.
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  asSeen, CHECKS, enterCompetition, finish, gameFrom, hatTalk, houseOfRider, isOver, leaveThemToIt, newGame, nextWeek, raceIn, ridersNow, riderIn, rivalBook, rivalsOf, saveOf, talkBefore, type Game,
} from '../../src/knights/game';
import { checkHouses, foundHouses, inSeason, type HousesState } from '../../src/knights/houses';
import { recordOf, RIVALS_TUNING, type RivalRecord } from '../../src/knights/rivals';
import { rivalHouses, type Offer, type Rival } from '../../src/knights/tourney';

const COLOURS = 'lastlight-teal', SEED = 11;
const start = (seed = SEED): Game => newGame({ seed, name: 'Brackenford', colours: COLOURS });
const json = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const sectionsOf = (game: Game): Record<string, unknown> => json(saveOf(game).sections);
const reopened = (game: Game): Game => {
  const sections = sectionsOf(game);
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
};
/** The same save as an older build wrote it, before the houses were in it. */
const older = (game: Game): Record<string, unknown> => { const { houses: _, ...rest } = sectionsOf(game); return rest; };
const sore = (more: Partial<RivalRecord> = {}): RivalRecord => ({ met: 5, won: 0, metNow: 5, wonNow: 0, heat: RIVALS_TUNING.levels[3], owed: true, settled: 0, last: { season: 1, week: 1 }, ...more });

const [ONE, TWO] = rivalHouses(SEED, 1, COLOURS), ANN = ONE!.riders[0]!, BOB = TWO!.riders[0]!;
/** Your Torra has Ann's hat, Ann has five wins over you, and points in the race. */
function storied(): Game {
  const g = start();
  return {
    ...g, rivals: { ...g.rivals, rivals: { [ANN.id]: sore() } }, circuit: { ...g.circuit, points: { [ANN.id]: 21 } },
    hats: { ...g.hats, taken: [{ owner: ANN.id, by: 'torra', hat: { headgear: 'pot', house: ANN.house, metal: 'steel' } }] },
  };
}
/** Ann and Bob change places, as a sale would do it. */
function swapped(game: Game): Game {
  const all = rivalsOf(game).flatMap((h) => h.riders), who = (r: Rival): Rival => (r.id === ANN.id ? all.find((o) => o.id === BOB.id)! : r.id === BOB.id ? all.find((o) => o.id === ANN.id)! : r);
  return { ...game, houses: { ...game.houses, houses: rivalsOf(game).map((h) => ({ ...h, riders: h.riders.map((r) => ({ ...who(r), house: h.house, style: h.style })) })) } };
}
/** Torra across the field from `id`, in a Matter of Honour. */
function facing(game: Game, id: string): Game {
  const offer: Offer = { id: 's1-w1-grudge', competition: 'grudge', season: 1, week: 1, seed: 97 };
  const done = enterCompetition({ ...game, competitions: { ...game.competitions, calendar: [offer] }, rivals: { ...game.rivals, rivals: { ...game.rivals.rivals, [id]: sore({ heat: RIVALS_TUNING.levels[3] + 5 }) } } }, offer.id, ['torra']);
  if (!done.ok) throw new Error(done.message);
  expect(done.game.competitions.running!.entrants[1]!.id).toBe(id);
  return done.game;
}

describe('the houses in the save', () => {
  it('are the ones an older save already knew, in whichever season it is opened', () => {
    for (const seed of [1, 2, 3]) for (const season of [1, 2, 6]) {
      const g = start(seed), old = gameFrom(older({ ...g, house: { ...g.house, season } }))!;
      expect(rivalsOf(old)).toEqual(rivalHouses(seed, season, COLOURS));
      expect(checkHouses(json(old.houses))).toBeNull();
    }
  });

  it('leave an older save its feuds, hats and race points, about the same people', () => {
    const now = storied(), old = gameFrom(older(now))!;
    expect(old).toEqual(now);
    const page = rivalBook(old).flatMap((h) => h.riders).find((r) => r.rider.id === ANN.id)!;
    expect(page).toMatchObject({ rider: { name: ANN.name, house: ANN.house }, feud: 3, record: { met: 5 } });
    expect(raceIn(old)[0]).toMatchObject({ id: ANN.id, name: ANN.name, points: 21 });
    expect(asSeen(old, old.house.knights.find((k) => k.id === 'torra')!).look.face?.headgear).toBe('pot');
  });

  it('get as much better each season as they always have, and come back the same from a save', () => {
    let g = start();
    for (let season = 2; season <= 3; season++) {
      for (let week = 1; week <= 12; week++) g = nextWeek(g);
      expect(g.houses.season).toBe(season); expect(rivalsOf(g)).toEqual(rivalHouses(SEED, season, COLOURS)); expect(reopened(g)).toEqual(g);
    }
    const s = foundHouses(SEED, 1, COLOURS);
    expect(inSeason(s, 9)).toEqual(foundHouses(SEED, 9, COLOURS)); expect(inSeason(s, 1)).toBe(s);
  });

  it('are kept, not worked out again: whoever is in the save is who turns up', () => {
    const g = start(), houses = { ...g.houses, houses: g.houses.houses.map((h) => ({ ...h, riders: h.riders.map((r) => ({ ...r, name: `New ${r.name}` })) })) };
    const changed = reopened({ ...g, houses });
    expect(ridersNow(changed).flatMap((h) => h.riders).every((r) => r.name.startsWith('New '))).toBe(true);
    const there = facing(changed, BOB.id); expect(riderIn(there, there.competitions.running!, BOB.id).name).toBe(`New ${BOB.name}`);
  });

  it('take up little room', () => expect(JSON.stringify(start().houses).length).toBeLessThan(40_000));

  it('are refused when something is missing, doubled or in the wrong place', () => {
    const good = json(start().houses), [h, other] = good.houses, [r] = h!.riders;
    const first = (change: object): HousesState => ({ ...good, houses: [{ ...h!, ...change }, ...good.houses.slice(1)] }), rider = (change: object): HousesState => first({ riders: [{ ...r!, ...change }, ...h!.riders.slice(1)] });
    expect(checkHouses(good)).toBeNull();
    for (const bad of [{ ...good, season: 0 }, { ...good, houses: good.houses.slice(1) }, { ...good, houses: [other, ...good.houses.slice(1)] }, first({ house: 'nobody' }), first({ style: 'cheese' }), first({ riders: [] }),
      rider({ stats: {} }), rider({ look: null }), rider({ house: other!.house }), rider({ id: other!.riders[0]!.id }), rider({ id: 'wanderer-0' })]) expect(checkHouses(bad)).not.toBeNull();
  });
});

describe('a rider who changes house', () => {
  const moved = swapped(storied());
  it('keeps their id, record and race points, and is found in the new one', () => {
    expect(reopened(moved)).toEqual(moved);
    expect(houseOfRider(storied(), ANN.id)).toBe(ONE!.house); expect(houseOfRider(moved, ANN.id)).toBe(TWO!.house);
    for (const nobody of ['torra', 'wanderer-0', 'stranger']) expect(houseOfRider(moved, nobody)).toBeNull();
    expect(recordOf(moved.rivals, ANN.id).met).toBe(5); expect(raceIn(moved)[0]).toMatchObject({ id: ANN.id, points: 21, house: TWO!.house });
    const book = rivalBook(moved);
    expect(book.find((h) => h.house === TWO!.house)).toMatchObject({ met: 5, feud: 3 }); expect(book.find((h) => h.house === ONE!.house)).toMatchObject({ met: 0, feud: 0 });
  });
  it('takes the quarrel over their hat along', () => {
    // Somebody who stayed behind has no claim on it any more, and Ann's new friends have.
    const stayed = ONE!.riders[1]!.id, friend = TWO!.riders[1]!.id;
    expect(hatTalk(facing(storied(), stayed))?.kind).toBe('theirs'); expect(hatTalk(facing(moved, stayed))?.kind).not.toBe('theirs');
    expect(hatTalk(facing(storied(), friend))?.kind).not.toBe('theirs'); expect(hatTalk(facing(moved, friend))?.kind).toBe('theirs');
  });
  it('rides, and is written about, for the new one', () => {
    let g = facing(moved, ANN.id);
    expect(g.competitions.running!.entrants[1]).toMatchObject({ house: TWO!.house, style: TWO!.style }); expect(talkBefore(g)).not.toBeNull();
    while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
    g = finish(g).game;
    expect(recordOf(g.rivals, ANN.id).met).toBe(6);
  });
});

it('nobody works out a house, or a rival, from an id', () => {
  const files = ['src/knights', 'src/labs/knights'].flatMap((dir) => readdirSync(resolve(dir), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).map((f) => `${dir}/${f}`));
  // The one place that deals riders gives them their ids.
  const found = files.filter((f) => f !== 'src/knights/tourney/field.ts' && /['"`/^]rival-/.test(readFileSync(resolve(f), 'utf8')));
  expect(files.length).toBeGreaterThan(200); expect(found).toEqual([]);
});
