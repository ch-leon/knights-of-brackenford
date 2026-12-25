// The house's own things (src/knights/armoury), and the joust that reads them (src/match/joust/kit.ts).
import { describe, expect, it } from 'vitest';
import { frameCount, KNIGHTS, type State } from '../../src/art/knights';
import { HEADINGS, isoKnightFrame } from '../../src/art/knights/iso';
import { add, afterEvent, ARMOURY_TUNING, COAT_KIND, dressed, dressFor, dueNow, EMPTY, kitOf, moveIn, nameOf, OLD_SET, plainKit, takeOut, upgradeOf, whyNotUse, type Armoury, type Thing, type ThingSlot } from '../../src/knights/armoury';
import { checkArmoury } from '../../src/knights/armoury/check';
import { gearPops, gearSummary } from '../../src/knights/joust/gearTalk';
import { CHECKS, enterCompetition, finish, gameFrom, isOver, newGame, nextWeek, onThisWeek, rideCall, riderIn, saveOf, setsFor, toMine, whyNotEnter, type Game } from '../../src/knights/game';
import { hire, letGo } from '../../src/knights/house';
import { makeRecruit } from '../../src/knights/people';
import { currentJoust, nextJoust, rideOut, type Bout, type Competition, type Entrant, type Toll } from '../../src/knights/tourney';
import { attack, GEAR, gearCredits, gearStory, isSplit, knobsOf, ridePass, simulateJoust, SLOTS, startJoust, type Jouster, type JoustMatch, type Kit, type Slot } from '../../src/match/joust';
import { signedForGood } from './forGood';
import { ALL_KITS, atStep, rankSets, stepAgainst, tilt } from './gearBots';

const START = { seed: 11, name: 'Test', colours: 'emerald' } as const;
const stats = { strength: 55, speed: 50, defense: 52, melee: 58, nerve: 45 };
const jouster = (id: string, kit?: Kit): Jouster => ({ id, name: id, house: 'emerald', stats, ...(kit ? { kit } : {}) });
const PLAIN: Kit = { ...OLD_SET };
/** The goose joust of week 1, with Torra in it. */
const goose = (g: Game = signedForGood(newGame(START)), id = 'torra'): Game => { const done = enterCompetition(g, onThisWeek(g)[0]!.id, [id]); if (!done.ok) throw new Error(done.message); return toMine(done.game); };
const again = (g: Game): Game => gameFrom(JSON.parse(JSON.stringify(saveOf(g).sections)) as Record<string, unknown>)!;
const own = (a: Armoury, id: string): Thing => a.things.find((t) => t.id === id)!;

