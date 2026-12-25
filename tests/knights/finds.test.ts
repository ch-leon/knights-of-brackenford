// What quests bring home (src/knights/armoury/finds.ts, src/knights/game/finds.ts): one of each, one odd rule each, and never lost.
import { describe, expect, it } from 'vitest';
import { gearArt, livery } from '../../src/art/knights';
import { add, afterEvent, ARMOURY_TUNING, bringIn, checkArmoury, dressFor, EMPTY, FIND_IDS, findEffects, FINDS, kitOf, kitWords, mend, nameOf, theFind, upgradeOf, whyNotUse, workDone, type Armoury, type FindId } from '../../src/knights/armoury';
import { alreadyHas, choicesFor, dressPlaces, enterCompetition, gameFrom, getReady, mendedIn, mendThing, newGame, nextWeek, onThisWeek, putOn, saveOf, sellThing, setsFor, type Game } from '../../src/knights/game';
import { bringHome } from '../../src/knights/game/finds';
import { knightIn, overallOf } from '../../src/knights/house';
import { QUEST_IDS, questDef, startQuests } from '../../src/knights/quests';
import type { Competition, Entrant, Offer } from '../../src/knights/tourney';
import { asJouster } from '../../src/knights/tourney/sports';
import { rewardWords } from '../../src/knights/ui/screens/quests';
import { ridePass, simulateJoust, startJoust, type Jouster, type JoustMatch, type Kit, type Step } from '../../src/match/joust';
import { worthOf } from './findBots';
import { signedForGood } from './forGood';

const STEPS: readonly Step[] = [0, 1, 2];
const start = (seed = 11): Game => signedForGood(newGame({ seed, name: 'Test', colours: 'emerald' }));
const weeksOn = (g: Game, n: number): Game => (n > 0 ? weeksOn(nextWeek(g), n - 1) : g);
const again = (g: Game): Game => gameFrom(JSON.parse(JSON.stringify(saveOf(g).sections)) as Record<string, unknown>)!;
const TORRA = { id: 'torra', name: 'Torra' };
const gearOf = (id: FindId) => QUEST_IDS.map((q) => questDef(q).gear).find((g) => g?.find === id)!;
const holding = (find: FindId, step: Step = 0): Armoury => { const a = bringIn(EMPTY, find, { by: 'ann', name: 'Ann', turn: 1 }); return { ...a, things: a.things.map((t) => ({ ...t, step })) }; };
const kitWith = (find: FindId, step: Step = 0): Kit => { const a = holding(find, step); return kitOf(a, { [FINDS[find].slot]: a.things[0]!.id }, 'ann'); };
const stats = { strength: 55, speed: 55, defense: 55, melee: 55, nerve: 55 };
const rider = (id: string, kit: Kit, more = 0): Jouster => ({ id, name: id, house: 'emerald', stats: Object.fromEntries(Object.entries(stats).map(([s, n]) => [s, n + more])) as unknown as typeof stats, kit, effects: findEffects(kit) });

