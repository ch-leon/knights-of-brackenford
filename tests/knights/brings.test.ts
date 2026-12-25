// What everybody on your land brings: that it happens where it says, that a family without a home or in a bad mood brings
// nothing, and that the nuisances go on regardless. One family at a time, against the same week without them.
import { describe, expect, it } from 'vitest';
import { add, isHorse } from '../../src/knights/armoury';
import { BRINGS, BRINGS_WORDS, DOES, FAMILY_IDS, TROUBLE, type FamilyId } from '../../src/knights/families';
import {
  CHECKS, chooseDrill, drillsNow, eatingGrain, feastCost, freePlots, gameFrom, harvestNow, helps, improveWeeks, inTheCrowd, latelyFrom, lessonsNow, mendPrice, mendThing, moodOf, mouthsIn, newGame, nextTo, nextWeek, oldHands, saveOf, showRenown, supperTakes, whyNoHelp, type Game,
} from '../../src/knights/game';
import { atLooseEnds, betterArrows, calledUnfit, ignoredHer, keepFor, takeInRival } from '../../src/knights/game/brings';
import { putOnRecord, ours } from '../../src/knights/game/memory';
import { atHome, knightIn, overallOf, retire, SEASON, turnOf } from '../../src/knights/house';
import { PLOT_IDS, type PlotId } from '../../src/art/knights/village/plots';
import { HARVEST } from '../../src/knights/estate';
import { groundOf } from '../../src/knights/land';
import { learns } from '../../src/knights/people';
import { signedForGood } from './forGood';

