// The working village's rules: building, walking, using, bonuses, and the same seed going the same way.
import { describe, expect, it } from 'vitest';
import { BUILDING_IDS, type BuildingId } from '../../src/art/knights/village/catalogue';
import { KNIGHTS, KNIGHT_IDS } from '../../src/art/knights/roster';
import {
  advance, BONUSES, bonusesAt, bonusesOf, BUILDABLE, checkSpot, dayOf, effectWords, footprint, gainWords, headTo, isRoad, move, neighbours, newVillage,
  offerOf, openSpots, place, planOf, refundFor, refusalWords, remove, routeTo, suggestSpot, tick, TRADES, VILLAGE, visitorsOf,
  type Land, type Village, type VillageEvent,
} from '../../src/knights/village';

// One road along y=4 and one down x=8.
const LAND: Land = { w: 14, h: 12, rows: Array.from({ length: 12 }, (_, y) => (y === 4 ? '='.repeat(14) : '........=.....')) };
type Site = [BuildingId, number, number];
const make = (sites: Site[], o: { seed?: number; coins?: number; who?: number } = {}): Village => newVillage({
  land: LAND, buildings: sites.map(([id, gx, gy]) => ({ id, gx, gy })), seed: o.seed ?? 5, coins: o.coins ?? 5000,
  residents: KNIGHT_IDS.slice(0, o.who ?? 8).map((id) => ({ id, stats: KNIGHTS[id].stats })),
});
const why = (v: Village, id: BuildingId, x: number, y: number, moving?: number): string => { const c = checkSpot(v, id, x, y, moving); return c.ok ? 'ok' : c.why; };
const TOWN: Site[] = [['keep', 4, 0], ['pellYard', 0, 5], ['market', 2, 5], ['barracks', 9, 2], ['tavern', 6, 5], ['chapel', 0, 1], ['smithy', 9, 5]];
const only = <K extends VillageEvent['kind']>(all: VillageEvent[], kind: K): Extract<VillageEvent, { kind: K }>[] => all.filter((e): e is Extract<VillageEvent, { kind: K }> => e.kind === kind);

describe('the tuning file', () => {
  it('prices every building, and only the keep is not for sale', () => {
    for (const id of BUILDING_IDS) expect(TRADES[id], id).toBeTruthy();
    expect(BUILDABLE).toHaveLength(BUILDING_IDS.length - 1);
    for (const id of BUILDABLE) expect(TRADES[id].cost, id).toBeGreaterThan(0);
  });
  it('gives every place knights visit something to hand over, and no two bonuses the same id', () => {
    for (const id of BUILDING_IDS) if (TRADES[id].places) { expect(gainWords(TRADES[id].gives).length, id).toBeGreaterThan(0); expect(TRADES[id].seconds).toBeGreaterThan(0); }
    expect(new Set(BONUSES.map((b) => b.id)).size).toBe(BONUSES.length);
    for (const b of BONUSES) expect(b.toA ?? b.toB, b.id).toBeTruthy();
  });
});