describe('the finds', () => {
  it('has a quest for each, and no quest that pays something unheard of', () => {
    expect(QUEST_IDS.flatMap((q) => questDef(q).gear?.find ?? []).sort()).toEqual([...FIND_IDS].sort());
  });
  it('says what each does at every step, has a picture of it, and gives every rule an id of its own', () => {
    const ids = FIND_IDS.flatMap((id) => findEffects(kitWith(id)).map((e) => e.id)); expect(new Set(ids).size).toBe(ids.length); expect(ids.length).toBeGreaterThanOrEqual(FIND_IDS.length);
    for (const id of FIND_IDS) for (const step of STEPS) {
      const { about, name } = FINDS[id], a = holding(id, step);
      expect(about(step).length, about(step)).toBeLessThan(150); expect(kitWords(kitWith(id, step)).toLowerCase()).toContain(name.toLowerCase());
      expect(nameOf(a.things[0]!)).toMatch(step ? /^(Fine|Master) [a-z]/ : /^[A-Z]/); expect(checkArmoury(a)).toBeNull();
      expect(gearArt(FINDS[id].slot, id, step, livery('emerald')).data.some((n) => n !== 0)).toBe(true);
      // An upgrade has to change something you can read, unless the shield itself is all there is to better.
      if (step && id !== 'crossed') expect(about(step)).not.toBe(about((step - 1) as Step));
    }
  });
  it('goes on the rider, and only on the one who has it', () => {
    const who = { id: 'ann', name: 'Ann', house: 'emerald', order: 'Crusader', stats: { strength: 1, speed: 1, defense: 1, melee: 1, piety: 1, archery: 1 }, traits: [] } as unknown as Entrant;
    for (const id of FIND_IDS) expect(asJouster({ ...who, kit: kitWith(id) }).effects?.map((e) => e.name)).toContain(FINDS[id].name);
    expect(asJouster({ ...who, kit: kitOf(EMPTY) }).effects).toBeUndefined();
  });
  it('makes itself felt: every rule comes up sooner or later, in words with nobody missing from them', () => {
    for (const id of FIND_IDS) {
      const kit = { ...kitOf(EMPTY), ...Object.fromEntries(Object.entries(kitWith(id)).filter(([s]) => s === FINDS[id].slot)) };
      const said = Array.from({ length: 400 }, (_, seed) => simulateJoust({ seed, left: rider('left', kit), right: rider('right', kitOf(EMPTY), 5) })).flatMap((m) => m.passes.flatMap((p) => p.fired));
      for (const e of findEffects(kit)) expect(said.some((f) => f.id === e.id), e.id).toBe(true);
      for (const f of said) expect(f.text).not.toMatch(/[{}]/);
    }
  });
  it('keeps the promise on the shield under the X: no crack on the first pass, ever', () => {
    const kit = { ...kitOf(EMPTY), shield: kitWith('crossed').shield! };
    let later = 0;
    for (let seed = 0; seed < 600; seed++) {
      let m: JoustMatch = startJoust({ seed, left: rider('left', kit), right: rider('right', { ...kitOf(EMPTY), lance: { kind: 'oak' } }) });
      m = ridePass(m, {}); expect(m.passes[0]!.strikes.right.outcome).not.toBe('crack');
      if (!m.verdict) { m = ridePass(m, {}); if (m.passes[1]!.strikes.right.outcome === 'crack') later++; }
    }
    expect(later).toBeGreaterThan(20);
  });
  it('is never worth more than about three wins in a hundred, however well made, and never costs any', () => {
    // 5000 of the same rides with and without. The figures in the docs are from findBots.ts, with more.
    for (const id of FIND_IDS) { const w = worthOf(id, 2, 5000), up = w.with - w.without; expect(up, id).toBeGreaterThan(0.2); expect(up, id).toBeLessThan(4.3); }
  }, 60_000);
});

