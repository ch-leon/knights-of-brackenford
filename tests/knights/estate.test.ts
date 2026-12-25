// tests/knights/estate.test.ts — dues, the harvest, the winter, how families feel about it all, and that nobody leaves without saying so.
import { describe, expect, it } from 'vitest';
import { DUES, DUES_IDS, eatenBy, ESTATE_WORDS, feltAfter, grainPrice, HARVEST, harvestOf, HOBB_FURIOUS, isWinter, LEAVING, MOOD_MEANS, weatherOf, WINTER, winterLeft, WORK, type DuesId } from '../../src/knights/estate';
import { FAMILIES, FAMILY_IDS, MOOD, MOOD_MOVES, MOOD_NAMES, MOOD_WORDS, type FamilyId } from '../../src/knights/families';
import { answerAtCourt, buyGrain, CHECKS, duesAt, gameFrom, harvestNow, harvestSupper, larder, leavesOn, moodOf, mouthsIn, newGame, nextWeek, payers, runPays, saveOf, setDues, settlerIn, waitingAtCourt, whyNoSupper, whyNotDues, type Game } from '../../src/knights/game';
import { fedUp } from '../../src/knights/game/estate';
import { moodWord } from '../../src/knights/game/moods';
import { ours, putOnRecord } from '../../src/knights/game/memory';
import { turnOf } from '../../src/knights/house';
import type { PlotId } from '../../src/knights/land';
import { LAND_CSS } from '../../src/knights/ui/screens/land';
import { comfortProblems } from '../../src/knights/ui/rules';
import { gainWords, offerOf } from '../../src/knights/village';
import { play, PLANS } from './gameBots';

const start = (seed = 1): Game => newGame({ seed, name: 'Hill', colours: 'emerald' });
const weeks = (g: Game, n: number): Game => { for (let i = 0; i < n; i++) g = nextWeek(g); return g; };
const rich = (g: Game): Game => ({ ...g, house: { ...g.house, crowns: 5000 } });
/** These families, housed since that turn, with nobody at court to muddle things. */
const with_ = (g: Game, homes: Partial<Record<FamilyId, PlotId | null>>, since = turnOf(g.house)): Game => ({ ...g, court: { ...g.court, waiting: [] }, families: { ...g.families, here: [...g.families.here.filter((s) => s.id === 'hobb'), ...Object.entries(homes).map(([id, plot]) => ({ id: id as FamilyId, since, plot: plot ?? null, ...(plot ? { settled: since } : {}) }))] } });
const at8 = rich(weeks(start(), 8)), two = with_(at8, { tull: 'crooked', reed: 'damp' });
const done = (d: { ok: true; game: Game } | { ok: false; message: string }): Game => { if (!d.ok) throw new Error(d.message); return d.game; };
const sore = (g: Game, id: FamilyId, times = 3): Game => putOnRecord(g, Array.from({ length: times }, () => ({ what: 'hungry' as const, by: ours(g), to: ours(g, id), weight: -3 })));
const again = (g: Game): Game | null => gameFrom(JSON.parse(JSON.stringify(saveOf(g).sections)) as Record<string, unknown>);

