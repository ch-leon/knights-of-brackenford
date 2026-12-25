// The land round the village: its twelve plots, who holds them, the one call that moves them, and what older saves get.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DECOR_PLACEMENTS, HOUSE_IDS, isTilled, plotAt, plotDecor, PLOT_IDS, PLOTS, tilledTile, VILLAGE_ROADS } from '../../src/art/knights';
import { CHECKS, checkHouse, gameFrom, newGame, nextWeek, saveOf, type Game } from '../../src/knights/game';
import { movePlot, newHouse, payRent, SPOILS, takeSpoils, type HouseState } from '../../src/knights/house';
import { isLand, LAND, newLand, nextPlot, PLOT_NAMES, plotsHeld, plotsOf, rentedPlots, transfer, type LandMove, type LandState } from '../../src/knights/land';
import { decodeSave } from '../../src/knights/save/envelope';
import { UPGRADES } from '../../src/knights/save/upgrades';

const YOURS = 'lastlight-teal', RIVAL = 'lastlight-ruby', OTHER = 'lastlight-azure';
const house = (): HouseState => newHouse({ seed: 4, name: 'Brackenford', colours: YOURS });
const won = (n: number, h = house()): HouseState => { for (let i = 0; i < n; i++) h = movePlot(h, { from: 'wild', to: 'you', why: 'quest' }).house; return h; };
const total = (l: LandState): number => plotsOf(l, 'wild').length + plotsOf(l, 'you').length + HOUSE_IDS.reduce((n, id) => n + plotsHeld(l, id), 0);

describe('the twelve plots', () => {
  it('are four of each ground, on open country, clear of each other and the lanes', () => {
    expect(PLOT_IDS).toHaveLength(12);
    for (const g of ['soil', 'grazing', 'timber']) expect(PLOT_IDS.filter((id) => PLOTS[id].ground === g), g).toHaveLength(4);
    const seen = new Set<string>();
    for (const id of PLOT_IDS) { const { gx, gy, w, h } = PLOTS[id]; for (let y = gy; y < gy + h; y++) for (let x = gx; x < gx + w; x++) { expect(VILLAGE_ROADS[y]![x], `${id} ${x},${y}`).toBe(','); expect(plotAt(x, y)).toBe(id); expect(seen.has(`${x},${y}`)).toBe(false); seen.add(`${x},${y}`); } }
  });
  it('each have a name, and a place in the order they are won', () => {
    expect([...LAND.start, ...LAND.order].sort()).toEqual([...PLOT_IDS].sort());
    expect(new Set(Object.values(PLOT_NAMES)).size).toBe(12);
  });
  it('are scrub until they are cleared, and then have their owner’s pennants on them', () => {
    for (const id of PLOT_IDS) {
      const { gx, gy, w, h } = PLOTS[id], stuff = plotDecor(id);
      expect(stuff.filter((d) => d.id === 'stake')).toHaveLength(4);
      for (const d of stuff) expect(d.gx > gx && d.gy > gy && d.gx < gx + w && d.gy < gy + h, `${id} ${d.id}`).toBe(true);
      expect(isTilled(gx + 2, gy + 1)).toBe(PLOTS[id].ground === 'soil'); expect(isTilled(gx, gy)).toBe(false);
    }
    expect(PLOT_IDS.filter((id) => DECOR_PLACEMENTS.some((d) => plotAt(Math.floor(d.gx), Math.floor(d.gy)) === id))).toHaveLength(12);
    expect(new Set((['blossom', 'summer', 'harvest', 'snow'] as const).map((s) => tilledTile(s).data.join())).size).toBe(4);
  });
});

