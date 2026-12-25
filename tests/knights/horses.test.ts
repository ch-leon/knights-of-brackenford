// Horses as animals (src/knights/armoury/horses.ts), and what the house game does about them (src/knights/game/horses.ts).
import { describe, expect, it } from 'vitest';
import { ageOf, checkArmoury, dressFor, habitOf, HABITS, HORSE_TUNING, horseLegs, horseNotes, horsesAfter, horsesWeek, horseText, horseWords, inLastSeason, kitOf, knowsRider, moveIn, onlyKnow, rollHorse, whyNotUse, type Armoury, type HorseSelf, type Thing } from '../../src/knights/armoury';
import { choicesFor, comingHome, enterCompetition, finish, gameFrom, getReady, horseWarnings, isOver, latest, leaveThemToIt, newGame, nextWeek, onThisWeek, putOn, rivalHorsesDied, rivalsOf, saveOf, setsFor, toMine, whyLoyal, type Game } from '../../src/knights/game';
import { knightIn, turnOf } from '../../src/knights/house';
import { atSupper } from '../../src/knights/game';
import type { Bout, Competition, Entrant } from '../../src/knights/tourney';
import { attack, simulateJoust, type Jouster, type Kit } from '../../src/match/joust';
import { makeRng } from '../../src/utils/rng';
import { signedForGood } from './forGood';

const START = { seed: 11, name: 'Test', colours: 'emerald' } as const;
const stable = (horse: Partial<HorseSelf> = {}, thing: Partial<Thing> = {}): Armoury => {
  const a = moveIn([{ id: 'ann', mount: { name: 'Nell', coat: 'bay' } }], 1), [t] = a.things;
  return { ...a, things: [{ ...t!, ...thing, horse: { ...t!.horse!, habit: 'sighs', ...horse } }] };
};
const nell = (a: Armoury): Thing => a.things[0]!;
/** Ann's day out on Nell, or on whatever the village lent. */
const day = (a: Armoury, seed: number, jousts = 1, competition: Competition['offer']['competition'] = 'pigfair', lent = false): Competition => ({
  offer: { id: 'x', competition, season: 1, week: 2, seed }, mine: ['ann'], calls: [],
  entrants: [{ id: 'ann', name: 'Ann', house: 'emerald', order: 'Crusader', stats: {}, kit: kitOf(a, lent ? {} : { horse: a.things[0]!.id }, 'ann') } as unknown as Entrant],
  bouts: Array.from({ length: jousts }, (): Bout => ({ label: '', left: 'ann', right: 'bo', winner: 'ann', by: '', score: { left: 1, right: 0 }, fallen: null, toll: { ann: { lances: 0 } } })),
});
const about = { turn: 2, at: 'The Pig Fair' };
/** The first event, by its seed, that ends like this. */
const seedWhere = (a: Armoury, what: string, jousts = 1): number => { for (let s = 0; s < 20000; s++) if (horsesAfter(a, day(a, s, jousts), about).news.some((n) => n.what === what)) return s; throw new Error(`never ${what}`); };
const SAFE = (a: Armoury): number => { for (let s = 0; ; s++) if (!horsesAfter(a, day(a, s), about).news.some((n) => n.what !== 'knows')) return s; };

describe('who a horse is', () => {
  it('has an age, one habit and a last season, always the same ones', () => {
    for (let i = 0; i < 200; i++) {
      const h = rollHorse(makeRng(i), 40, ['Turnip']), { habit: _, ...older } = h;
      expect(h.name).not.toBe('Turnip'); expect(ageOf(h, 40)).toBeGreaterThanOrEqual(4); expect(ageOf(h, 40)).toBeLessThanOrEqual(7);
      expect(habitOf(older)).toBe(habitOf(older)); expect(HABITS[habitOf(older)]).toBeDefined();
      let last = 0; while (!inLastSeason(h, last * 12 + 40)) last++;
      expect(last).toBeLessThanOrEqual(6); expect(horseWords(h, last * 12 + 40)).toHaveLength(3);
    }
    expect(ageOf({ name: 'A', coat: 'bay', since: -30 }, 1)).toBe(7);
  });
  it('goes to the field after five to seven seasons, and says so a season before', () => {
    let a = stable(), told = 0;
    for (let turn = 1; a.things.length; turn++) {
      const { armoury, news } = horsesWeek(a, { turn, lastOfSeason: turn % 12 === 0 }); a = armoury;
      if (news[0]?.what === 'old') told = turn;
      if (news[0]?.what === 'retired') { expect(turn - told).toBe(12); expect(turn).toBeGreaterThanOrEqual(60); expect(turn).toBeLessThanOrEqual(84); expect(a.wearing).toEqual({}); expect(a.field).toEqual([{ id: 'thing-1', name: 'Nell', coat: 'bay', turn }]); }
    }
    expect(told).toBeGreaterThan(0); expect(checkArmoury(a)).toBeNull();
  });
});