describe('dues', () => {
  it('come from every family with a plot but Hobb and anybody furious, and from nobody else', () => {
    expect(payers(two).sort()).toEqual(['reed', 'tull']); expect(duesAt(two)).toBe(2 * DUES.rate.fair);
    expect(payers(with_(at8, { tull: null }))).toEqual([]);
    expect(payers(sore(two, 'tull'))).toEqual(['reed']);
    const without = nextWeek({ ...two, estate: two.estate, families: { ...two.families, here: two.families.here.filter((s) => s.id === 'hobb') } }), paid = (g: Game): number => g.house.lastWeek!.lines.filter((l) => l.text.startsWith('Dues')).reduce((n, l) => n + (l.crowns ?? 0), 0);
    expect(paid(nextWeek(two))).toBe(2 * DUES.rate.fair); expect(paid(without)).toBe(0);
  });
  it('change once a season, from that week, and open again with the next', () => {
    const g = done(setDues(two, 'heavy')); expect(duesAt(g)).toBe(2 * DUES.rate.heavy);
    expect(whyNotDues(g)).not.toBeNull(); expect(setDues(g, 'light')).toMatchObject({ ok: false });
    let n = g; while (n.house.season === 1) n = nextWeek(n);
    expect(whyNotDues(n)).toBeNull();
  });
  it('are felt for as long as they last, up to a point, and forgotten a week at a time', () => {
    const after = (n: number, d: DuesId, felt = 0): number => { for (let i = 0; i < n; i++) felt = feltAfter(felt, d); return felt; };
    expect(after(5, 'heavy')).toBe(-5); expect(after(99, 'heavy')).toBe(-DUES.remembers.heavy); expect(after(99, 'light')).toBe(DUES.remembers.light);
    expect(after(5, 'fair', -5)).toBe(0); expect(after(1, 'fair')).toBe(0); expect(after(1, 'heavy', 6)).toBe(-1);
    // Taking it off for a season doesn't make friends of people you squeezed for two.
    expect(after(12, 'light', -24)).toBe(-12);
  });
});

describe('which dues to take', () => {
  /** Dues, what families make in town and the grain to be bought, over that many seasons, with everybody housed from the start. */
  function made(plots: number, dues: DuesId, seasons: number): number {
    const first = weeks(start(3), 12), land = Object.keys(first.house.land.plots).filter((p) => p !== 'hobb').slice(0, plots) as PlotId[], who = FAMILY_IDS.filter((id) => id !== 'hobb');
    let g = rich(with_(first, Object.fromEntries(land.map((p, i) => [who[i]!, p])), 1)), crowns = 0;
    g = { ...g, house: { ...g.house, land: { ...g.house.land, plots: { ...g.house.land.plots, ...Object.fromEntries(land.map((p) => [p, { owner: 'you', since: 1, why: 'quest' }])) } } }, village: { ...g.village, buildings: [...g.village.buildings, ...(['field', 'mill', 'market'] as const).map((id, i) => ({ id, uid: 900 + i, gx: 1 + i * 5, gy: 1 }))] } };
    g = done(setDues(g, dues));
    for (let i = 0; i < seasons * 12; i++) {
      crowns += duesAt(g) + (g.village.runs ?? []).reduce((n, r) => n + runPays(g, r), 0);
      const { short, price } = larder(g); if (g.house.week === 8 && short) { crowns -= short * price; g = done(buyGrain(g, short)); }
      g = rich({ ...nextWeek(g), court: { ...g.court, waiting: [] } });
    }
    return crowns;
  }
  const best = (plots: number, seasons: number): DuesId => [...DUES_IDS].sort((a, b) => made(plots, b, seasons) - made(plots, a, seasons))[0]!;
  it('is a real choice: light for a few families and a busy town, fair for a lot of land, and heavy for one hard season', () => {
    expect(best(2, 3)).toBe('light'); expect(best(6, 3)).toBe('fair'); expect(best(11, 1)).toBe('heavy');
    expect(made(11, 'heavy', 3)).toBeLessThan(made(11, 'fair', 3) / 2);
  });
  it('costs a house on heavy ones about a family by season three', () => {
    const left = [1, 7920, 15839, 23758, 31677, 39596].map((s) => play(s, 3, PLANS.heavy).game.families.gone.filter((f) => f.why === 'unhappy').length);
    expect(left.reduce((a, b) => a + b, 0) / left.length).toBeGreaterThanOrEqual(0.5);
  }, 60_000);
});

