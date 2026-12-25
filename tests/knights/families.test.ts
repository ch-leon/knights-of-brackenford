// tests/knights/families.test.ts — the families on your land: that each fits a phone, who comes, who gets a home, and that
// everybody can walk where they mean to go.
import { describe, expect, it } from 'vitest';
import { BARN, cartloadArt, cottageArt, cropTile, frameArt, barnArt, HOMESTEADS, HOUSE_IDS, isHome, isTilled, isTrodden, livery, plotAt, plotDecor, PLOT_IDS, PLOTS, SEASONS, VILLAGE_ROADS, villagerArt, VILLAGER_ACTS, VILLAGER_CLIPS, yardArt, YARD_IDS } from '../../src/art/knights';
import { FAMILIES, FAMILIES_TUNING, FAMILY_IDS, FAMILY_WORDS, type FamilyId } from '../../src/knights/families';
import { answerAtCourt, CHECKS, familyOn, freePlots, gameFrom, hasEarned, homeOf, minds, newGame, priceOf, nextWeek, plotsFor, saveOf, sceneAt, settle, settlerIn, suits, waitingAtCourt, wantsLand, wouldTake, type Game } from '../../src/knights/game';
import { comesForWork, takeOnFamily, turnAway } from '../../src/knights/game/families';
import { turnOf } from '../../src/knights/house';
import { involving, tell } from '../../src/knights/memory';
import { Daily } from '../../src/knights/ui/daily';
import { footprint } from '../../src/knights/village';
import { play, PLANS } from './gameBots';

const start = (seed = 1): Game => newGame({ seed, name: 'Hill', colours: 'emerald' });
const weeks = (g: Game, n: number): Game => { for (let i = 0; i < n; i++) g = nextWeek(g); return g; };
const ready = weeks(start(), 7);
const again = (g: Game): Game => gameFrom(JSON.parse(JSON.stringify(saveOf(g).sections)) as Record<string, unknown>)!;

describe('each family', () => {
  it('has words that fit a phone, and somebody to be', () => {
    for (const id of FAMILY_IDS) {
      const f = FAMILIES[id];
      for (const says of [f.asks, f.settles]) expect(says.length, says).toBeLessThanOrEqual(190);
      for (const line of [f.stays, f.goes, f.heard, f.from]) { expect(line.length, line).toBeLessThanOrEqual(190); expect(line, id).toMatch(/[.!?]$/); }
      for (const line of [f.role, f.head]) expect(line.length, line).toBeLessThanOrEqual(34);
      for (const line of [f.brings, f.wants]) expect(line.length, line).toBeLessThanOrEqual(80);
      expect(f.souls.length, id).toBeGreaterThan(0); expect(f.souls.length, id).toBeLessThanOrEqual(5);
      for (const s of f.souls) { expect(s.says.length, s.says).toBeLessThanOrEqual(140); expect(s.job.length, s.job).toBeLessThanOrEqual(60); }
      expect(f.friend).not.toBe(id); expect(f.foe).not.toBe(id);
      expect(FAMILY_WORDS.give(f).length, id).toBeLessThanOrEqual(34);
    }
  });
  it('has a name, a face, a door and a yard nobody else has', () => {
    const all = FAMILY_IDS.map((id) => FAMILIES[id]);
    expect(new Set(all.map((f) => f.head)).size).toBe(all.length); expect(new Set(all.map((f) => JSON.stringify(f.face))).size).toBe(all.length);
    expect(new Set(all.map((f) => f.home.yard)).size).toBe(all.length); expect(new Set(all.map((f) => `${f.home.shape}/${f.home.door}`)).size).toBe(all.length);
    const names = all.flatMap((f) => f.souls.map((s) => s.name)); expect(new Set(names).size).toBe(names.length);
  });
});

describe('who comes', () => {
  it('starts with Hobb, on his own acre', () => {
    expect(start().families).toEqual({ here: [{ id: 'hobb', since: 1, plot: 'hobb', settled: 1 }], gone: [] });
    expect(familyOn(start(), 'hobb')).toBe('hobb');
  });
  it('has somebody at the gate as soon as the court opens, and never more than two a season', () => {
    const { aSeason } = FAMILIES_TUNING;
    for (let seed = 1; seed <= 12; seed++) {
      let g = start(seed); const came = new Map<number, Set<string>>();
      for (let i = 0; i < 40; i++, g = nextWeek(g)) {
        if (turnOf(g.house) === 8) expect(waitingAtCourt(g).some((v) => v.matter === 'askWork') || comesForWork(g) !== null, `seed ${seed}`).toBe(true);
        for (const v of waitingAtCourt(g)) if (v.matter === 'askWork' || v.matter === 'askShelter') { const s = Math.ceil(v.since / 12); came.set(s, (came.get(s) ?? new Set()).add(v.who)); }
      }
      for (const who of came.values()) expect(who.size).toBeLessThanOrEqual(aSeason);
    }
  });
  it('is somebody else for a player who did something else', () => {
    // The same four starts, played two ways. They part over what they build, enter and answer.
    const met = (seed: number, plan: keyof typeof PLANS): string => { const { here, gone } = play(seed, 2, PLANS[plan]).game.families; return [...here, ...gone].map((s) => s.id).sort().join(); };
    for (const seed of [1, 2, 3, 4]) expect(met(seed, 'sensible'), `seed ${seed}`).not.toBe(met(seed, 'plain'));
  }, 60_000);
});