describe('what riding does to a horse', () => {
  it('counts each horse only for the jousts it was in, when a spare was swapped in', () => {
    const one = stable(), two: Armoury = { ...one, things: [nell(one), { ...nell(one), id: 'thing-2', horse: { ...nell(one).horse!, name: 'Dot' } }, { ...nell(one), id: 'thing-3', horse: { ...nell(one).horse!, name: 'Moth' } }] };
    const c = day(two, 0, 2), swapped: Competition = { ...c, entrants: [{ ...c.entrants[0]!, spare: { slot: 'horse', piece: kitOf(two, { horse: 'thing-2' }).horse! } }], bouts: [c.bouts[0]!, { ...c.bouts[1]!, swapped: 'ann' }] };
    let seen = 0;
    for (let seed = 0; seed < 40; seed++) {
      const { armoury, news } = horsesAfter(two, { ...swapped, offer: { ...c.offer, seed } }, about);
      if (news.length) continue;
      seen++; expect(armoury.things.map((t) => [t.horse!.tired ?? 0, t.horse!.together?.['ann'] ?? 0])).toEqual([[30, 7], [30, 7], [0, 6]]);
    }
    expect(seen).toBeGreaterThan(20);
  });
  it('tires it like a knight, and a week at home mends it', () => {
    let a = stable();
    const words: string[] = [];
    for (let i = 0; i < 3; i++) { a = horsesAfter(a, day(a, SAFE(a)), about).armoury; words.push(horseLegs(nell(a))); }
    expect(words).toEqual(['fine', 'tired', 'spent']);
    expect(whyNotUse(nell(a), 3)).toMatch(/Spent/);
    a = horsesWeek({ ...a, things: [{ ...nell(a), used: 2 }] }, { turn: 2, lastOfSeason: false }).armoury; expect(horseLegs(nell(a))).toBe('spent');
    a = horsesWeek(a, { turn: 3, lastOfSeason: false }).armoury; expect(horseLegs(nell(a))).toBe('tired');
  });
  it('starts a Tired horse as if it had been spurred once, and makes nothing else of it', () => {
    const stats = { strength: 55, speed: 50, defense: 52, melee: 58, nerve: 45 }, who = (kit: Kit): Jouster => ({ id: 'a', name: 'a', house: 'emerald', stats, kit }), them = { who: who({}), condition: { cracks: 0, spurs: 0 }, call: 'high' as const };
    const heft = (tired: boolean, spurs: number, call: 'spur' | 'high', kind: 'fast' | 'steady' = 'fast'): number => attack({ who: who({ horse: { kind, ...(tired ? { tired: true } : {}) } }), condition: { cracks: 0, spurs }, call }, them, false).heft;
    expect(heft(true, 0, 'spur')).toBeCloseTo(heft(false, 1, 'spur')); expect(heft(true, 0, 'high')).toBe(heft(false, 0, 'high'));
    expect(heft(true, 0, 'spur', 'steady')).toBeLessThan(heft(false, 0, 'spur', 'steady'));
  });
  it('gets to know somebody, which helps them a little and nobody else', () => {
    let a: Armoury = { ...stable({ together: {} }) }, news: string[] = [];
    for (let i = 0; i < HORSE_TUNING.knows; i++) { expect(knowsRider(nell(a), 'ann')).toBe(false); const done = horsesAfter(a, day(a, SAFE(a)), about); a = { ...done.armoury, things: [{ ...nell(done.armoury), horse: { ...nell(done.armoury).horse!, tired: 0 } }] }; news = done.news.map((n) => n.what); }
    expect(news).toEqual(['knows']); expect(knowsRider(nell(a), 'ann')).toBe(true); expect(knowsRider(nell(a), 'bo')).toBe(false);
    expect(kitOf(a, { horse: 'thing-1' }, 'ann').horse).toMatchObject({ known: true }); expect(kitOf(a, { horse: 'thing-1' }, 'bo').horse!.known).toBeUndefined();
    expect(knowsRider(nell(onlyKnow(a, ['bo'])), 'ann')).toBe(false);
    for (const kind of ['fast', 'steady', 'heavy'] as const) {
      const stats = { strength: 55, speed: 55, defense: 55, melee: 55, nerve: 55 }, won = (known: boolean): number => Array.from({ length: 4000 }, (_, seed) => simulateJoust({ seed, left: { id: 'a', name: 'a', house: 'x', stats, kit: { horse: { kind, ...(known ? { known: true } : {}) } } }, right: { id: 'b', name: 'b', house: 'y', stats, kit: { horse: { kind: 'steady' } } } })).filter((m) => m.verdict!.winner === 'left').length / 40;
      const more = won(true) - won(false); expect(more, kind).toBeGreaterThanOrEqual(0); expect(more, kind).toBeLessThan(4);
    }
  });
  it('lames about one in 25 for three whole weeks, and fewer who watch their feet', () => {
    const lamed = (a: Armoury): number => Array.from({ length: 6000 }, (_, s) => horsesAfter(a, day(a, s), about).news).filter((n) => n.some((x) => x.what === 'lame')).length / 6000;
    expect(lamed(stable())).toBeGreaterThan(0.032); expect(lamed(stable())).toBeLessThan(0.048); expect(lamed(stable({ habit: 'careful' }))).toBeLessThan(0.028);
    const a = stable(), { armoury } = horsesAfter(a, day(a, seedWhere(a, 'lame')), about);
    expect(whyNotUse(nell(armoury), 3)).toBe('Lame, back in 3 weeks'); expect(whyNotUse(nell(armoury), 5)).toBe('Lame, back next week'); expect(whyNotUse(nell(armoury), 6)).toBeNull();
  });
  it('makes a habit do what it says', () => {
    const tired = (habit: HorseSelf['habit'], at: 'grand' | 'pigfair'): number => { const a = stable({ habit: habit! }); return nell(horsesAfter(a, day(a, SAFE(a), 1, at), about).armoury).horse!.tired!; };
    expect(tired('drums', 'grand')).toBeGreaterThan(tired('drums', 'pigfair')); expect(tired('sighs', 'grand')).toBe(tired('sighs', 'pigfair'));
    const rested = (habit: HorseSelf['habit']): number => nell(horsesWeek(stable({ habit: habit!, tired: 60 }), { turn: 2, lastOfSeason: false }).armoury).horse!.tired!;
    expect(rested('sleeper')).toBeLessThan(rested('sighs'));
    const after = (habit: HorseSelf['habit'], n: number): boolean => knowsRider(nell(stable({ habit: habit!, together: { ann: n } })), 'ann');
    expect([after('shadow', 4), after('sighs', 5), after('sighs', 6), after('biter', 8), after('biter', 9)]).toEqual([true, false, true, false, true]);
  });
});