describe('bringing one home', () => {
  const found = (id: FindId, g: Game = start()): Game => bringHome(g, gearOf(id), TORRA);
  it('puts it in the armoury with the name of whoever led, gives nobody any points, and says so', () => {
    for (const id of FIND_IDS) {
      const g = start(), after = found(id, g), t = theFind(after.armoury, id)!;
      expect(t).toMatchObject({ find: id, found: { by: 'torra', name: 'Torra' }, step: 0 });
      expect(after.house.knights).toEqual(g.house.knights); expect(after.house.crowns).toBe(g.house.crowns);
      expect(after.house.diary.lines.some((l) => l.text.includes(gearOf(id).name))).toBe(true);
      // Whoever found it has it on, without being asked, and keeps their horse.
      expect(setsFor(after, ['torra', 'cael'])).toMatchObject({ torra: { [FINDS[id].slot]: t.id, ...(g.armoury.wearing['torra']?.horse ? { horse: g.armoury.wearing['torra'].horse } : {}) } });
      expect(theFind(again(after).armoury, id)).toEqual(t);
    }
  });
  it('gives somebody who has never been dressed both the find and a free horse', () => {
    const a = add(bringIn(EMPTY, 'helm', { by: 'new', name: 'New', turn: 1 }), { slot: 'horse', kind: 'fast', horse: { name: 'Nell', coat: 'grey', since: 1 } }).armoury;
    expect(dressFor(a, ['new'], 2, ['new'])).toEqual({ new: { treasure: 'thing-1', horse: 'thing-2' } }); expect(dressFor(a, ['other'], 2, ['new', 'other'])).toEqual({ other: { horse: 'thing-2' } });
  });
  it('never has two: the second is a copy, which is sold, and the board says so before you go', () => {
    const one = found('horn'), two = found('horn', one), gets = alreadyHas(one, gearOf('horn'))!;
    expect(alreadyHas(start(), gearOf('horn'))).toBeNull(); expect(gets).toBeGreaterThan(0);
    expect(two.armoury).toEqual(one.armoury); expect(two.house.crowns - one.house.crowns).toBe(gets);
    const r = { kind: 'gear', amount: 1, gear: gearOf('horn') } as const;
    expect(rewardWords(r)).toBe('the horn that waits its turn'); expect(rewardWords(r, gets)).toBe(`${gets} more crowns, because you already have the horn that waits its turn`);
    // Once it has been sold, it's out there again.
    const done = sellThing(one, theFind(one.armoury, 'horn')!.id); if (!done.ok) throw new Error(done.message);
    expect(alreadyHas(done.game, gearOf('horn'))).toBeNull();
    expect(checkArmoury({ ...one.armoury, things: [...one.armoury.things, { ...theFind(one.armoury, 'horn')!, id: 'thing-99' }] })).toMatch(/only one/);
  });
  it('comes home by itself when the quest is won, and only then', () => {
    const wins = { yes: 0, no: 0 };
    for (let seed = 1; seed <= 25; seed++) {
      let g: Game = { ...start(seed), quests: { ...startQuests(seed), out: [{ offer: { id: 'q', questId: 'toe', since: 1, lastWeek: 2 }, party: [{ ...TORRA, title: 'Torra' }] as never, chance: 0.5, leftWeek: 1, backWeek: 2 } as never] } };
      g = nextWeek(g);
      const home = g.quests.news.find((n) => n.kind === 'returned'), has = theFind(g.armoury, 'chalice') !== undefined;
      if (home?.kind !== 'returned') continue;
      expect(has).toBe(home.success); wins[has ? 'yes' : 'no']++;
      expect(overallOf(knightIn(g.house, 'torra')!)).toBeLessThan(80);
    }
    expect(wins.yes).toBeGreaterThan(3); expect(wins.no).toBeGreaterThan(3);
  });
  it('leaves the points of a find from before where they are', () => {
    const g = start(), old: Game = { ...g, house: { ...g.house, knights: g.house.knights.map((k) => (k.id === 'torra' ? { ...k, stats: { ...k.stats, piety: k.stats.piety + 3 }, finds: [{ name: 'Saint Odd\'s spare chalice', like: 'chalice' }] } : k)) } };
    const now = again(old); expect(now.house.knights).toEqual(old.house.knights);
    expect(theFind(now.armoury, 'chalice')).toBeUndefined();
  });
});

describe('looking after one', () => {
  /** One joust, in which these things happened to Ann. */
  const after = (find: FindId, step: Step, toll: object, fallen: string | null = null) => {
    const a = holding(find, step), c = { offer: { competition: 'pigfair', seed: 1 }, mine: ['ann'], entrants: [{ id: 'ann', name: 'Ann', kit: kitWith(find, step) }], bouts: [{ left: 'ann', right: 'bo', fallen, toll: { ann: { lances: 0, ...toll } } }] } as unknown as Competition;
    return afterEvent(a, c, { turn: 5, at: 'the Pig Fair', won: [] });
  };
  it('breaks a treasure when its rider falls on it, and never otherwise', () => {
    for (const id of FIND_IDS.filter((f) => FINDS[f].slot === 'treasure')) {
      expect(after(id, 0, {}, 'bo').armoury.things[0]!.mend).toBeUndefined();
      const { armoury, bill } = after(id, 1, {}, 'ann'); expect(armoury.things[0]).toMatchObject({ mend: ARMOURY_TUNING.mend.treasure, step: 1 }); expect(bill).toHaveLength(1);
    }
  });
  it('never loses one, however many pieces it is in', () => {
    expect(after('eggshell', 0, { split: true }).armoury.things).toMatchObject([{ step: 0, mend: ARMOURY_TUNING.mend.split }]);
    expect(after('eggshell', 2, { split: true }).armoury.things).toMatchObject([{ step: 1, mend: ARMOURY_TUNING.mend.split }]);
  });
  it('takes three weeks to mend, and none of the smith\'s time', () => {
    const a = holding('hat'), broken: Armoury = { ...a, things: [{ ...a.things[0]!, mend: 8 }] }, sent = mend(broken, 'thing-1', 5).armoury;
    for (const turn of [5, 6, 7]) expect(whyNotUse(workDone(sent, turn).things[0]!, turn), `${turn}`).toMatch(/Being mended/);
    expect(whyNotUse(workDone(sent, 8).things[0]!, 8)).toBeNull();
    // The village smith has time for one. He has it all still.
    const g = start(), more = add(bringIn(g.armoury, 'hat', { by: 'torra', name: 'Torra', turn: 1 }), { slot: 'shield', kind: 'small' }), hat = theFind(more.armoury, 'hat')!;
    const both: Game = { ...g, armoury: { ...more.armoury, things: more.armoury.things.map((t) => (t.horse ? t : { ...t, mend: 5 })) } };
    expect([mendedIn(both, hat.id), mendedIn(both, more.thing.id)]).toEqual([3, 1]);
    const done = mendThing(both, hat.id); if (!done.ok) throw new Error(done.message);
    expect(mendThing(done.game, more.thing.id).ok).toBe(true);
    // Nobody has to say anything, either: by the next morning both are being seen to.
    const later = nextWeek(both).armoury; expect(theFind(later, 'hat')!.away?.why).toBe('mending'); expect(later.things.find((t) => t.id === more.thing.id)!.mend).toBeUndefined();
  });
  it('can be made better like anything else, and goes out once a week', () => {
    for (const id of FIND_IDS) { expect(upgradeOf(holding(id).things[0]!)!.crowns).toBeGreaterThan(0); expect(upgradeOf(holding(id, 2).things[0]!)).toBeNull(); }
    expect(whyNotUse({ ...holding('key').things[0]!, used: 4 }, 4)).toMatch(/Already been out/);
  });
});