describe('what you tell them', () => {
  const on = (id: FamilyId, g = ready): Game => takeOnFamily(g, id);
  it('gives work until the season ends, and only then land', () => {
    const g = on('tull'), s = settlerIn(g, 'tull')!;
    expect(homeOf(g, 'tull')).toBeNull(); expect(hasEarned(g, s)).toBe(false);
    const next = weeks(g, 5); expect(turnOf(next.house)).toBe(13);
    expect(wantsLand(next).map((w) => w.id)).toContain('tull');
    expect(waitingAtCourt(next).some((v) => v.matter === 'askPlot' && v.who === 'tull')).toBe(true);
  });
  it('settles them only on land that is yours, free, and suits them', () => {
    const g = on('harrow');
    expect(plotsFor(g, 'harrow')).toEqual(freePlots(g).filter((p) => suits('harrow', p)));
    expect(settle(g, 'harrow', 'hobb')).toBe(g); expect(settle(g, 'harrow', 'crooked')).toBe(g); expect(settle(g, 'harrow', 'low')).toBe(g);
    const home = settle(g, 'harrow', 'damp');
    expect(homeOf(home, 'harrow')).toBe('damp'); expect(freePlots(home)).not.toContain('damp'); expect(settle(home, 'harrow', 'damp')).toBe(home);
  });
  it('sends whoever you turn away to a rival, who never comes back, and you hear about it', () => {
    const to = wouldTake(ready, 'tull')!, g = turnAway(ready, 'tull', 'refused');
    expect(HOUSE_IDS).toContain(to.house); expect(g.families.gone).toMatchObject([{ id: 'tull', to: to.house, why: 'refused' }]);
    expect(takeOnFamily(g, 'tull')).toBe(g);
    const later = weeks(g, FAMILIES_TUNING.hear + 1), books = JSON.stringify(later.house);
    expect(books).toContain(JSON.stringify(FAMILIES.tull.heard).slice(1, -1));
  });
  it('is felt by whoever lives here and likes them, or can\u2019t stand them, and the button says so', () => {
    const g = on('mossop', on('cole', on('tull'))), told = (o: Game, id: FamilyId): string[] => involving(o.memory, { person: id }).map((f) => tell(o.memory, f, o.house.colours, id));
    expect(minds(g, 'tull')).toEqual({ badly: ['cole'], gladly: ['mossop'] }); expect(minds(g, 'rook')).toEqual({ badly: [], gladly: [] });
    const turn = turnOf(g.house), visit = { matter: 'askPlot', who: 'tull', about: [], since: turn, until: turn } as const, asked: Game = { ...g, court: { ...g.court, waiting: [visit] } }, { answers } = sceneAt(asked, visit), no = answers.length - 1;
    expect(priceOf(asked, answers[no]!).does.join('. ')).toContain('The Coles will mind. The Mossops will be glad');
    const done = answerAtCourt(asked, visit, no); if (!done.ok) throw new Error(done.message);
    expect(told(done.game, 'cole')).toEqual([expect.stringContaining('You let the Tulls go, and the Coles liked them.')]);
    expect(told(done.game, 'mossop')).toEqual([expect.stringContaining('You let the Tulls go, and the Mossops never could stand them.')]);
    expect(CHECKS.memory!(done.game.memory)).toBeNull();
    // Less so if they never got past the gate.
    const gate = turnAway(on('cole'), 'tull', 'refused'); expect(told(gate, 'cole')).toEqual([expect.stringContaining('You turned the Tulls away, and the Coles liked them.')]);
    expect(Math.abs(involving(gate.memory, { person: 'cole' })[0]!.weight)).toBeLessThan(Math.abs(involving(done.game.memory, { person: 'cole' })[0]!.weight));
  });
  it('puts them back in the barn if you lose the land', () => {
    const g = settle(on('harrow'), 'harrow', 'damp'), lost = nextWeek({ ...g, house: { ...g.house, land: { ...g.house.land, plots: { ...g.house.land.plots, damp: { owner: 'wild' } } } } });
    expect(settlerIn(lost, 'harrow')).toMatchObject({ plot: null }); expect(homeOf(lost, 'harrow')).toBeNull();
  });
  it('never asks you to wait on somebody every season when there is no land to give them', () => {
    const full = { ...on('tull'), house: { ...ready.house } }, waited = { ...full, families: { ...full.families, here: full.families.here.map((s) => (s.id === 'tull' ? { ...s, since: 1, waited: 2 } : s)) } };
    expect(plotsFor(waited, 'tull')).toEqual([]); expect(wantsLand({ ...waited, house: { ...waited.house, season: 3 } })).toEqual([]);
  });
  it('is all in the save, and a save from before there were families opens with Hobb in it', () => {
    const g = settle(on('harrow', on('tull')), 'harrow', 'damp'), away = turnAway(g, 'tull', 'noPlot');
    expect(CHECKS.families!(away.families)).toBeNull(); expect(again(away).families).toEqual(away.families);
    const { families: _, ...old } = saveOf(ready).sections; expect(gameFrom(JSON.parse(JSON.stringify(old)) as Record<string, unknown>)!.families).toEqual(start().families);
    for (const bad of [{}, { here: [], gone: [{ id: 'nobody' }] }, { here: [{ id: 'hobb', since: 1, plot: 'moon' }], gone: [] }, { here: [{ id: 'hobb', since: 1, plot: 'hobb' }, { id: 'tull', since: 1, plot: 'hobb' }], gone: [] }]) expect(CHECKS.families!(bad)).not.toBeNull();
  });
  it('can be answered for every family, from the gate to a home', () => {
    for (const id of FAMILY_IDS.filter((f) => f !== 'hobb')) for (const matter of ['askWork', 'askShelter', 'askPlot'] as const) {
      const turn = turnOf(ready.house), base = matter === 'askPlot' ? on(id) : ready, visit = { matter, who: id, about: [], since: turn, until: turn + 1 }, g: Game = { ...base, court: { ...base.court, waiting: [visit] } };
      const { answers } = sceneAt(g, visit);
      answers.forEach((a, i) => { const done = answerAtCourt(g, visit, i); expect(done.ok, `${id}: ${a.say}`).toBe(true); expect(a.say.length, a.say).toBeLessThanOrEqual(62); });
    }
  });
});

