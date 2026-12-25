// Getting ready (src/knights/game/ready.ts): what each rider takes, one spare to swap in the tent, and what is known about the rivals.
import { describe, expect, it } from 'vitest';
import { add, afterEvent, ARMOURY_TUNING, checkArmoury, kitOf, OLD_SET, type Armoury, type Kinds, type Step, type Thing, type ThingSlot } from '../../src/knights/armoury';
import { armouryOpen, chances, choicesFor, doJob, enterCompetition, finish, gameFrom, getReady, isOver, lastSeen, leaveThemToIt, newGame, nextWeek, onThisWeek, othersAt, putOn, saveOf, setsFor, tentIn, toMine, unready, type Asked, type Game, type Place } from '../../src/knights/game';
import { bagOf, currentJoust, isPassing, kitOn, rideNext, TENT_JOBS, wearOf, type Bout, type Competition, type CompetitionId, type Entrant, type Offer } from '../../src/knights/tourney';
import { comfortProblems } from '../../src/knights/ui/rules';
import { READY_CSS } from '../../src/knights/ui/readyStyle';
import { KNIGHTS } from '../../src/art/knights';
import { SLOTS, type Kit } from '../../src/match/joust';
import { signedForGood } from './forGood';
import { ALL_KITS, tilt, wonBy } from './gearBots';

type Extra = Partial<Pick<Thing, 'mend' | 'away' | 'used'>>;
function give<S extends ThingSlot>(g: Game, slot: S, kind: Kinds[S], step: Step = 0, extra: Extra = {}): [Game, string] {
  const { armoury, thing } = add(g.armoury, { slot, kind, step, ...(slot === 'horse' ? { horse: { name: 'Nell', coat: 'grey' as const, since: 1 } } : {}) });
  return [{ ...g, armoury: { ...armoury, things: armoury.things.map((t) => (t.id === thing.id ? { ...t, ...extra } : t)) } }, thing.id];
}
/** Week 4, with only this on. */
function week4(competition: CompetitionId, seed = 11): { game: Game; offer: Offer } {
  let game = signedForGood(newGame({ seed, name: 'Test', colours: 'emerald' }));
  while (game.house.week < 4) game = nextWeek(game);
  const { twist: _, ...first } = onThisWeek(game)[0]!, offer: Offer = { ...first, competition };
  return { offer, game: { ...game, house: { ...game.house, crowns: 900, renown: 90 }, competitions: { ...game.competitions, calendar: [offer] } } };
}
const enter = (g: Game, offer: Offer, ids: readonly string[], asked?: Asked): Game => { const done = enterCompetition(g, offer.id, ids, asked); if (!done.ok) throw new Error(done.message); return toMine(done.game); };
const again = (g: Game): Game => gameFrom(JSON.parse(JSON.stringify(saveOf(g).sections)) as Record<string, unknown>)!;
const IDS = ['torra', 'cael', 'aldous'];