describe('getting ready with one', () => {
  const week4 = (): { game: Game; offer: Offer } => { const g = weeksOn(start(), 3), { twist: _, ...first } = onThisWeek(g)[0]!, offer: Offer = { ...first, competition: 'quarterday' }; return { offer, game: { ...g, house: { ...g.house, crowns: 900, renown: 90 }, competitions: { ...g.competitions, calendar: [offer] } } }; };
  it('has a place of its own once there is something to put in it, for one rider at a time', () => {
    const { game, offer } = week4(), ids = ['torra', 'cael']; expect(dressPlaces(game, offer)).not.toContain('treasure');
    const g = bringHome(game, gearOf('horn'), TORRA), horn = theFind(g.armoury, 'horn')!; expect(dressPlaces(g, offer)).toContain('treasure');
    expect(choicesFor(g, offer, ids, {}, 'torra', 'treasure')).toMatchObject([{ id: horn.id, chosen: true, find: 'horn', notes: [{ text: 'Torra found it' }] }, { name: 'Nothing', chosen: false }]);
    expect(choicesFor(g, offer, ids, {}, 'cael', 'treasure')).toMatchObject([{ id: horn.id, why: 'Torra has this one' }, { name: 'Nothing', why: null, chosen: true }]);
    const none = putOn(g, offer, ids, {}, 'torra', 'treasure', { slot: 'treasure' }), his = putOn(g, offer, ids, none, 'cael', 'treasure', { slot: 'treasure', id: horn.id });
    expect(setsFor(g, ids, his)).toMatchObject({ cael: { treasure: horn.id } }); expect(setsFor(g, ids, his)['torra']!.treasure).toBeUndefined();
    expect(choicesFor(g, offer, ids, {}, 'torra', 'spare').some((c) => c.slot === 'treasure')).toBe(false);
    const gone = enterCompetition(g, offer.id, ids, his); if (!gone.ok) throw new Error(gone.message);
    expect(gone.game.competitions.running!.entrants.find((e) => e.id === 'cael')!.kit!.treasure).toMatchObject({ find: 'horn', id: horn.id });
    expect(again(gone.game).competitions.running).toEqual(gone.game.competitions.running);
  });
  it('is shared out by the squire, and left with whoever usually has it', () => {
    const { game, offer } = week4(), g = bringHome(bringHome(game, gearOf('horn'), TORRA), gearOf('key'), TORRA), asked = getReady(g, offer, ['cael', 'torra']), sets = setsFor(g, ['cael', 'torra'], asked);
    expect(new Set([sets['cael']!.treasure, sets['torra']!.treasure]).size).toBe(2); expect(sets['torra']!.treasure).toBeDefined(); expect(sets['cael']!.treasure).toBeDefined();
  });
});