describe('placing buildings', () => {
  it('takes the price, and the building is there', () => {
    const v = make([['keep', 4, 0]]), had = v.coins, c = place(v, 'smithy', 9, 5);
    expect(c).toEqual({ ok: true, uid: 2 });
    expect(v.coins).toBe(had - TRADES.smithy.cost);
    expect(v.buildings).toContainEqual({ uid: 2, id: 'smithy', gx: 9, gy: 5 });
  });
  it('refuses the edge, the road, a taken tile, an empty purse and a second keep', () => {
    const v = make([['keep', 4, 0], ['smithy', 9, 5]]);
    expect(why(v, 'market', 13, 5)).toBe('offLand'); expect(why(v, 'market', -1, 5)).toBe('offLand');
    expect(why(v, 'market', 7, 6)).toBe('road'); expect(why(v, 'market', 2, 3)).toBe('road');
    expect(checkSpot(v, 'market', 10, 6)).toEqual({ ok: false, why: 'taken', uid: 2 });
    expect(why(v, 'keep', 9, 0)).toBe('keep');
    v.coins = TRADES.market.cost - 1;
    expect(why(v, 'market', 2, 5)).toBe('coins');
    const before = structuredClone(v);
    expect(place(v, 'market', 2, 5).ok).toBe(false);
    expect(v).toEqual(before);
  });
  it('needs a road close enough for a footpath, except for things nobody visits', () => {
    const v = make([['keep', 4, 0]]);
    expect(why(v, 'field', 2, 5)).toBe('ok');
    expect(why(v, 'field', 2, 5 + VILLAGE.maxFootpath)).toBe('ok');
    expect(why(v, 'field', 2, 6 + VILLAGE.maxFootpath)).toBe('noRoad');
    expect(why(v, 'statue', 2, 10)).toBe('ok');
  });
  it('lays a footpath to a door that is off the road, and walls nobody in', () => {
    const v = make([['keep', 4, 0], ['field', 2, 7]]);
    expect(planOf(v).footpaths).toHaveLength(2);
    for (const c of planOf(v).footpaths) expect(isRoad(LAND, c.x, c.y)).toBe(false);
    // Fill the whole gap between the field and the road, one statue at a time: the last way in is kept.
    const refused: string[] = [];
    for (let x = 0; x < 8; x++) for (const y of [5, 6]) { const c = place(v, 'statue', x, y); if (!c.ok) refused.push(c.why); }
    expect(refused).toContain('cutsOff');
    expect(planOf(v).cutOff).toEqual([]);
    expect(routeTo(planOf(v), { x: 0, y: 4 }, planOf(v).doors.get(2)!)).not.toBeNull();
  });
  it('moves for free, over its own old ground, and refuses a bad spot', () => {
    const v = make([['keep', 4, 0], ['market', 2, 5]]), had = v.coins;
    expect(move(v, 2, 3, 5).ok).toBe(true);
    expect(v.buildings[1]).toEqual({ uid: 2, id: 'market', gx: 3, gy: 5 }); expect(v.coins).toBe(had);
    expect(move(v, 2, 4, 1)).toEqual({ ok: false, why: 'taken', uid: 1 });
    expect(move(v, 99, 0, 0)).toEqual({ ok: false, why: 'gone' });
  });
  it('gives part of the price back, and never sells the keep', () => {
    const v = make([['keep', 4, 0], ['market', 2, 5]]), had = v.coins;
    expect(remove(v, 1)).toEqual({ ok: false, why: 'keep' });
    expect(remove(v, 2).ok).toBe(true);
    expect(v.coins).toBe(had + refundFor('market')); expect(v.buildings).toHaveLength(1);
    expect(refundFor('market')).toBeLessThan(TRADES.market.cost);
  });
  it('offers only spots that pass, and suggests one of them', () => {
    const v = make([['keep', 4, 0], ['smithy', 9, 5]]), spots = openSpots(v, 'armoury');
    expect(spots.length).toBeGreaterThan(5);
    for (const s of spots) expect(why(v, 'armoury', s.x, s.y)).toBe('ok');
    const s = suggestSpot(v, 'armoury', { x: 10, y: 6 })!;
    expect(bonusesAt(v, 'armoury', s.x, s.y).length).toBeGreaterThan(0);
  });
  it('says why in words', () => {
    const v = make(TOWN);
    expect(refusalWords(v, checkSpot(v, 'market', 9, 5))).toBe('The smithy is already there.');
    expect(refusalWords(v, checkSpot(v, 'market', 2, 9))).toContain('road');
  });
});

describe('paths', () => {
  it('walks only on roads and footpaths, one tile at a time', () => {
    const v = make([...TOWN, ['field', 2, 9 - VILLAGE.maxFootpath]]), plan = planOf(v);
    for (const [uid, door] of plan.doors) {
      const route = routeTo(plan, { x: 13, y: 4 }, door)!;
      expect(route[route.length - 1], `${uid}`).toEqual(door);
      route.forEach((c, i) => {
        expect(isRoad(LAND, c.x, c.y) || plan.footpaths.some((f) => f.x === c.x && f.y === c.y)).toBe(true);
        if (i) expect(Math.abs(c.x - route[i - 1].x) + Math.abs(c.y - route[i - 1].y)).toBe(1);
      });
    }
  });
  it('puts every door beside its own building', () => {
    const v = make(TOWN);
    for (const p of v.buildings) {
      const d = planOf(v).doors.get(p.uid)!;
      expect(footprint(p).some((c) => Math.abs(c.x - d.x) + Math.abs(c.y - d.y) === 1), p.id).toBe(true);
    }
  });
  it('gives no route between roads that do not meet', () => {
    const land: Land = { w: 9, h: 3, rows: ['=...=....', '=...=....', '=...=....'] };
    const v = newVillage({ land, buildings: [{ id: 'field', gx: 5, gy: 0 }], residents: [], seed: 1 });
    expect(routeTo(planOf(v), { x: 0, y: 0 }, planOf(v).doors.get(1)!)).toBeNull();
  });
});