describe('the joust with gear in it', () => {
  it('leaves a joust without any exactly as it was', () => {
    // Ridden before there was any gear, and written down.
    const said = Array.from({ length: 12 }, (_, seed) => { const m = simulateJoust({ seed, left: jouster('a'), right: jouster('b') }); return `${m.verdict!.winner[0]}${m.score.left}-${m.score.right}`; });
    expect(said).toMatchInlineSnapshot(`
      [
        "r2-5",
        "l4-3",
        "l5-0",
        "l4-3",
        "r4-5",
        "l7-4",
        "l5-6",
        "r3-5",
        "r2-7",
        "r1-7",
        "r4-9",
        "l5-2",
      ]
    `);
    const m = simulateJoust({ seed: 3, left: jouster('a'), right: jouster('b') });
    expect(m.passes.every((p) => p.held === undefined)).toBe(true); expect(gearStory(m).flat()).toEqual([]);
  });

  it('gives nobody a set that beats everything, and no kind that always helps', () => {
    for (const step of [0, 2] as const) expect(rankSets(step, ['own'], 120, 2000).best[0], `step ${step}`).toBeLessThan(61);
    for (const slot of SLOTS) for (const kind of GEAR[slot]) {
      const won = stepAgainst(0, 0, 4000, { [slot]: { kind } });
      expect(won, `${slot} ${kind}`).toBeGreaterThan(45); expect(won, `${slot} ${kind}`).toBeLessThan(55);
    }
  }, 30_000);

  it('makes an upgrade worth having, whoever makes the calls', () => {
    for (const way of ['own', 'high', 'spur'] as const) { const won = stepAgainst(2, 0, 8000, {}, way); expect(won, way).toBeGreaterThan(55); expect(won, way).toBeLessThan(61); }
  }, 30_000);

  it('makes only the good side of a thing better at each step', () => {
    for (const slot of SLOTS) for (const kind of GEAR[slot]) {
      const [plain, fine, master] = ([0, 1, 2] as const).map((step) => knobsOf(slot, { kind, step }) as Record<string, number>);
      expect(fine, `${slot} ${kind}`).not.toEqual(plain); expect(master, `${slot} ${kind}`).not.toEqual(fine);
      for (const [what, x] of Object.entries(plain!)) if (what !== 'strike' && ['aim', 'nerve', 'force', 'spur', 'guard', 'dodge', 'slip', 'first'].includes(what)) { if (x < 0) expect(master![what], `${slot} ${kind} ${what}`).toBe(x); else expect(master![what]).toBeGreaterThanOrEqual(x); }
    }
  });

  it('keeps a rider in straps on their horse, and one in a high saddle once', () => {
    let saved = 0;
    for (let seed = 0; seed < 400; seed++) {
      const m = simulateJoust({ seed, left: jouster('a', { ...PLAIN, saddle: { kind: 'straps' } }), right: jouster('b', { ...PLAIN, lance: { kind: 'oak' }, saddle: { kind: 'high' } }) });
      expect(m.passes.some((p) => p.fallen === 'left')).toBe(false);
      const holds = m.passes.filter((p) => p.held?.includes('right')).length; expect(holds).toBeLessThanOrEqual(1); saved += holds;
    }
    expect(saved).toBeGreaterThan(5);
  });

  it('has riders fall about as often as they did before', () => {
    const falls = (kits: boolean): number => Array.from({ length: 3000 }, (_, i) => tilt(i, { kit: kits ? ALL_KITS[i % 243]! : undefined, way: 'own' }, { kit: kits ? ALL_KITS[(i * 31) % 243]! : undefined, way: 'own' })).filter((m) => m.verdict!.by === 'unhorsing').length / 3000;
    expect(Math.abs(falls(true) - falls(false))).toBeLessThan(0.08);
  });

  it('gets no good out of a shield in two pieces', () => {
    const them = (kit: Kit) => ({ who: jouster('b', kit), condition: { cracks: 2, spurs: 0 }, call: 'high' as const }), me = { who: jouster('a', PLAIN), condition: { cracks: 0, spurs: 0 }, call: 'high' as const };
    const { shield, ...none } = PLAIN; expect(shield).toBeDefined();
    expect(attack(me, them(PLAIN), false)).toEqual(attack(me, them(none), false));
  });

  it('says which thing mattered, and only when it did', () => {
    let told = 0;
    for (let seed = 0; seed < 60; seed++) {
      let m: JoustMatch = startJoust({ seed, left: jouster('Ann', ALL_KITS[(seed * 7) % 243]), right: jouster('Bo', ALL_KITS[(seed * 13) % 243]) });
      while (!m.verdict) {
        const next = ridePass(m), pops = gearPops(m, next); told += pops.length;
        expect(new Set(pops.map((p) => p.side)).size).toBe(pops.length); expect(pops.length > 0).toBe(gearCredits(m, next).length > 0);
        for (const p of pops) expect(p.text.length).toBeLessThan(45);
        m = next;
      }
      expect(gearSummary(m).length).toBeLessThanOrEqual(2);
    }
    expect(told).toBeGreaterThan(60);
  });
});