describe('dying', () => {
  const died = (a: Armoury, tries = 40000, turn = 2): number => Array.from({ length: tries }, (_, s) => horsesAfter(a, day(a, s), { ...about, turn }).news).filter((n) => n.some((x) => x.what === 'died')).length / tries;
  const OLD = 6 * 12;
  it('is rare on a rested horse, four times likelier on a Tired one, and twice that in the last season', () => {
    const { rested, tired } = HORSE_TUNING.dies;
    expect(tired / rested).toBe(4); expect(HORSE_TUNING.lastSeason).toBe(2);
    expect(died(stable())).toBeGreaterThan(rested * 0.7); expect(died(stable())).toBeLessThan(rested * 1.3);
    expect(died(stable({ tired: 60 }))).toBeGreaterThan(tired * 0.8); expect(died(stable({ tired: 60 }))).toBeLessThan(tired * 1.2);
    expect(inLastSeason(nell(stable()).horse!, OLD)).toBe(true); expect(died(stable(), 40000, OLD)).toBeGreaterThan(rested * 1.6);
  }, 30_000);
  it('never happens to a village horse, which only goes lame', () => {
    const a = stable(), all = Array.from({ length: 3000 }, (_, s) => horsesAfter(a, day(a, s, 3, 'pigfair', true), about));
    expect(new Set(all.flatMap((x) => x.news.map((n) => n.what)))).toEqual(new Set(['lentLame'])); expect(all.every((x) => x.armoury === a)).toBe(true);
  });
  it('takes the horse out of the stable and puts a stone in the field', () => {
    const a = stable({ tired: 60 }), { armoury, news } = horsesAfter(a, day(a, seedWhere(a, 'died')), about);
    expect(armoury.things).toEqual([]); expect(armoury.wearing).toEqual({}); expect(armoury.field).toEqual([{ id: 'thing-1', name: 'Nell', coat: 'bay', turn: 2, died: true }]);
    expect(news).toMatchObject([{ what: 'died', knew: ['ann'], risked: 'tired' }]); expect(horseText(news[0]!)).toBe('Nell died under Ann at the Pig Fair'); expect(checkArmoury(armoury)).toBeNull();
  });
  it('is never risked on a Tired horse unless you ask for it, and is always warned about', () => {
    const a = stable({ tired: 60 });
    expect(dressFor(a, ['ann'], 2, ['ann'])).toEqual({ ann: {} }); expect(dressFor(a, ['ann'], 2, ['ann'], { ann: { horse: 'thing-1' } })).toEqual({ ann: { horse: 'thing-1' } });
    const said = (t: Armoury, turn: number): string[] => horseNotes(nell(t), { id: 'bo', name: 'Bo' }, turn).filter((n) => n.tone === 'bad').map((n) => n.text);
    expect(said(stable(), 2)).toEqual([]); expect(said(a, 2)[0]).toMatch(/Tired.*four times/); expect(said(stable(), OLD)[0]).toMatch(/last season.*twice/); expect(said(a, OLD)[0]).toMatch(/Tired.*last season.*eight times/);
  });
});