describe('choosing what they wear', () => {
  it('starts in week 4', () => {
    let g = newGame({ seed: 1, name: 'T', colours: 'emerald' });
    while (g.house.week < 4) { expect(armouryOpen(g)).toBe(false); g = nextWeek(g); }
    expect(armouryOpen(g)).toBe(true);
  });

  it('never has one thing in two places, whatever is tapped', () => {
    let { game, offer } = week4('quarterday');
    for (const [slot, kind] of [['armour', 'plate'], ['armour', 'mail'], ['shield', 'curved'], ['shield', 'small'], ['saddle', 'high'], ['horse', 'fast']] as [ThingSlot, never][]) [game] = give(game, slot, kind);
    let asked: Asked = {}, taps = 0;
    const places: Place[] = [...SLOTS, 'spare'];
    for (let i = 0; i < 400; i++) {
      const rider = IDS[(i * 7) % 3]!, place = places[(i * 5) % 6]!, free = choicesFor(game, offer, IDS, asked, rider, place).filter((c) => !c.why);
      const what = free[(i * 13) % free.length]!;
      asked = putOn(game, offer, IDS, asked, rider, place, what); taps++;
      const sets = Object.values(setsFor(game, IDS, asked, true)), out = sets.flatMap(({ spare, lance: _, ...on }) => [...Object.values(on), spare?.id]).filter((id) => id !== undefined);
      expect(new Set(out).size).toBe(out.length);
      // What was tapped is what they have.
      expect(choicesFor(game, offer, IDS, asked, rider, place).find((c) => c.chosen)).toMatchObject({ name: what.name });
    }
    expect(taps).toBe(400);
    const went = enter(game, offer, IDS, asked), turn = went.armoury.things.filter((t) => t.used === 4).map((t) => t.id);
    // Horses and armour are out for the week, the spare ones too.
    const next = choicesFor({ ...went, competitions: { ...went.competitions, running: null } }, offer, ['pip'], {}, 'pip', 'spare');
    for (const c of next) if (c.id && turn.includes(c.id) && (c.slot === 'horse' || c.slot === 'armour')) expect(c.why).toBe('Already been out this week');
  });

  it('greys out what can’t go, and says why', () => {
    let { game, offer } = week4('grudge'), plate: string;
    [game] = give(game, 'shield', 'small', 0, { mend: 5 }); [game] = give(game, 'shield', 'curved', 1, { away: { why: 'upgrading', until: 6 } }); [game, plate] = give(game, 'armour', 'plate');
    const why = (place: Place, asked: Asked = {}): (string | null)[] => choicesFor(game, offer, ['torra', 'cael'], asked, 'torra', place).map((c) => c.why);
    expect(why('shield').sort()).toEqual(['Being worked on, back in 2 weeks', 'Needs mending', null].sort());
    expect(why('armour', { cael: { armour: plate } })).toEqual(['Cael has this one', null].sort((a, b) => Number(a !== null) - Number(b !== null)).reverse());
    expect(why('horse')).toContain('Cael has this one');
  });

  it('keeps a lame horse in mind while something else is changed', () => {
    const { game: g, offer } = week4('grudge'), horse = g.armoury.wearing.torra!.horse!;
    const lame: Game = { ...g, armoury: { ...g.armoury, things: g.armoury.things.map((t) => (t.id === horse ? { ...t, away: { why: 'lame', until: 7 } } : t)) } };
    const asked = putOn(lame, offer, ['torra'], {}, 'torra', 'lance', { slot: 'lance', lance: 'oak' });
    expect(setsFor(lame, ['torra'], asked).torra).toEqual({ lance: 'oak' }); expect(unready(lame, offer, ['torra'], asked, 'torra').horse).toBe('Bramble: Lame, back in 3 weeks');
    const went = enter(lame, offer, ['torra'], asked); expect(went.armoury.wearing.torra).toEqual({ horse, lance: 'oak' });
    expect(getReady(lame, offer, ['torra'])).toEqual({});
  });

  it('has nowhere to swap a spare in a single joust, and doesn’t pack one', () => {
    const { game, offer } = week4('grudge'), asked: Asked = { torra: { spare: { slot: 'lance', lance: 'oak' } } };
    expect(enter(game, offer, ['torra'], asked).competitions.running!.entrants.every((e) => e.spare === undefined)).toBe(true);
  });
});