describe('whose things they are', () => {
  it('starts a new house with Bramble and Pudding, under Torra and Cael', () => {
    const g = newGame(START), { things, wearing } = g.armoury;
    expect(things.map((t) => [t.horse!.name, t.kind])).toEqual([['Bramble', 'heavy'], ['Pudding', 'steady']]);
    expect(wearing).toEqual({ torra: { horse: things[0]!.id }, cael: { horse: things[1]!.id } });
    expect(checkArmoury(g.armoury)).toBeNull();
  });

  it('never gets a thing from anybody coming or going', () => {
    let g = signedForGood({ ...newGame(START), house: { ...newGame(START).house, crowns: 9000, renown: 500 } });
    const had = g.armoury.things;
    for (let i = 0; i < 6; i++) {
      const r = { ...makeRecruit(i), mount: { name: `Freebie ${i}`, coat: 'black' as const } }, done = hire(g.house, r);
      if (!done.ok) break;
      g = nextWeek({ ...g, house: done.house });
      const gone = letGo(g.house, g.house.knights[g.house.knights.length - 1]!.id);
      if (gone.ok) g = nextWeek({ ...g, house: gone.house });
    }
    expect(g.armoury.things.map((t) => t.id)).toEqual(had.map((t) => t.id));
    expect(Object.keys(g.armoury.wearing).every((id) => g.house.knights.some((k) => k.id === id))).toBe(true);
  });

  it('opens a save from before, with its horses and its finds', () => {
    const g = newGame(START), { armoury: _, ...sections } = saveOf(g).sections as Record<string, unknown>;
    const house = { ...g.house, knights: g.house.knights.map((k) => ({ ...k, mount: { ...k.mount, name: `${k.name}’s horse` }, stats: { ...k.stats, melee: k.stats.melee + 3 } })) };
    const old = gameFrom(JSON.parse(JSON.stringify({ ...sections, house })) as Record<string, unknown>)!;
    expect(old.armoury.things).toHaveLength(ARMOURY_TUNING.moveIn);
    expect(old.armoury.things.every((t) => t.kind === COAT_KIND[t.horse!.coat])).toBe(true);
    expect(old.house.knights.map((k) => k.stats.melee)).toEqual(house.knights.map((k) => k.stats.melee));
    for (const [id, check] of Object.entries(CHECKS)) expect(check(old[id as keyof Game]), id).toBeNull();
    // And once it has been saved like that, nobody brings any more.
    expect(again(old).armoury).toEqual(old.armoury);
  });

  it('has a set for everybody, however broke', () => {
    const g = signedForGood(newGame(START)), poor = { ...g, armoury: EMPTY, house: { ...g.house, crowns: 0 } }, [offer] = onThisWeek(poor);
    for (const k of poor.house.knights) { expect(whyNotEnter(poor, offer!, [k.id])).toBeNull(); expect(kitOf(EMPTY, setsFor(poor, [k.id])[k.id])).toEqual(PLAIN); }
  });
});

describe('who wears what', () => {
  const horses = moveIn([{ id: 'a', mount: { name: 'One', coat: 'grey' } }, { id: 'b', mount: { coat: 'bay' } }], 1), one = horses.things[0]!.id;
  it('gives each thing to one rider, and the old set to the rest', () => {
    const asked = { a: { horse: one }, b: { horse: one } };
    expect(dressFor(horses, ['a', 'b'], 1, ['a', 'b'], asked)).toEqual({ a: { horse: one }, b: {} });
    expect(dressFor(horses, ['b', 'a'], 1, ['a', 'b'])).toEqual({ b: {}, a: { horse: one } });
    // The rider has left, so the horse is going spare.
    expect(dressFor(horses, ['b'], 1, ['b'])).toEqual({ b: { horse: one } });
  });
  it('sends a horse out once a week, and remembers whose it is while it is lame', () => {
    const out = takeOut(horses, dressFor(horses, ['a'], 4, ['a']), 4);
    expect(whyNotUse(own(out, one), 4)).toBe('Already been out this week'); expect(whyNotUse(own(out, one), 5)).toBeNull();
    const lame: Armoury = { ...out, things: out.things.map((t) => ({ ...t, away: { why: 'lame', until: 8 } })) }, on = dressFor(lame, ['a'], 5, ['a']);
    expect(on).toEqual({ a: {} }); expect(whyNotUse(own(lame, one), 5)).toBe('Lame, back in 3 weeks'); expect(whyNotUse(own(lame, one), 8)).toBeNull();
    expect(dressFor(takeOut(lame, on, 5), ['a'], 8, ['a'])).toEqual({ a: { horse: one } });
  });
  it('asks half the price again for Fine, and all of it again for Master', () => {
    const { thing } = add(EMPTY, { slot: 'armour', kind: 'plate' });
    expect(upgradeOf(thing)).toEqual({ step: 1, crowns: 45, weeks: 1 }); expect(upgradeOf({ ...thing, step: 1 })).toEqual({ step: 2, crowns: 90, weeks: 3 }); expect(upgradeOf({ ...thing, step: 2 })).toBeNull();
    expect(upgradeOf(horses.things[0]!)).toMatchObject({ crowns: 45 }); expect(upgradeOf('lances', 0)).toMatchObject({ crowns: 30 }); expect(upgradeOf('lances', 1)).toMatchObject({ crowns: 60 });
    expect(nameOf({ ...thing, step: 1 })).toBe('Fine plate');
  });
  it('sends rivals out in the same things every time, on the horse they are drawn on', () => {
    expect(plainKit(5, 'rival-1-0', 'black', 'blunt')).toEqual(plainKit(5, 'rival-1-0', 'black', 'blunt'));
    expect(plainKit(5, 'rival-1-0', 'black', 'blunt').horse).toEqual({ kind: 'heavy' });
    const sets = Array.from({ length: 200 }, (_, i) => plainKit(5, `r${i}`, 'bay', 'blunt')); expect(sets.filter((k) => k.lance!.kind === 'oak').length).toBeGreaterThan(100); expect(sets.filter((k) => k.lance!.kind !== 'oak').length).toBeGreaterThan(20);
  });
});