describe('who holds them', () => {
  it('is you for three, nobody for nine, and five apiece for the rival houses round their own villages', () => {
    const l = newLand(YOURS);
    expect(plotsOf(l, 'you')).toEqual(LAND.start); expect(plotsOf(l, 'wild')).toEqual(LAND.order);
    for (const id of HOUSE_IDS) expect(plotsHeld(l, id)).toBe(id === YOURS ? 0 : 5);
    expect(isLand(l)).toBe(true); expect(rentedPlots(l)).toBe(0);
  });
  it('changes one plot at a time, in order, with when and why', () => {
    const h = { ...house(), week: 6 }, a = movePlot(h, { from: 'wild', to: 'you', why: 'quest' });
    expect(a).toMatchObject({ ok: true, plot: 'rows' }); expect(a.house.land.plots.rows).toEqual({ owner: 'you', since: 6, why: 'quest' });
    expect(a.house.diary.lines.slice(-1)[0]!.text).toContain('The Long Rows'); expect(h.land.plots.rows.owner).toBe('wild');
    expect(movePlot(a.house, { from: 'wild', to: 'you', why: 'quest', plot: 'stumps' }).plot).toBe('stumps');
  });
  it('is never changed by a move from somebody who hasn’t got it', () => {
    const h = house();
    for (const m of [{ from: 'wild', to: 'you', plot: 'hobb' }, { from: RIVAL, to: 'you', plot: 'hobb' }, { from: YOURS, to: RIVAL }, { from: 'you', to: 'you' }] as const) expect(movePlot(h, { ...m, why: 'quest' })).toEqual({ house: h, ok: false, plot: null });
  });
  it('is twelve at most, and anything after that is paid in crowns', () => {
    const h = won(9); expect(plotsOf(h.land, 'you')).toHaveLength(12); expect(nextPlot(h.land)).toBeNull(); expect(h.crowns).toBe(house().crowns);
    const more = movePlot(h, { from: 'wild', to: 'you', why: 'quest' });
    expect(more).toMatchObject({ ok: true, plot: null }); expect(more.house.land).toEqual(h.land); expect(more.house.crowns).toBe(h.crowns + LAND.full);
  });
  it('can be a rival: they take yours, you take it back, and land from their own village turns up beside yours', () => {
    const turn = 9, go = (l: LandState, m: Omit<LandMove, 'why'>): LandState => { const t = transfer(l, { ...m, why: 'quest' }, turn); if (t.ok || t.why === 'full') return t.land; throw new Error(t.why); };
    let l = won(2).land; const all = total(l);
    l = go(l, { from: 'you', to: RIVAL });
    expect(l.plots.duck).toEqual({ owner: RIVAL, since: turn, why: 'quest' }); expect(plotsHeld(l, RIVAL)).toBe(6); expect(total(l)).toBe(all);
    l = go(l, { from: RIVAL, to: OTHER }); expect(l.plots.duck.owner).toBe(OTHER);
    l = go(l, { from: OTHER, to: 'you' }); expect(l.plots.duck.owner).toBe('you'); expect(plotsHeld(l, OTHER)).toBe(5);
    l = go(l, { from: OTHER, to: 'you' }); expect(l.plots.squirrel.owner).toBe('you'); expect(plotsHeld(l, OTHER)).toBe(4);
    l = go(l, { from: RIVAL, to: OTHER }); expect([plotsHeld(l, RIVAL), plotsHeld(l, OTHER)]).toEqual([4, 5]);
    for (let i = 0; i < 4; i++) l = go(l, { from: RIVAL, to: 'wild' });
    expect(transfer(l, { from: RIVAL, to: 'you', why: 'quest' }, turn)).toEqual({ ok: false, why: 'nothing' });
    expect(isLand(JSON.parse(JSON.stringify(l)))).toBe(true);
  });
  it('costs the rival their plot even when you have no room for it', () => {
    const h = won(9), m = movePlot(h, { from: RIVAL, to: 'you', why: 'quest' });
    expect(plotsHeld(m.house.land, RIVAL)).toBe(4); expect(m.house.crowns).toBe(h.crowns + LAND.full);
  });
  it('gives up what you won before what you began with', () => {
    let h = won(1); const gone: unknown[] = [];
    for (let i = 0; i < 4; i++) { const m = movePlot(h, { from: 'you', to: 'wild', why: 'quest' }); gone.push(m.plot); h = m.house; }
    expect(gone).toEqual(['rows', 'crooked', 'damp', 'hobb']); expect(movePlot(h, { from: 'you', to: 'wild', why: 'quest' }).ok).toBe(false);
  });
});

describe('what it does', () => {
  it('pays rent on what you have won, and nothing on what you began with', () => {
    expect(payRent(house())).toEqual(house()); expect(payRent(won(4)).crowns).toBe(house().crowns + 4 * SPOILS.rent);
  });
  it('comes from quests that pay land, a plot for each', () => {
    const h = takeSpoils(house(), 'duke', [{ kind: 'land', amount: 2 }]);
    expect(plotsOf(h.land, 'you')).toEqual([...LAND.start, 'rows', 'duck']);
  });
  it('never moves by itself', () => {
    let g: Game = newGame({ seed: 8, name: 'Brackenford', colours: YOURS }); const { land } = g.house;
    for (let i = 0; i < 26; i++) g = nextWeek(g);
    expect(g.house.land).toEqual(land);
  });
});

describe('older saves', () => {
  const file = readFileSync(new URL('./fixtures/save-v1.json', import.meta.url), 'utf8'), before = (JSON.parse(file) as { sections: { house: Record<string, unknown> & { crowns: number } } }).sections.house;
  const moved = (land: unknown): HouseState => UPGRADES[2]!({ summary: {}, sections: { house: { ...before, land } } }).sections.house as HouseState;
  it('open with the land they won cleared, paying the same rent', () => {
    expect(before.land).toBe(3);
    const read = decodeSave(file, CHECKS); if (read.status !== 'ok') throw new Error(read.status);
    const g = gameFrom(read.saved.sections)!;
    expect(plotsOf(g.house.land, 'you')).toEqual([...LAND.start, 'rows', 'duck', 'squirrel']);
    expect(payRent(g.house).crowns - g.house.crowns).toBe(3 * SPOILS.rent); expect(g.house.crowns).toBe(before.crowns);
    expect(gameFrom(JSON.parse(JSON.stringify(saveOf(g).sections)) as Record<string, unknown>)).toEqual(g);
  });
  it('get today’s land for none, and for every number up to all of it', () => {
    expect(moved(0).land).toEqual(newLand(before.colours as typeof YOURS));
    for (let n = 0; n <= 9; n++) { const h = moved(n); expect(checkHouse(h)).toBeNull(); expect(rentedPlots(h.land)).toBe(n); expect(h.crowns).toBe(before.crowns); }
  });
  it('are paid for any land that doesn’t fit, and it is written down', () => {
    const h = moved(11);
    expect(plotsOf(h.land, 'you')).toHaveLength(12); expect(h.crowns).toBe(before.crowns + 2 * LAND.full); expect(h.diary.lines.slice(-1)[0]).toMatchObject({ crowns: 2 * LAND.full }); expect(checkHouse(h)).toBeNull();
  });
  it('are refused, not mended, if the count makes no sense', () => { for (const bad of [-1, 2.5, 'lots', null]) expect(checkHouse(moved(bad)), String(bad)).not.toBeNull(); });
  it('from before there was any land at all get the usual three plots', () => {
    const { land: _, ...none } = before, up = UPGRADES[2]!({ summary: {}, sections: { house: none } }).sections;
    expect(up.house).toEqual(none); expect(plotsOf(gameFrom(up)!.house.land, 'you')).toEqual(LAND.start);
  });
});