describe('get them ready', () => {
  it('dresses three in one tap, and leaves whoever is ready alone', () => {
    let { game, offer } = week4('quarterday');
    expect(getReady(game, offer, IDS)).toEqual({});
    let plate: string, high: string; [game, plate] = give(game, 'armour', 'plate', 1); [game, high] = give(game, 'saddle', 'high');
    const asked = getReady(game, offer, IDS), sets = setsFor(game, IDS, asked, true);
    expect(Object.keys(asked)).toEqual(['torra']); expect(sets.torra).toMatchObject({ armour: plate, saddle: high });
    // Nobody takes a teammate's horse, even one who is staying at home.
    expect(sets.torra!.horse).toBe(game.armoury.wearing.torra!.horse); expect(setsFor(game, ['aldous'], getReady(game, offer, ['aldous'])).aldous!.horse).toBeUndefined();
  });

  it('is decent: better than the old set, and no better than looking at who is coming', () => {
    let { game, offer } = week4('grudge');
    for (const slot of ['armour', 'shield', 'saddle'] as const) for (const kind of Object.keys(ARMOURY_TUNING.squire[slot])) [game] = give(game, slot, kind as never);
    [game] = give(game, 'horse', 'fast');
    const kit = kitOf(game.armoury, setsFor(game, ['aldous'], getReady(game, offer, ['aldous'])).aldous);
    const wins = (mine: Kit, foes: readonly Kit[], rides = 3000): number => { let n = 0; for (let i = 0; i < rides; i++) if (wonBy(tilt(i * 7919 + 1, { kit: mine, way: 'own' }, { kit: foes[(i * 31) % foes.length]!, way: 'own' }), 'left')) n++; return (100 * n) / rides; };
    const squire = wins(kit, ALL_KITS); expect(squire).toBeGreaterThan(wins(OLD_SET, ALL_KITS) + 3);
    // Against one rival, some other set the house owns does clearly better.
    const foe = kit, tried = ALL_KITS.filter((_, i) => i % 4 === 0).map((k) => [wins(k, [foe], 200), k] as const).sort((a, b) => b[0] - a[0]).slice(0, 5).map(([, k]) => wins(k, [foe], 2000));
    expect(Math.max(...tried)).toBeGreaterThan(wins(kit, [foe], 2000) + 5);
  }, 30_000);
});

describe('the spare', () => {
  const packed = (): Game => {
    let { game, offer } = week4('cheese'), curved: string, small: string;
    [game, curved] = give(game, 'shield', 'curved', 1); [game, small] = give(game, 'shield', 'small', 1);
    return enter(game, offer, ['torra'], { torra: { ...game.armoury.wearing.torra, shield: curved, spare: { slot: 'shield', id: small } } });
  };
  const toTent = (g: Game): Game => { let at = g; while (!tentIn(at)) at = toMine(leaveThemToIt(at)); return at; };
  const shield = (c: Competition): string | undefined => currentJoust(c)!.riders.left.kit?.shield?.kind;

  it('goes on in the tent, stays on, and can be swapped back', () => {
    let g = toTent(packed()), c = g.competitions.running!;
    expect(shield(c)).toBe('curved'); expect(tentIn(g)!.bag).toMatchObject({ slot: 'shield', piece: { kind: 'small' } });
    g = again(doJob(g, 'swap')); c = g.competitions.running!; expect(shield(c)).toBe('small');
    // Changing your mind puts it back in the bag.
    expect(shield(doJob(g, 'calm').competitions.running!)).toBe('curved');
    g = toTent(toMine(leaveThemToIt(g))); c = g.competitions.running!;
    expect(shield(c)).toBe('small'); expect(bagOf(c, 'torra')!.piece.kind).toBe('curved');
    expect(shield(doJob(g, 'swap').competitions.running!)).toBe('curved');
  });

  it('is only a job for somebody who packed one', () => {
    const { game, offer } = week4('cheese'), g = toTent(enter(game, offer, ['torra']));
    expect(TENT_JOBS).toContain('swap'); expect(tentIn(g)!.bag).toBeNull(); expect(() => doJob(g, 'swap')).toThrow(/packed/);
  });

  it('keeps its own cracks, on or off', () => {
    const e = { id: 'ann', name: 'Ann', house: 'emerald', order: 'Crusader', stats: KNIGHTS.torra.stats, kit: { ...OLD_SET, shield: { kind: 'curved', id: 'a' } }, spare: { slot: 'shield', piece: { kind: 'small', id: 'b' } } } as Entrant;
    const bout = (cracks: number, spurs: number, swapped = false): Bout => ({ label: '', left: 'ann', right: 'bo', winner: 'ann', by: '', score: { left: 1, right: 0 }, fallen: null, worn: { ann: { cracks, spurs } }, toll: { ann: { lances: 1, ...(cracks > 1 ? { split: true as const } : {}) } }, ...(swapped ? { swapped: 'ann' } : {}) });
    const c = (...bouts: Bout[]): Competition => ({ offer: { id: 'x', competition: 'cheese', season: 1, week: 4, seed: 1 }, entrants: [e], mine: ['ann'], calls: [], bouts });
    const one = c(bout(1, 2)); expect(wearOf(one, 'ann')).toEqual({ cracks: 1, spurs: 2 }); expect(wearOf(one, 'ann', true)).toEqual({ cracks: 0, spurs: 2 });
    const two = c(bout(1, 2), bout(2, 3, true)); expect(kitOn(two, 'ann')!.shield!.kind).toBe('small'); expect(wearOf(two, 'ann')).toEqual({ cracks: 2, spurs: 3 }); expect(wearOf(two, 'ann', true)).toEqual({ cracks: 1, spurs: 3 });
    // And each goes on the bill for what happened to it.
    const things = [['a', 'curved', 0], ['b', 'small', 1]].map(([id, kind, step]) => ({ id, slot: 'shield', kind, step, paid: 0, outings: [] })) as unknown as Thing[], a: Armoury = { things, lances: 0, wearing: {}, next: 9 };
    const { bill, armoury } = afterEvent(a, two, { turn: 4, at: 'The Cheese', won: [] });
    expect(bill.map((x) => x.what)).toEqual(['cracked', 'split']); expect(armoury.things.map((t) => [t.id, t.step, t.mend, t.outings.length])).toEqual([['a', 0, 5, 1], ['b', 0, 5, 1]]);
  });

  it('gives the same result and the same bill after closing the game in the tent', () => {
    const play = (close: boolean): unknown => {
      let g = packed();
      while (!isOver(g.competitions.running!)) { if (tentIn(g)) g = doJob(g, 'swap'); if (close) g = again(g); g = toMine(leaveThemToIt(g)); }
      const { game, bill, result } = finish(g); return JSON.parse(JSON.stringify([game.armoury, bill, result])) as unknown;
    };
    expect(play(true)).toEqual(play(false));
  });
});