describe('a homestead', () => {
  it('has a path from the lane to the front door, and nothing built on it', () => {
    for (const id of PLOT_IDS) {
      const { path, lane, cottage, yard } = HOMESTEADS[id];
      expect(plotAt(lane.x, lane.y), id).toBeNull(); expect(VILLAGE_ROADS[lane.y]![lane.x], id).toBe('-');
      [lane, ...path].slice(1).forEach((c, i) => { const was = [lane, ...path][i]!; expect(Math.abs(c.x - was.x) + Math.abs(c.y - was.y), id).toBe(1); expect(plotAt(c.x, c.y), id).toBe(id); expect(isHome(id, c.x, c.y), id).toBe(false); });
      expect(path[path.length - 1]).toEqual({ x: cottage.gx, y: cottage.gy + 2 }); expect(plotAt(yard.gx, yard.gy)).toBe(id);
      for (const d of plotDecor(id, true)) expect(isHome(id, d.gx, d.gy), `${id} ${d.id}`).toBe(false);
      const { gx, gy, w, h, ground } = PLOTS[id];
      if (ground === 'soil') { let rows = 0; for (let y = gy; y < gy + h; y++) for (let x = gx; x < gx + w; x++) if (isTilled(x, y) && !isHome(id, x, y) && !isTrodden(id, x, y)) rows++; expect(rows, id).toBeGreaterThanOrEqual(5); }
    }
    for (const c of BARN.path) { expect(plotAt(c.x, c.y)).toBeNull(); expect(VILLAGE_ROADS[c.y]![c.x]).toBe(','); }
    expect(VILLAGE_ROADS[BARN.path[0].y - 1]![BARN.path[0].x]).toBe('-');
  });
  it('is painted for every season, with everybody in it', () => {
    const c = livery('emerald'), solid = (b: { data: Uint8ClampedArray }): number => b.data.reduce((n, v, i) => n + Number(i % 4 === 3 && v > 0), 0);
    for (const s of SEASONS) { expect(solid(frameArt(c, s).buf)).toBeGreaterThan(500); expect(solid(barnArt(c, s).buf)).toBeGreaterThan(500); expect(solid(cropTile(s))).toBeGreaterThan(500); for (const shape of [0, 1, 2] as const) expect(solid(cottageArt({ shape, door: 0x3f7fa8 }, c, s).buf)).toBeGreaterThan(1500); }
    for (const y of YARD_IDS) expect(solid(yardArt(y, c).buf), y).toBeGreaterThan(300);
    expect(cartloadArt(0).data.join()).not.toBe(cartloadArt(1).data.join());
    const { look } = FAMILIES.tull.souls[0]!;
    for (const act of VILLAGER_ACTS) { const frames = Array.from({ length: VILLAGER_CLIPS[act].frames }, (_, f) => villagerArt(look, act, f)); for (const f of frames) { expect(solid(f), act).toBeGreaterThan(80); expect(f.data.subarray(0, 44 * 4).some(Boolean), `${act} touches the top`).toBe(false); } expect(new Set(frames.map((f) => f.data.join())).size, act).toBeGreaterThan(1); }
  });
});