const start = (seed = 7): Game => signedForGood(newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' }));
const weeksOn = (g: Game, n: number): Game => (n > 0 ? weeksOn(nextWeek(g), n - 1) : g);
const later = weeksOn(start(), 8), rich: Game = { ...later, house: { ...later.house, crowns: 5000, renown: 100, owed: 0 } };
/** All the land is yours, and nobody is on it but Hobb. */
const landed = (g: Game = rich): Game => ({ ...g, house: { ...g.house, land: { ...g.house.land, plots: Object.fromEntries(PLOT_IDS.map((p) => [p, { owner: 'you', since: 1, why: 'quest' }])) as Game['house']['land']['plots'] } }, families: { ...g.families, gone: [], here: g.families.here.filter((s) => s.id === 'hobb') } });
/** These families, living here since last week, on the first plots free or the ones given. */
function withThem(g: Game, ...who: (FamilyId | [FamilyId, PlotId])[]): Game {
  return who.reduce((now, w) => { const [id, plot] = typeof w === 'string' ? [w, freePlots(now)[0]!] : w; return { ...now, families: { ...now.families, here: [...now.families.here.filter((s) => s.id !== id), { id, since: turnOf(now.house) - 1, settled: turnOf(now.house) - 1, plot }] } }; }, g);
}
const cross = (g: Game, id: FamilyId): Game => { let now = g; for (let i = 0; i < 12 && helps(now, id); i++) now = putOnRecord(now, [{ what: 'refused', by: ours(now), to: ours(now, id), weight: 5 }]); return now; };
const inWeek = (g: Game, week: number): Game => ({ ...g, house: { ...g.house, week } });
const base = landed();

describe('who helps', () => {
  it('is nobody without a home, nobody whose roof goes up this week, and nobody who is unhappy', () => {
    for (const id of FAMILY_IDS) {
      if (id === 'hobb') continue;
      const home = withThem(base, id), barn: Game = { ...home, families: { ...home.families, here: home.families.here.map((s) => (s.id === id ? { id, since: s.since, plot: null } : s)) } };
      expect(helps(home, id), id).toBe(true); expect(whyNoHelp(home, id), id).toBeNull();
      expect(helps(barn, id), id).toBe(false); expect(whyNoHelp(barn, id), id).toBe(BRINGS_WORDS.noHome);
      const today: Game = { ...home, families: { ...home.families, here: home.families.here.map((s) => (s.id === id ? { ...s, settled: turnOf(home.house) } : s)) } };
      expect(whyNoHelp(today, id), id).toBe(BRINGS_WORDS.building);
      const angry = cross(home, id);
      expect(helps(angry, id), id).toBe(false); expect(whyNoHelp(angry, id), id).toBe(BRINGS_WORDS.unhappy);
    }
  });
  it('says so for every family, short enough for a phone, and never the same thing twice', () => {
    const all = FAMILY_IDS.map((id) => DOES[id]);
    expect(new Set(all).size).toBe(FAMILY_IDS.length);
    for (const line of all) { expect(line.length, line).toBeLessThanOrEqual(110); expect(line).not.toMatch(/\.$/); }
    for (const line of Object.values(TROUBLE)) expect(line).toMatch(/\.$/);
  });
});

describe('what each brings', () => {
  const plot = 'rows' as PlotId;
  it('Hobb rests the most tired knight at home', () => {
    const [a, b] = atHome(rich.house), tired: Game = { ...base, legs: { tiredness: { [a!.id]: 90, [b!.id]: 50 } } };
    expect(latelyFrom(nextWeek(tired), 'hobb')[0]?.text).toContain(a!.name);
    const without = nextWeek(cross(tired, 'hobb'));
    expect(nextWeek(tired).legs.tiredness[a!.id]).toBe((without.legs.tiredness[a!.id] ?? 0) - BRINGS.hobb.rest);
  });
  it('the Tulls and Widow Crabb bring in more grain, and only for as long as they are happy', () => {
    const tull = withThem(base, ['tull', plot]);
    expect(harvestNow(tull).plots).toBeGreaterThan(harvestNow(cross(tull, 'tull')).plots);
    const home = withThem(base, ['crabb', plot]), [near] = nextTo(home, 'crabb').length ? [null] : [freePlots(home).find((p) => nextTo(withThem(home, ['larch', p]), 'crabb').includes('larch'))!];
    const both = withThem(home, ['larch', near!]);
    expect(harvestNow(both).hands).toBeGreaterThan(harvestNow(cross(both, 'crabb')).hands);
  });
  it('says who did it, once, when the harvest is in and the winter is over', () => {
    const soil = freePlots(base).filter((p) => groundOf(p) === 'soil')[0]!;
    const g = withThem(inWeek(base, HARVEST.week), ['tull', soil], ['rook', freePlots(base).find((p) => p !== soil)!]);
    expect(latelyFrom(nextWeek(g), 'tull').map((d) => d.pop)).toEqual([`+${BRINGS.tull.sacks} sacks`]);
    const winter = nextWeek(inWeek(withThem(inWeek(base, 11), 'rook'), SEASON.weeks));
    expect(latelyFrom(winter, 'rook').map((d) => d.text)).toContain(BRINGS_WORDS.deer); expect(latelyFrom(winter, 'rook')).toHaveLength(2);
  });
  it('Bess has one foal a season, which joins the stable as the season ends or waits for a stall', () => {
    let g = withThem(base, 'harrow');
    g = { ...g, armoury: { ...g.armoury, things: g.armoury.things.filter((t) => !isHorse(t)) } };
    const born = nextWeek(g);
    expect(born.brings.foal).not.toBeNull();
    let at = born; while (at.house.week !== 1) at = nextWeek(at);
    expect(at.brings.foal).toBeNull(); expect(at.armoury.things.filter(isHorse).map((t) => t.horse.name)).toContain(born.brings.foal!.horse.name);
    let full = born;
    for (let i = 0; i < 40; i++) full = { ...full, armoury: add(full.armoury, { slot: 'horse', kind: 'fast', paid: 1, horse: { ...born.brings.foal!.horse, name: `Horse ${i}` } }).armoury };
    while (full.house.week !== 1) full = nextWeek(full);
    expect(full.brings.foal).not.toBeNull();
    const gone: Game = { ...born, families: { ...born.families, here: born.families.here.filter((s) => s.id !== 'harrow') } };
    expect(nextWeek(gone).brings.foal).toBeNull();
  });
  it('the Vanes drill whoever you choose, and nobody while wages are owed', () => {
    const g = withThem(base, 'vane'), k = atHome(g.house).find((o) => learns(o.age) && o.id !== drillsNow(g)!.id)!, told = chooseDrill(g, k.id);
    expect(drillsNow(told)!.id).toBe(k.id);
    expect(latelyFrom(nextWeek(told), 'vane')[0]?.text).toContain(k.name);
    expect(drillsNow({ ...told, house: { ...told.house, owed: 10 } })).toBeNull();
  });
  it('Marta Pike mends one thing a week, cheaper, and hands it straight back', () => {
    const { armoury } = add(base.armoury, { slot: 'shield', kind: 'small', paid: 40 }), t = armoury.things[armoury.things.length - 1]!, two = add(armoury, { slot: 'saddle', kind: 'high', paid: 40 }).armoury, u = two.things[two.things.length - 1]!;
    const g = withThem({ ...base, armoury: { ...two, things: two.things.map((o) => (o.id === t.id || o.id === u.id ? { ...o, mend: 20 } : o)) } }, 'pike'), done = mendThing(g, t.id);
    if (!done.ok) throw new Error(done.message);
    expect(done.game.house.crowns).toBe(g.house.crowns - 15);
    const back = done.game.armoury.things.find((o) => o.id === t.id)!;
    expect(back.mend).toBeUndefined(); expect(back.away).toBeUndefined();
    const other = done.game.armoury.things.find((o) => o.id === u.id)!;
    expect(mendPrice(done.game, other)).toBe(20); expect(mendPrice(g, other)).toBe(15); expect(mendPrice(cross(g, 'pike'), other)).toBe(20);
  });
  it('the Brandts save a week at the smithy, and none at the stables', () => {
    const { armoury } = add(base.armoury, { slot: 'shield', kind: 'small', paid: 40 }), t = armoury.things[armoury.things.length - 1]!, plain = { ...base, armoury }, g = withThem(plain, 'brandt'), horse = g.armoury.things.find(isHorse);
    expect(improveWeeks(g, t)).toBe(improveWeeks(plain, t) - 1); expect(improveWeeks(g, 'lances')).toBe(improveWeeks(plain, 'lances'));
    if (horse) expect(improveWeeks(g, horse)).toBe(improveWeeks(plain, horse));
  });
  it('the Sallows trade wool for grain and halve a supper; the Rook twins eat none', () => {
    const g = withThem(inWeek(base, BRINGS.sallow.week), 'sallow');
    expect(latelyFrom(nextWeek(g), 'sallow')).toHaveLength(1);
    expect(supperTakes(g)).toBe(Math.ceil(mouthsIn(g) / 2)); expect(supperTakes(cross(g, 'sallow'))).toBe(mouthsIn(g));
    const rook = withThem(base, 'rook');
    expect(eatingGrain(rook)).toBeLessThan(mouthsIn(rook)); expect(eatingGrain(cross(rook, 'rook'))).toBe(mouthsIn(rook));
  });
  it('the Larches, Mossops, Dunnock and Fennimores each do their one thing', () => {
    const larch = weeksOn(withThem(base, 'larch'), 1);
    expect(larch.village.cut).toBe(BRINGS.larch.cost); expect(weeksOn(cross(larch, 'larch'), 1).village.cut).toBeUndefined();
    expect(feastCost(withThem(base, 'mossop'), 100)).toBe(67); expect(feastCost(base, 100)).toBe(100);
    const wat = withThem(base, 'dunnock');
    expect(betterArrows(wat, 'popinjay')).toBe(BRINGS.dunnock.archery); expect(betterArrows(wat, 'joust')).toBe(0); expect(betterArrows(cross(wat, 'dunnock'), 'castle')).toBe(0);
    expect(showRenown(withThem(base, 'fennimore'))).toBe(BRINGS.fennimore.renown); expect(showRenown(base)).toBe(0);
  });
  it('Orla has somebody up a week sooner, once a season, and tells everybody when she is ignored', () => {
    const [k] = atHome(base.house), turn = turnOf(base.house), g = withThem({ ...base, house: { ...base.house, hurt: { [k!.id]: turn + 5 } } }, 'quince'), once = nextWeek(g);
    expect(once.house.hurt[k!.id]).toBe(turn + 4); expect(nextWeek(once).house.hurt[k!.id]).toBe(turn + 4);
    expect(nextWeek(cross(g, 'quince')).house.hurt[k!.id]).toBe(turn + 5);
    const them = calledUnfit(cross(g, 'quince'), [k!.id], () => true);
    expect(them).toHaveLength(1); expect(ignoredHer(g, them).house.renown).toBe(g.house.renown - 1);
  });
  it('everybody is happier for the Coles, but not until they have been here a season', () => {
    const g = withThem(base, 'cole', 'larch'), has = (o: Game): boolean => moodOf(o, 'larch').reasons.some((r) => r.text === BRINGS_WORDS.cole);
    expect(has(g)).toBe(false);
    const old: Game = { ...g, families: { ...g.families, here: g.families.here.map((s) => (s.id === 'cole' ? { ...s, settled: 1 } : s)) }, house: { ...g.house, season: 3 } };
    expect(has(old)).toBe(true); expect(moodOf(old, 'cole').reasons.some((r) => r.text === BRINGS_WORDS.cole)).toBe(false);
  });
  it('Cael hears at the end of the season how his people are, for better or worse', () => {
    const g = inWeek(withThem(base, 'reed'), SEASON.weeks), said = (o: Game): string[] => nextWeek(o).memory.facts.filter((f) => f.what === 'wellKept' || f.what === 'badlyKept').map((f) => f.what);
    expect(said(g)).toEqual(['wellKept']); expect(said(cross(g, 'reed'))).toEqual(['badlyKept']);
  });
});

describe('old hands', () => {
  const k = rich.house.knights[0]!, plot = freePlots(base)[0]!;
  it('one of yours has the plot kept, moves in on retiring, and teaches a beginner', () => {
    const kept = keepFor(base, { ...k, stats: Object.fromEntries(Object.keys(k.stats).map((s) => [s, 80])) as typeof k.stats }, plot);
    expect(freePlots(kept)).not.toContain(plot); expect(oldHands(kept)).toEqual([]);
    const home = nextWeek({ ...kept, house: retire(kept.house, k.id) });
    expect(oldHands(home).map((o) => o.id)).toEqual([k.id]);
    const { pupil } = lessonsNow(home)[0]!;
    expect(pupil && overallOf(pupil)).toBeLessThanOrEqual(BRINGS.hands.beginner);
    expect(latelyFrom(nextWeek(home), k.id)[0]?.text).toContain(pupil!.name);
  });
  it('nothing is kept for a knight who left some other way, or on land you have lost', () => {
    const kept = keepFor(base, k, plot);
    expect(nextWeek({ ...kept, house: { ...kept.house, knights: kept.house.knights.filter((o) => o.id !== k.id) } }).brings.old).toEqual([]);
    const lost: Game = { ...kept, house: { ...kept.house, land: { ...kept.house.land, plots: { ...kept.house.land.plots, [plot]: { ...kept.house.land.plots[plot], owner: 'wild' } } } } };
    expect(nextWeek(lost).brings.old).toEqual([]);
  });
  it('a rival nobody will sign can have one, and whoever they used to unhorse minds', () => {
    const r = base.houses.houses[0]!.riders[0]!, g = { ...atLooseEnds(base, r), brings: { ...atLooseEnds(base, r).brings, felled: { [r.id]: [k.id] } } }, home = takeInRival(g, plot);
    expect(oldHands(home)[0]).toMatchObject({ id: r.id, from: r.house, plot }); expect(home.brings.loose).toBeNull();
    expect(knightIn(home.house, k.id)!.loyalty.now).toBeLessThan(knightIn(g.house, k.id)!.loyalty.now);
    expect(weeksOn(g, BRINGS.hands.asks + 1).brings.loose).toBeNull();
  });
});

describe('the rest of it', () => {
  it('has nobody at the front of your crowd who is not at least Settled', () => {
    const g = withThem(base, 'larch', 'tull');
    for (const id of inTheCrowd(g)) expect(['settled', 'devoted']).toContain(moodOf(g, id).word);
    expect(inTheCrowd(cross(g, 'larch'))).not.toContain('larch');
  });
  it('is saved, with every family at home for a season', () => {
    const plots = freePlots(base), g = weeksOn(withThem(base, ...FAMILY_IDS.filter((id) => id !== 'hobb').slice(0, plots.length)), 14);
    const { sections } = JSON.parse(JSON.stringify(saveOf(g))) as ReturnType<typeof saveOf>;
    for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
    expect(gameFrom(sections)!.brings).toEqual(g.brings);
    expect(g.brings.lately.length).toBeGreaterThan(5);
  });
});