describe('what the rivals wore last time', () => {
  it('is what their house likes until you have seen them, then what they had on', () => {
    const { game, offer } = week4('quarterday'), them = othersAt(game, offer, ['torra']).filter((r) => !isPassing(r));
    expect(them.length).toBeGreaterThan(3);
    for (const r of them) { const known = lastSeen(game, r.id); if (known) expect(known.from).toBe('taste'); }
    let g = enter(game, offer, ['torra']); const { entrants } = g.competitions.running!;
    while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
    const home = nextWeek(finish(g).game);
    for (const r of them) expect(lastSeen(home, r.id)).toEqual({ from: 'seen', ago: 1, at: 'The Quarter-Day Tourney', kit: entrants.find((e) => e.id === r.id)!.kit });
    expect(checkArmoury(home.armoury)).toBeNull(); expect(again(home).armoury).toEqual(home.armoury);
    expect(checkArmoury({ ...home.armoury, seen: { x: 4 } })).toMatch(/rivals/);
  });

  it('is all the odds go by', () => {
    const { game, offer } = week4('grudge'), [r] = othersAt(game, offer, ['torra']), sure: Kit = { ...OLD_SET, saddle: { kind: 'straps' }, armour: { kind: 'plate' } }, silly: Kit = { ...OLD_SET, shield: { kind: 'small' }, lance: { kind: 'hollow' } };
    const saw = (kit: Kit): number => chances({ ...game, armoury: { ...game.armoury, seen: { [r!.id]: { turn: 3, at: 'x', kit } } } }, offer, ['torra'], 400)!.win;
    expect(isPassing(r!)).toBe(false); expect(saw(silly)).toBeGreaterThan(saw(sure));
  });
});

it('keeps the phone comfort rules', () => expect(comfortProblems(READY_CSS)).toEqual([]));
it('still lets a competition with no spare in it run', () => { const { game, offer } = week4('cheese'); let c = enter(game, offer, ['torra']).competitions.running!; while (!isOver(c)) c = rideNext(c); expect(c.bouts.some((b) => b.swapped)).toBe(false); });