describe('what an event breaks', () => {
  const all = (step: 0 | 1 | 2): { a: Armoury; on: Record<string, string> } => {
    let a = EMPTY; const on: Record<string, string> = {};
    for (const [slot, kind] of [['horse', 'heavy'], ['armour', 'plate'], ['shield', 'curved'], ['saddle', 'high']] as [ThingSlot, never][]) { const got = add(a, { slot, kind, step, ...(slot === 'horse' ? { horse: { name: 'Nell', coat: 'bay', since: 1 } } : {}) }); a = got.armoury; on[slot] = got.thing.id; }
    return { a, on };
  };
  const event = (a: Armoury, on: Record<string, string>, tolls: readonly Toll[], cracks = 0): Competition => ({
    offer: { id: 'x', competition: 'pigfair', season: 1, week: 2, seed: 1 }, mine: ['ann'], calls: [],
    entrants: [{ id: 'ann', name: 'Ann', house: 'emerald', order: 'Crusader', stats: KNIGHTS.torra.stats, kit: kitOf(a, { ...on, lance: 'oak' }) } as Entrant],
    bouts: tolls.map((t): Bout => ({ label: '', left: 'ann', right: 'bo', winner: 'ann', by: '', score: { left: 1, right: 0 }, fallen: null, worn: { ann: { cracks, spurs: 0 } }, toll: { ann: t } })),
  });
  const about = { turn: 2, at: 'The Pig Fair', won: ['ann'] };

  it('drops a Fine shield a step, and loses a Plain one', () => {
    for (const step of [0, 1] as const) {
      const { a, on } = all(step), { armoury, bill } = afterEvent(a, event(a, on, [{ lances: 2, split: true }, { lances: 1 }]), about), shield = armoury.things.find((t) => t.id === on.shield);
      if (step) expect(shield).toMatchObject({ step: 0, mend: 5 }); else expect(shield).toBeUndefined();
      expect(bill.map((x) => x.what)).toEqual(['lances', 'split']); expect(bill[0]).toMatchObject({ count: 3, crowns: 9 }); expect(dueNow(bill)).toBe(9);
      expect(checkArmoury(armoury)).toBeNull();
    }
  });
  it('sends cracks, dents and a high saddle to the smith, and writes it all down', () => {
    const { a, on } = all(0), { armoury, bill } = afterEvent(a, event(a, on, [{ lances: 0, held: true, dented: true }], 1), about);
    expect(bill.map((x) => [x.what, x.crowns])).toEqual([['cracked', 5], ['saddle', 6], ['dented', 6]]); expect(dueNow(bill)).toBe(0);
    expect(whyNotUse(own(armoury, on.armour!), 3)).toBe('Needs mending'); expect(whyNotUse(own(armoury, on.horse!), 3)).toBeNull();
    expect(own(armoury, on.horse!).outings).toEqual([{ turn: 2, rider: 'Ann', at: 'The Pig Fair', won: true }]);
  });
  it('never breaks the old set', () => {
    expect(afterEvent(EMPTY, { ...event(EMPTY, {}, [{ lances: 3, split: true, held: true, dented: true }], 2), entrants: [{ ...event(EMPTY, {}, []).entrants[0]!, kit: PLAIN }] }, about)).toEqual({ armoury: EMPTY, bill: [] });
  });
});