describe('using buildings', () => {
  it('sends a knight to the pell yard, and two lessons make Strength +1', () => {
    const v = make([['keep', 4, 0], ['pellYard', 0, 5]], { who: 1 }), [r] = v.residents, had = r.stats.strength;
    r.energy = 100;
    const all = advance(v, 600), [arrive] = only(all, 'arrive'), [first, second] = only(all, 'leave');
    expect(arrive).toMatchObject({ resident: 'torra', building: 2 });
    expect(first.gains).toEqual({ lessons: { strength: 1 } }); expect(gainWords(first.gains)).toEqual(['Strength lesson']);
    expect(second.gains).toEqual({ lessons: { strength: 1 }, stats: { strength: 1 } }); expect(gainWords(second.gains)).toEqual(['Strength +1']);
    expect(r.stats.strength).toBe(had + Math.floor(only(all, 'leave').length / VILLAGE.lessonsPerPoint));
    expect(KNIGHTS.torra.stats.strength).toBe(had);
  });
  it('keeps them inside for as long as the building says', () => {
    const v = make([['keep', 4, 0], ['pellYard', 0, 5]], { who: 1 });
    v.residents[0].energy = 100;
    let steps = 0;
    while (v.residents[0].doing.kind !== 'use') { tick(v); if (++steps > 600) throw new Error('never arrived'); }
    const door = planOf(v).doors.get(2)!;
    expect(v.residents[0]).toMatchObject(door);
    for (steps = 0; v.residents[0].doing.kind === 'use'; steps++) tick(v);
    expect(steps).toBe(TRADES.pellYard.seconds * VILLAGE.ticksPerSecond);
  });
  it('earns coins at the market and rest at the barracks', () => {
    const v = make([['keep', 4, 0], ['market', 2, 5]], { who: 1 }), had = v.coins;
    v.residents[0].energy = 100;
    const paid = only(advance(v, 400), 'leave');
    expect(paid.length).toBeGreaterThan(0); expect(v.coins).toBe(had + paid.length * TRADES.market.gives.coins!); expect(v.today.coins).toBe(v.coins - had);
    const w = make([['keep', 4, 0], ['barracks', 9, 2]], { who: 1 });
    w.residents[0].energy = 5;
    expect(only(advance(w, 400), 'leave')[0].gains.rest).toBeGreaterThan(50);
    expect(w.residents[0].energy).toBeLessThanOrEqual(100);
  });
  it('never lets in more than there are places for', () => {
    const v = make([['keep', 4, 0], ['smithy', 9, 5], ['pellYard', 0, 5]]);
    let full = 0;
    for (let i = 0; i < 3000; i++) {
      tick(v);
      for (const p of v.buildings) {
        const { inside, coming } = visitorsOf(v, p.uid), { places } = offerOf(v, p.uid);
        expect(inside.length + coming.length).toBeLessThanOrEqual(places);
        if (places && inside.length === places) full++;
      }
    }
    expect(full).toBeGreaterThan(0);
  });
  it('rests the tired, and nobody works on empty', () => {
    const v = make(TOWN);
    for (const e of only(advance(v, 6000), 'leave')) expect(e.building).not.toBe(1);
    for (const r of v.residents) { expect(r.energy).toBeGreaterThanOrEqual(0); expect(r.energy).toBeLessThanOrEqual(100); r.energy = 0; r.doing = { kind: 'idle', left: 1 }; }
    tick(v);
    for (const r of v.residents) if (r.doing.kind === 'walk' && r.doing.to !== null) expect(['barracks', 'tavern', 'chapel']).toContain(v.buildings.find((p) => p.uid === (r.doing as { to: number }).to)!.id);
  });
  it('stops stats at the cap', () => {
    const v = make([['keep', 4, 0], ['pellYard', 0, 5]], { who: 1 });
    v.residents[0].stats.strength = VILLAGE.statCap;
    expect(only(advance(v, 1500), 'leave')).toEqual([]);
    expect(v.residents[0].stats.strength).toBe(VILLAGE.statCap);
  });
  it('stops at a knight’s own ceiling, and drops the practice left over', () => {
    const v = make([['keep', 4, 0], ['pellYard', 0, 5]], { who: 1 }), [r] = v.residents, had = r.stats.strength;
    r.ceilings = { ...r.stats, strength: had + 1 };
    advance(v, 3000);
    expect(r.stats.strength).toBe(had + 1); expect(r.practice.strength).toBe(0);
  });
  it('teaches nobody more than a day’s lessons, and starts again at dawn', () => {
    const v = make([['keep', 4, 0], ['pellYard', 0, 5], ['sparringRing', 2, 5], ['barracks', 9, 2]], { who: 2 }), day = VILLAGE.daySeconds * VILLAGE.ticksPerSecond;
    let most = 0;
    for (let d = 0; d < 6; d++) {
      const sums = new Map<string, number>();
      for (let i = 0; i < day; i++) {
        for (const e of only(tick(v), 'leave')) sums.set(e.resident, (sums.get(e.resident) ?? 0) + Object.values(e.gains.lessons ?? {}).reduce((n, l) => n + l, 0));
        for (const r of v.residents) most = Math.max(most, r.lessons);
      }
      for (const n of sums.values()) expect(n).toBeLessThanOrEqual(VILLAGE.lessonsPerDay);
      for (const r of v.residents) expect(r.lessons).toBe(0);
    }
    expect(most).toBe(VILLAGE.lessonsPerDay);
  });
  it('teaches a slow learner less, and one who won’t train nothing', () => {
    const learnt = (pace: number): number => { const v = make([['keep', 4, 0], ['pellYard', 0, 5]], { who: 1 }); v.residents[0].pace = pace; advance(v, 599); return v.residents[0].lessons; };
    expect(learnt(0)).toBe(0); expect(learnt(0.5)).toBeCloseTo(learnt(1) / 2);
  });
  it('sends somebody to a building when told, unless it is full or not there', () => {
    const v = make([['keep', 4, 0], ['smithy', 9, 5]]);
    expect(headTo(v, 'torra', 2)).toBe(true); expect(headTo(v, 'cael', 2)).toBe(true);
    expect(v.residents[0].doing).toMatchObject({ kind: 'walk', to: 2 });
    expect(headTo(v, 'pip', 2)).toBe(false); expect(headTo(v, 'pip', 9)).toBe(false); expect(headTo(v, 'nobody', 2)).toBe(false);
  });
  it('keeps knights busy in a small town', () => {
    const v = make(TOWN);
    let busy = 0;
    for (let i = 0; i < 3000; i++) { tick(v); busy += v.residents.filter((r) => r.doing.kind !== 'idle').length; }
    expect(busy / (3000 * v.residents.length)).toBeGreaterThan(0.85);
  });
  it('pays out at dawn and starts the day’s count again', () => {
    const v = make([['keep', 4, 0]], { coins: 0 }), day = VILLAGE.daySeconds * VILLAGE.ticksPerSecond;
    expect(dayOf(v)).toBe(1);
    expect(only(advance(v, day), 'dawn')).toEqual([{ kind: 'dawn', day: 2, coins: VILLAGE.dawnCoins, yesterday: { coins: 0, stats: 0 } }]);
    expect(v.coins).toBe(VILLAGE.dawnCoins); expect(v.today).toEqual({ coins: 0, stats: 0 });
  });
  it('copes with buildings moving, going and landing on people mid-visit', () => {
    const v = make(TOWN), uids = v.buildings.map((p) => p.uid).filter((u) => u !== 1);
    advance(v, 150);
    for (const uid of uids) {
      const p = v.buildings.find((b) => b.uid === uid)!, spot = openSpots(v, p.id, uid).find((s) => s.x !== p.gx || s.y !== p.gy)!;
      expect(move(v, uid, spot.x, spot.y).ok).toBe(true);
      for (const r of v.residents) if (r.doing.kind === 'use') expect(r.doing.at).not.toBe(uid);
      advance(v, 80);
    }
    for (const uid of uids) {
      expect(remove(v, uid).ok).toBe(true);
      for (const r of v.residents) expect(r.doing.kind === 'use' ? r.doing.at : r.doing.kind === 'walk' ? r.doing.to : null).not.toBe(uid);
      advance(v, 80);
    }
    expect(v.residents).toHaveLength(8);
  });
});