describe('a mood', () => {
  it('is exactly what its reasons come to, for every family in a played game, and each reason can be read', () => {
    for (const plan of ['sensible', 'heavy', 'plain'] as const) {
      const { game } = play(1, 3, PLANS[plan]);
      expect(game.families.here.length).toBeGreaterThan(0);
      for (const { id } of game.families.here) {
        const m = moodOf(game, id), sum = m.reasons.reduce<number>((n, r) => n + r.points, MOOD.start);
        expect(m.now).toBe(Math.max(0, Math.min(100, sum))); expect(m.word).toBe(moodWord(m.now));
        for (const r of m.reasons) { expect(r.points).not.toBe(0); expect(r.text).toMatch(/[.!?\u201d]$/); expect(r.text.length, r.text).toBeLessThanOrEqual(150); expect(r.text).not.toContain('undefined'); }
      }
    }
  }, 60_000);
  it('knows its five words, end to end', () => {
    expect([0, 19, 20, 40, 60, 80, 100].map(moodWord)).toEqual(['furious', 'furious', 'grumbling', 'content', 'settled', 'devoted', 'devoted']);
    for (const w of MOOD_WORDS) { expect(MOOD_NAMES[w]).toBeTruthy(); expect(MOOD_MEANS[w].length).toBeLessThanOrEqual(110); }
    expect(HOBB_FURIOUS.length).toBeLessThanOrEqual(110);
  });
  it('rises for a friend and falls for a foe, and heavy dues only count from when they moved in', () => {
    const [id, friend] = FAMILY_IDS.map((o) => [o, FAMILIES[o].friend] as const).find(([o, f]) => f && f !== 'hobb' && o !== 'hobb')!, [sour, foe] = FAMILY_IDS.map((o) => [o, FAMILIES[o].foe] as const).find(([o, f]) => f && f !== 'hobb' && o !== 'hobb')!;
    expect(moodOf(with_(at8, { [id]: 'crooked', [friend!]: 'damp' }), id).now - moodOf(with_(at8, { [id]: 'crooked' }), id).now).toBe(MOOD.friend);
    expect(moodOf(with_(at8, { [sour]: 'crooked', [foe!]: 'damp' }), sour).now - moodOf(with_(at8, { [sour]: 'crooked' }), sour).now).toBe(MOOD.foe);
    const hard = { ...two, estate: { ...two.estate, dues: 'heavy' as const, felt: -20 } }; expect(moodOf(hard, 'tull').now).toBe(moodOf(two, 'tull').now);
    expect(moodOf(hard, 'hobb').now).toBe(moodOf(two, 'hobb').now);
  });
  it('has a row for everything that can happen to a family', () => { for (const k of ['granted', 'refused', 'unanswered', 'hungry', 'wintered', 'harvestSupper', 'friendGone', 'foeGone'] as const) expect(MOOD_MOVES[k], k).toBeTruthy(); });
});