describe('in the house game', () => {
  const withGear = (): Game => {
    let g = signedForGood(newGame(START));
    const got: Record<string, string> = { horse: g.armoury.things[0]!.id };
    for (const [slot, kind] of [['armour', 'plate'], ['shield', 'curved'], ['saddle', 'high']] as [ThingSlot, never][]) { const { armoury, thing } = add(g.armoury, { slot, kind, step: 1 }); g = { ...g, armoury }; got[slot] = thing.id; }
    return { ...g, armoury: { ...g.armoury, wearing: { torra: { ...got, lance: 'oak' } } } };
  };

  it('writes down what everybody rode in, and rides it', () => {
    const g = goose(withGear()), c = g.competitions.running!, m = currentJoust(c)!;
    expect(c.entrants.every((e) => e.kit)).toBe(true); expect(m.riders.left.kit).toMatchObject({ armour: { kind: 'plate', step: 1 }, lance: { kind: 'oak' } });
    const shown = riderIn(g, c, 'torra'); expect(shown.mount.coat).toBe('bay'); expect(shown.look).toMatchObject({ armour: 'plate', lance: 'oak', saddle: 'high', made: { armour: 1 } });
  });

  it('gives the same result and the same bill after closing the game anywhere', () => {
    const play = (close: boolean): { game: Game; bill: unknown } => {
      let g = goose(withGear());
      while (!isOver(g.competitions.running!)) { g = rideCall(g, 'high').game; if (close) g = again(g); if (!nextJoust(g.competitions.running!)?.yours) g = toMine(g); }
      const { game, bill } = finish(close ? again(g) : g); return { game, bill };
    };
    const a = play(false), b = play(true);
    expect(b.bill).toEqual(a.bill); expect(b.game.armoury).toEqual(a.game.armoury); expect(b.game.house.crowns).toBe(a.game.house.crowns);
    expect(a.game.competitions.finished[0]!.bill ?? []).toEqual(a.bill);
  });

  it('finishes a competition from before there was gear as it would have gone', () => {
    const g = goose(), c = g.competitions.running!, bare = { ...c, entrants: c.entrants.map(({ kit: _, ...e }) => e) }, half = { ...c, entrants: c.entrants.map(({ kit, ...e }, i) => (i ? { ...e, kit: kit! } : e)) };
    expect(rideOut(half).bouts).toEqual(rideOut(bare).bouts); expect(rideOut(bare).bouts[0]!.toll).toBeUndefined();
  });

  it('draws every kind of thing, differently, inside the frame', () => {
    const cropped = ({ data: d, w, h }: { data: Uint8ClampedArray; w: number; h: number }): boolean => { for (let x = 0; x < w; x++) if (d[x * 4 + 3] || d[((h - 1) * w + x) * 4 + 3]) return true; for (let y = 0; y < h; y++) if (d[y * w * 4 + 3] || d[(y * w + w - 1) * 4 + 3]) return true; return false; };
    const draw = (kit: Kit, heading: (typeof HEADINGS)[number], state: State = 'lanceCharge', frame = 4) => isoKnightFrame({ knight: dressed(KNIGHTS.torra, kit), house: 'emerald', heading, state, frame });
    for (const heading of HEADINGS) {
      for (const slot of SLOTS) expect(new Set(GEAR[slot].map((kind) => draw({ ...PLAIN, [slot]: { kind } }, heading).data.join())).size, `${slot} ${heading}`).toBe(3);
      for (const slot of ['armour', 'shield', 'lance', 'horse', 'saddle'] as Slot[]) expect(new Set(([0, 1, 2] as const).map((step) => draw(atStep(PLAIN, { [slot]: step }), heading).data.join())).size, `${slot} steps ${heading}`).toBe(3);
      for (const lance of GEAR.lance) for (const state of ['idle', 'lanceCharge', 'cheer'] as State[]) for (let f = 0; f < frameCount(state); f += 2) expect(cropped(draw(atStep({ ...PLAIN, lance: { kind: lance }, armour: { kind: 'plate' }, saddle: { kind: 'high' } }, 2), heading, state, f)), `${lance} ${state} ${f}`).toBe(false);
    }
    expect(dressed(KNIGHTS.torra, PLAIN, { split: true }).look.shield).toBeUndefined(); expect(isSplit({ cracks: 2, spurs: 0 })).toBe(true);
  });
});