describe('bonuses for neighbours', () => {
  it('counts touching sides, not corners or gaps', () => {
    const a = { id: 'smithy', gx: 4, gy: 4 } as const, at = (gx: number, gy: number): boolean => neighbours(a, { id: 'armoury', gx, gy });
    expect([at(6, 4), at(2, 5), at(4, 6), at(5, 2)]).toEqual([true, true, true, true]);
    expect([at(6, 6), at(2, 2), at(7, 4), at(4, 7)]).toEqual([false, false, false, false]);
  });
  it('helps both the smithy and the armoury when they touch', () => {
    const v = make([['keep', 4, 0], ['smithy', 9, 5], ['armoury', 11, 5]]);
    expect(offerOf(v, 2).gives).toEqual({ coins: TRADES.smithy.gives.coins! + 2 });
    expect(offerOf(v, 3).gives).toEqual({ lessons: { defense: 2 } });
    move(v, 3, 2, 5);
    expect(offerOf(v, 2).gives).toEqual(TRADES.smithy.gives); expect(offerOf(v, 3).gives).toEqual(TRADES.armoury.gives);
  });
  it('makes a garden lift anywhere people visit, but not statues or other gardens', () => {
    const v = make([['keep', 4, 0], ['garden', 2, 5], ['market', 4, 5], ['garden', 0, 5], ['statue', 2, 7]]);
    expect(offerOf(v, 3).appeal).toBeGreaterThan(1); expect(offerOf(v, 3).gives.rest).toBe(5);
    expect(bonusesOf(v.buildings).get(4)).toEqual([]); expect(bonusesOf(v.buildings).get(5)).toEqual([]);
  });
  it('makes room for one more beside a banner, and counts two banners once', () => {
    const v = make([['keep', 4, 0], ['pellYard', 2, 5], ['banner', 4, 5], ['banner', 4, 6]]);
    expect(offerOf(v, 2).places).toBe(TRADES.pellYard.places + 1);
  });
  it('shows the same bonuses before placing as you get after', () => {
    const v = make([['keep', 4, 0], ['smithy', 9, 5], ['stables', 9, 7]]), told = bonusesAt(v, 'armoury', 11, 5);
    expect(told.map((b) => [b.rule, b.to]).sort()).toEqual([['arms', 2], ['arms', v.nextUid]]);
    place(v, 'armoury', 11, 5);
    for (const b of told) expect(bonusesOf(v.buildings).get(b.to)!.some((o) => o.rule === b.rule)).toBe(true);
    // Moving it along by one keeps the bonus, and the preview still shows it.
    expect(bonusesAt(v, 'armoury', 11, 6, 4)).toHaveLength(2);
  });
  it('has words for every effect', () => { for (const b of BONUSES) for (const e of [b.toA, b.toB]) if (e) expect(effectWords(e), b.id).not.toBe(''); });
});

describe('the same seed', () => {
  const play = (seed: number, cuts: number[]): { v: Village; events: VillageEvent[] } => {
    const v = make(TOWN, { seed }), events: VillageEvent[] = [];
    cuts.forEach((n, i) => { events.push(...advance(v, n)); if (i === 0) place(v, 'stables', 9, 7); });
    return { v, events };
  };
  it('plays out the same, however the time is cut up', () => {
    const a = play(7, [500, 2500]), b = play(7, [500, 1, 999, 1500]);
    expect(a.events.length).toBeGreaterThan(50);
    expect(b).toEqual(a);
  });
  it('carries on the same from a copy of its data', () => {
    const { v } = play(3, [700]), copy = JSON.parse(JSON.stringify(v)) as Village;
    expect(advance(copy, 800)).toEqual(advance(v, 800)); expect(copy).toEqual(v);
  });
  it('goes differently with another seed', () => { expect(play(8, [600]).events).not.toEqual(play(7, [600]).events); });
});