describe('the harvest', () => {
  it('is soil, hands and fields, by mood and weather, and says where it came from', () => {
    const f = { mood: 'content', grown: 2, soil: true } as const, h = harvestOf([f], 1);
    expect(h).toEqual({ plots: HARVEST.plot, hands: 2 * HARVEST.hand, town: HARVEST.town, weather: 'usual', sacks: HARVEST.plot + 2 * HARVEST.hand + HARVEST.town });
    expect(harvestOf([{ ...f, mood: 'furious' }], 0).sacks).toBe(0);
    const by = MOOD_WORDS.map((mood) => harvestOf([{ ...f, mood }], 0).sacks); expect([...by].sort((a, b) => a - b)).toEqual(by);
    expect(harvestOf([f], 1, 'wet').sacks).toBeLessThan(h.sacks); expect(harvestOf([f], 1, 'golden').sacks).toBeGreaterThan(h.sacks);
    expect([0, 0.5, 0.99].map(weatherOf)).toEqual(['wet', 'usual', 'golden']);
  });
  it('comes in once, in week 9, and the winter eats a sack a mouth a week after it', () => {
    let g = two; expect(g.estate.harvest).toBeNull();
    while (g.house.week <= HARVEST.week) g = nextWeek(g);
    expect(g.estate.harvest?.season).toBe(1); expect(g.house.week).toBe(10);
    const before = g.estate.store, eats = eatenBy(mouthsIn(g), 1), after = nextWeek(g);
    expect(after.estate.store).toBe(Math.max(0, before - eats));
    expect([9, 10, 12, 1].map(isWinter)).toEqual([false, true, true, false]); expect([1, 10, 11, 12].map(winterLeft)).toEqual([3, 3, 2, 1]);
    expect(harvestNow(two, 'golden').sacks).toBeGreaterThan(harvestNow(two).sacks);
  });
  it('runs out if nobody minds the store: everybody goes hungry once that winter, and remembers', () => {
    let g = two; while (g.house.week < 10) g = nextWeek(g);
    g = { ...g, estate: { ...g.estate, store: 0 } }; expect(larder(g).short).toBeGreaterThan(0);
    const was = moodOf(g, 'tull').now, hungry = nextWeek(g), facts = (o: Game): number => o.memory.facts.filter((f) => f.what === 'hungry').length;
    expect(facts(hungry)).toBe(1); expect(was - moodOf(hungry, 'tull').now).toBeGreaterThanOrEqual(MOOD.step * 0.9);
    expect(moodOf(hungry, 'tull').reasons.some((r) => r.points <= -18)).toBe(true); expect(facts(weeks(hungry, 2))).toBe(1);
    const fed = done(buyGrain(rich(g), larder(g).short)); expect(larder(fed).short).toBe(0); expect(facts(weeks(fed, 3))).toBe(0);
  });
  it('costs more the longer you leave it, and never less than nothing', () => {
    expect([8, 10, 11].map(grainPrice)).toEqual([WINTER.price.early, WINTER.price.late, WINTER.price.snow]);
    expect(buyGrain(two, 0)).toMatchObject({ ok: false }); expect(buyGrain({ ...two, house: { ...two.house, crowns: 1 } }, 5)).toMatchObject({ ok: false });
    expect(done(buyGrain(two, 5)).house.crowns).toBe(two.house.crowns - 5 * grainPrice(two.house.week));
  });
  it('can end in a supper, once, that everybody remembers', () => {
    expect(whyNoSupper(two)).not.toBeNull();
    let g = two; while (g.house.week < 10) g = nextWeek(g);
    g = { ...g, estate: { ...g.estate, store: 500 } }; const after = done(harvestSupper(g));
    expect(after.estate.store).toBe(500 - mouthsIn(g)); expect(whyNoSupper({ ...g, estate: { ...g.estate, store: larder(g).needs } })).not.toBeNull(); expect(moodOf(after, 'tull').now).toBeGreaterThan(moodOf(g, 'tull').now); expect(harvestSupper(after)).toMatchObject({ ok: false });
  });
});

describe('work in town', () => {
  it('is done by families who feel like it, one place each until they are devoted, and leaves the knights to train', () => {
    const g = nextWeek({ ...two, village: { ...two.village, buildings: [...two.village.buildings] } }), runs = g.village.runs ?? [];
    expect(new Set(runs.map((r) => r.uid)).size).toBe(runs.length);
    for (const r of runs) { expect(offerOf(g.village, r.uid).places).toBe(0); expect(runPays(g, r)).toBeGreaterThan(0); expect(gainWords(offerOf(g.village, r.uid).gives).length).toBeGreaterThan(0); expect(runs.filter((o) => o.by === r.by).length).toBeLessThanOrEqual(WORK[moodOf(g, r.by as FamilyId).word].places); }
  });
  it('happens in a real game', () => { const { game } = play(1, 2, PLANS.sensible); expect(game.village.runs?.length ?? 0).toBeGreaterThan(0); expect(again(game)).toEqual(game); }, 60_000);
});