describe('in the house game', () => {
  const fresh = (): Game => signedForGood(newGame(START));
  const again = (g: Game): Game => gameFrom(JSON.parse(JSON.stringify(saveOf(g).sections)) as Record<string, unknown>)!;
  const withBramble = (g: Game, horse: Partial<HorseSelf>): Game => ({ ...g, armoury: { ...g.armoury, things: g.armoury.things.map((t, i) => (i ? t : { ...t, horse: { ...t.horse!, ...horse } })) } });
  /** Torra's first event with these dice, on Bramble whatever state Bramble is in. */
  const ride = (g: Game, seed: number, close = false): ReturnType<typeof finish> => {
    const offer = onThisWeek(g)[0]!, set = { ...g, competitions: { ...g.competitions, calendar: g.competitions.calendar.map((o) => (o.id === offer.id ? { ...o, seed } : o)) } };
    const done = enterCompetition(set, offer.id, ['torra'], { torra: g.armoury.wearing['torra']! }); if (!done.ok) throw new Error(done.message);
    let at = toMine(done.game);
    while (!isOver(at.competitions.running!)) { if (close) at = again(at); at = leaveThemToIt(at); }
    return finish(close ? again(at) : at);
  };
  const deadly = (g: Game): number => { for (let s = 1; s < 5000; s++) if (ride(g, s).horses.some((h) => h.what === 'died')) return s; throw new Error('Bramble is immortal'); };
  const tired = withBramble(fresh(), { tired: 60 }), seed = deadly(tired);

  it('gives the same horse the same end after closing the game anywhere', () => {
    for (const s of [seed, seed + 1, seed + 2]) { const a = ride(tired, s), b = ride(tired, s, true); expect(b.horses).toEqual(a.horses); expect(b.game.armoury).toEqual(a.game.armoury); }
  });
  it('is felt by the rider, twice as much if it was a risk, and remembered', () => {
    const { game } = ride(tired, seed), torra = knightIn(game.house, 'torra')!, why = whyLoyal(game, torra).find((r) => r.text.includes('Bramble'))!;
    expect(why.points).toBe(-12); expect(why.text).toMatch(/^You sent Bramble out Tired or in its last season, and it died under Torra, who knew it well\. Season 1, week 1\.$/);
    // Rested, on the same dice, it lived; and one that dies rested costs half of that.
    const calm = withBramble(fresh(), {}), rested = whyLoyal(ride(calm, deadly(calm)).game, torra).find((r) => r.text.includes('Bramble'))!;
    expect(rested).toMatchObject({ points: -6, text: 'Bramble died under Torra, who knew it well. Season 1, week 1.' });
  });
  it('is in the paper, plainly, with no parade and no jokes at supper about the day', () => {
    const { game } = ride(tired, seed), f = game.competitions.finished[0]!; expect(f.mourns).toBe(true); expect(comingHome(game, f)).toBeNull();
    const next = nextWeek(game), paper = latest(next)!;
    expect(paper.lead.kind).toBe('horse'); expect(paper.lead.under).toContain('Bramble died under Torra at Trial by Joust'); expect(paper.others.every((o) => !['win', 'fall', 'loss', 'unhorsing'].includes(o.kind))).toBe(true);
    expect(next.house.lastWeek!.lines.some((l) => l.what === 'horse' && l.knightId === 'torra')).toBe(true);
    expect(atSupper(next)?.id ?? '').not.toMatch(/^(fell|won|mixed|lost)\./); expect(again(next).armoury).toEqual(next.armoury);
  });
  it('warns before a Tired or old horse goes, and says when one is staying at home', () => {
    const offer = onThisWeek(fresh())[0]!;
    expect(horseWarnings(fresh(), offer, ['torra'])).toEqual([{ tone: 'good', text: 'Bramble knows Torra.' }]);
    expect(horseWarnings(tired, offer, ['torra'])).toEqual([{ tone: 'bad', text: 'Bramble is Tired and stays at home. Torra has the village horse.' }]);
    expect(horseWarnings(tired, offer, ['torra'], { torra: tired.armoury.wearing['torra']! })[0]!.text).toMatch(/four times/);
    expect(horseWarnings(withBramble(fresh(), { since: -80 }), offer, ['torra'])[0]!.text).toMatch(/last season/);
  });
  it('keeps a Tired horse at home when only something else was changed', () => {
    const offer = onThisWeek(fresh())[0]!, bramble = tired.armoury.wearing['torra']!.horse!, only = putOn(tired, offer, ['torra'], {}, 'torra', 'lance', { slot: 'lance', lance: 'long' });
    expect(setsFor(tired, ['torra'], only)['torra']).toEqual({}); expect(only['torra']!.horse).toBe(bramble);
    expect(setsFor(tired, ['torra'], getReady(tired, offer, ['torra']))['torra']!.horse).toBeUndefined();
    const named = putOn(tired, offer, ['torra'], only, 'torra', 'horse', { slot: 'horse', id: bramble });
    expect(setsFor(tired, ['torra'], named)['torra']!.horse).toBe(bramble); expect(horseWarnings(tired, offer, ['torra'], named)[0]!.text).toMatch(/four times/);
    expect(choicesFor(tired, offer, ['torra'], {}, 'torra', 'horse').find((c) => c.id === bramble)!.notes[0]).toMatchObject({ tone: 'bad' });
  });
  it('lets a rival house remember who was at the other end', () => {
    const { game } = ride(fresh(), 1), them = rivalsOf(game)[0]!, rider = them.riders[0]!, c = { ...day(stable(), 1), mine: ['torra'], bouts: [{ ...day(stable(), 1).bouts[0]!, left: 'torra', right: rider.id }] };
    const after = rivalHorsesDied(game, c, [{ what: 'died', horse: 'Plum', rider: { id: rider.id, name: rider.name } }]), fact = after.memory.facts[after.memory.facts.length - 1]!;
    expect(fact).toMatchObject({ what: 'rivalHorse', about: 'Plum', to: { house: them.house, people: [rider.id] }, by: { people: ['torra'] } }); expect(after.memory.names[rider.id]).toBe(rider.name);
    expect(rivalHorsesDied(game, { ...c, mine: [] }, [{ what: 'died', horse: 'Plum', rider: { id: rider.id, name: rider.name } }])).toBe(game);
  });
  it('rests everybody each week, and opens a save from before horses were anybody', () => {
    const g = nextWeek(withBramble(fresh(), { tired: 60 })); expect(g.armoury.things[0]!.horse!.tired).toBe(35);
    const { field: _, ...was } = g.armoury, old = again({ ...g, armoury: { ...was, things: was.things.map((t) => ({ ...t, horse: { name: t.horse!.name, coat: t.horse!.coat, since: 1 } })) } });
    expect(checkArmoury(old.armoury)).toBeNull(); expect(turnOf(nextWeek(old).house)).toBe(3);
  });
});