describe('their day', () => {
  /** Twelve families, every plot yours, each on land that suits them. */
  const full = ((): Game => {
    const plots = Object.fromEntries(PLOT_IDS.map((id) => [id, { owner: 'you', since: 1, why: 'quest' }])) as Game['house']['land']['plots'], g: Game = { ...ready, court: { ...ready.court, waiting: [] }, house: { ...ready.house, land: { ...ready.house.land, plots } } };
    return FAMILY_IDS.reduce((o, id) => { const [plot] = plotsFor(o, id); return plot && id !== 'hobb' ? settle(o, id, plot) : o; }, g);
  })();
  const at = (g: Game, id: FamilyId): Game => { const turn = turnOf(g.house); return { ...g, court: { ...g.court, waiting: [{ matter: 'askWork', who: id, about: [], since: turn, until: turn + 1 }] } }; };
  const live = (d: Daily, week: number, from: number, to: number, look: (part: number) => void = () => {}): void => { for (let p = from; p < to; p += 1 / 600) { d.step(100, week, p); look(p); } };

  it('fills twelve plots', () => { expect(full.families.here).toHaveLength(12); expect(freePlots(full)).toEqual([]); });
  it('keeps everybody out of the river, the buildings and each other’s walls, and moving', () => {
    const d = new Daily(), next = { ...full, house: { ...full.house, week: full.house.week + 1 } }, solid = new Set(full.village.buildings.flatMap((p) => footprint(p).map((c) => `${c.x},${c.y}`))), bad = new Set<string>(), been = new Map<string, Set<string>>();
    d.follow(full); d.follow(next);
    live(d, 5, 0, 0.75, () => {
      for (const w of d.walkers) {
        if (w.inside) continue;
        const x = Math.floor(w.gx), y = Math.floor(w.gy), plot = plotAt(x, y), key = `${w.family}/${w.n}`;
        if (VILLAGE_ROADS[y]?.[x] === '~' || VILLAGE_ROADS[y]?.[x] === undefined || solid.has(`${x},${y}`) || (plot && isHome(plot, x, y))) bad.add(`${key} at ${w.gx.toFixed(2)},${w.gy.toFixed(2)}`);
        been.set(key, (been.get(key) ?? new Set()).add(`${x},${y}`));
      }
    });
    expect([...bad]).toEqual([]);
    expect(been.size).toBe(FAMILY_IDS.filter((id) => settlerIn(full, id)).reduce((n, id) => n + FAMILIES[id].souls.length, 0));
    for (const [who, tiles] of been) expect(tiles.size, who).toBeGreaterThan(2);
  });
  it('brings them home when it is dark', () => {
    const d = new Daily(); d.follow(full); live(d, 8, 0.5, 0.94);
    expect(d.walkers.filter((w) => !w.inside).length / d.walkers.length).toBeLessThan(0.15);
  });
  it('brings somebody new up the road to wait, and walks them out again if you say no', () => {
    const d = new Daily(), next = { ...ready, house: { ...ready.house, week: ready.house.week + 1 } }, asked = at(next, 'tull'), mine = () => d.walkers.filter((w) => w.family === 'tull');
    d.follow(ready); d.follow(asked);
    expect(mine()).toHaveLength(FAMILIES.tull.souls.length); for (const w of mine()) expect(w.gx).toBeLessThan(1);
    // By the road, every one of them, until they turn up for the keep.
    live(d, 5, 0, 0.1, () => { for (const w of mine()) if (w.gx > 0) expect('-=#'.includes(VILLAGE_ROADS[Math.floor(w.gy)]![Math.floor(w.gx)]!), `${w.gx},${w.gy}`).toBe(true); });
    live(d, 5, 0.1, 0.4); for (const w of mine()) { expect(w.way).toEqual([]); expect(w.gx).toBeGreaterThan(12); }
    d.follow(turnAway({ ...asked, court: { ...asked.court, waiting: [] } }, 'tull', 'refused')); expect(mine()[0]!.part).toBe('leaving');
    live(d, 5, 0.4, 0.75); expect(mine()).toEqual([]);
  });
  it('has everybody somewhere sensible when nothing moves', () => {
    const d = new Daily(); d.follow(at(full, 'rook'), true);
    expect(d.walkers.every((w) => !w.way.length && !w.inside)).toBe(true);
  });
});