describe('leaving', () => {
  const angry = (at = at8): Game => sore(with_(at, { tull: 'crooked' }), 'tull');
  it('starts with somebody furious coming to say so, and nobody goes for at least three weeks after', () => {
    const g = angry(); expect(fedUp(g)).toEqual(['tull']); expect(leavesOn(g, 'tull')).toBeNull();
    let n = nextWeek(g); expect(waitingAtCourt(n).some((v) => v.matter === 'askLeave' && v.who === 'tull')).toBe(true);
    // Nobody answers. That is still a warning, and the Land page says when.
    n = nextWeek(n); const told = n.estate.warned.tull!, goes = leavesOn(n, 'tull')!;
    expect(told).toBeGreaterThan(0); expect(goes - told).toBeGreaterThanOrEqual(LEAVING.notice); expect(goes % 12).toBe(0);
    n = sore(n, 'tull'); while (turnOf(n.house) <= goes) { expect(settlerIn(n, 'tull')).toBeTruthy(); n = nextWeek(sore(n, 'tull', 1)); }
    expect(settlerIn(n, 'tull')).toBeUndefined(); expect(n.families.gone.find((o) => o.id === 'tull')?.why).toBe('unhappy');
  });
  it('is off if they feel better, and never happens to Hobb', () => {
    const n = nextWeek(nextWeek(angry())), kind = { ...n, memory: { ...n.memory, facts: n.memory.facts.filter((f) => f.what !== 'hungry' && f.what !== 'unanswered') } };
    expect(leavesOn(kind, 'tull')).toBeNull(); expect(nextWeek(kind).estate.warned.tull).toBeUndefined();
    let h = sore(at8, 'hobb', 5); expect(fedUp(h)).toEqual([]);
    for (let i = 0; i < 20; i++) h = nextWeek(sore(h, 'hobb', 1));
    expect(settlerIn(h, 'hobb')).toBeTruthy();
  });
  it('can be talked round, for crowns or for everybody', () => {
    const g = nextWeek({ ...angry(), estate: { ...at8.estate, dues: 'heavy' } }), v = waitingAtCourt(g).find((o) => o.matter === 'askLeave')!;
    const paid = answerAtCourt(g, v, 1), less = answerAtCourt(g, v, 0); if (!paid.ok || !less.ok) throw new Error('refused');
    expect(paid.game.house.crowns).toBe(g.house.crowns - LEAVING.amends); expect(moodOf(paid.game, 'tull').now).toBeGreaterThan(moodOf(g, 'tull').now);
    expect(less.game.estate).toMatchObject({ dues: 'fair', changed: g.house.season }); expect(settlerIn(less.game, 'tull')).toBeTruthy();
  });
  it('never comes without a warning at least three weeks before, however the house is run', () => {
    let left = 0;
    for (const [seed, dues] of [[1, 'heavy'], [7920, 'heavy'], [15839, 'heavy'], [23758, 'fair']] as const) {
      let g = start(seed); const warned = new Map<string, number>();
      for (let i = 0; i < 60; i++) {
        const v = waitingAtCourt(g).find((o) => o.matter === 'askWork' || o.matter === 'askShelter' || o.matter === 'askPlot');
        if (v) { const a = answerAtCourt(rich(g), v, 0); if (a.ok) g = a.game; }
        const set = setDues(g, dues); if (set.ok) g = set.game;
        for (const [id, t] of Object.entries(g.estate.warned)) if (!warned.has(id)) warned.set(id, t);
        const was = turnOf(g.house), had = g.families.gone.length; g = nextWeek(g);
        for (const o of g.families.gone.slice(had)) if (o.why === 'unhappy') { left++; expect(warned.has(o.id), o.id).toBe(true); expect(was - warned.get(o.id)!).toBeGreaterThanOrEqual(LEAVING.notice); }
        for (const id of [...warned.keys()]) if (g.estate.warned[id as FamilyId] === undefined) warned.delete(id);
      }
    }
    expect(left).toBeGreaterThan(0);
  }, 60_000);
});

describe('saves', () => {
  it('carry all of it, open without it, and are refused when it makes no sense', () => {
    const g = done(setDues(sore(two, 'tull'), 'heavy')); expect(again(g)).toEqual(g);
    const { estate: _, ...old } = saveOf(two).sections; expect(gameFrom(old as Record<string, unknown>)?.estate).toMatchObject({ dues: 'fair', store: 0 });
    for (const bad of [{ dues: 'cruel' }, { store: -1 }, { felt: 0.5 }, { harvest: { sacks: 3 } }, { warned: { tull: 'soon' } }]) expect(CHECKS.estate!({ ...two.estate, ...bad }), JSON.stringify(bad)).not.toBeNull();
    expect(CHECKS.estate!(two.estate)).toBeNull();
  });
});

describe('the Land page', () => {
  it('keeps the phone comfort rules, and words that fit three to a row', () => {
    expect(comfortProblems(LAND_CSS)).toEqual([]);
    for (const d of DUES_IDS) expect(ESTATE_WORDS.dues[d].about.length).toBeLessThanOrEqual(110);
  });
});
