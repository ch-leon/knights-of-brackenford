// Oaths with small print (src/knights/people/oaths.ts, src/knights/game/oaths.ts): who asks for one, what breaks each, and what an argument costs.
import { describe, expect, it } from 'vitest';
import { signedForGood } from './forGood';
import { CHECKS, gameFrom, asksFor, hireSworn, makeUp, OPENS, newGame, nextWeek, oathOn, refusesOath, saveOf, SCREENS, sendParty, takeOn, wouldBreak, enterCompetition, type Game } from '../../src/knights/game';
import { knightIn, letGo, nameOffers, trainingRate, turnOf, type HouseKnight } from '../../src/knights/house';
import { EARNED_NAMES, isOathId, makeRecruit, OATH_IDS, OATH_TEXT, oathOf, OATHS, sulking, TRAITS, ORDERS, type Facts, type OathId, type Recruit, type Sworn } from '../../src/knights/people';
import type { Offer } from '../../src/knights/tourney';

const startNew = (seed = 7): Game => { const g = signedForGood(newGame({ seed, name: 'House Test', colours: 'lastlight-teal' })); return { ...g, house: { ...g.house, crowns: 5000, renown: 50 } }; };
const start = startNew;
const weeksOn = (g: Game, n: number): Game => (n > 0 ? weeksOn(nextWeek(g), n - 1) : g);
const must = <T extends { ok: true; game: Game } | { ok: false; message: string }>(done: T): Game => { if (!done.ok) throw new Error(done.message); return done.game; };
const why = (done: { ok: true } | { ok: false; message: string }): string => (done.ok ? 'allowed' : done.message);
/** A knight of the house living by an oath sworn last week. */
const sworn = (g: Game, id: string, oath: OathId, more: Partial<Sworn> = {}): Game => ({ ...g, house: { ...g.house, knights: g.house.knights.map((k): HouseKnight => (k.id === id ? { ...k, oath: { id: oath, since: turnOf(g.house) - 1, saved: 40, ...more } } : k)) } });
const oathIn = (g: Game, id: string): Sworn => knightIn(g.house, id)!.oath!;
const news = (g: Game): string[] => g.house.lastWeek!.lines.filter((l) => l.what === 'news').map((l) => l.text);
/** Put just these on this week's calendar. */
const only = (g: Game, ...ids: Offer['competition'][]): Game => ({ ...g, competitions: { ...g.competitions, calendar: ids.map((competition, i) => ({ id: `t${i}-${competition}`, competition, season: g.house.season, week: g.house.week, seed: 5 + i })) } });
const enterIn = (g: Game, competition: string, ids: string[]): Game => must(enterCompetition(g, g.competitions.calendar.find((o) => o.competition === competition)!.id, ids));
/** Somebody on the board who wants this. */
const asking = (g: Game, id: OathId): { game: Game; recruit: Recruit } => {
  for (let seed = 1; ; seed++) {
    const recruit = makeRecruit(seed);
    if (oathOf(recruit)?.id === id) return { recruit, game: { ...g, hiring: { ...g.hiring, candidates: [{ recruit, weeksLeft: 3, since: 1 }] } } };
  }
};

describe('who asks for what', () => {
  const crowd = Array.from({ length: 1500 }, (_, i) => makeRecruit(i * 7919 + 3)), offers = crowd.map((r) => ({ r, o: oathOf(r) }));
  it('is about three strangers in five, every oath comes up, and it always saves money', () => {
    const asked = offers.filter(({ o }) => o);
    expect(asked.length / crowd.length).toBeGreaterThan(0.5);
    expect(asked.length / crowd.length).toBeLessThan(0.7);
    expect(new Set(asked.map(({ o }) => o!.id)).size).toBe(OATH_IDS.length);
    for (const { r, o } of asked) { expect(o!.fee).toBeGreaterThan(0); expect(o!.fee + o!.saved).toBe(r.fee); expect(o!.saved).toBeGreaterThan(0); }
  });
  it('never makes nonsense, and leans towards their traits', () => {
    const known = new Set<string>([...TRAITS.map((t) => t.id), ...ORDERS]);
    for (const id of OATH_IDS) for (const t of [...(OATH_TEXT[id].likes ?? []), ...(OATH_TEXT[id].not ?? [])]) expect(known).toContain(t);
    for (const { r, o } of offers) if (o) for (const n of OATH_TEXT[o.id].not ?? []) { expect(r.order).not.toBe(n); expect(r.traits).not.toContain(n); }
    const share = (list: typeof offers): number => list.filter(({ o }) => o?.id === 'pies').length / list.length, pie = offers.filter(({ r }) => r.traits.includes('works-for-pie'));
    expect(share(pie)).toBeGreaterThan(2 * share(offers));
  });
  it('says it without guessing at anybody', () => {
    for (const { says, rule, broken } of Object.values(OATH_TEXT)) {
      for (const text of [says, rule, broken]) expect(text).not.toMatch(/\b(he|she|him|her|hers|himself|herself)\b/i);
      expect(broken).toContain('{name}'); expect(rule).toMatch(/\.$/);
    }
  });
});

describe('each oath', () => {
  const calm: Facts = { order: 'Templar', others: [{ id: 'a', order: 'Squire' }], rode: [], rodeLastWeek: false, idle: 1, quest: null, hurt: false, weeks: 2, on: [], owed: false, creatures: 0, buildings: [], obeying: false };
  const war = { id: 'q', kind: 'war' as const };
  const cases: Record<OathId, { breaks: Partial<Facts>[]; keeps: Partial<Facts>[] }> = {
    archers: { breaks: [{ others: [{ id: 'b', order: 'Archer' }] }], keeps: [{}] },
    only: { breaks: [{ others: [{ id: 'b', order: 'Templar' }] }], keeps: [{}] },
    crowd: { breaks: [{ others: Array.from({ length: OATHS.crowd }, (_, i) => ({ id: `${i}`, order: 'Squire' as const })) }], keeps: [{ others: Array.from({ length: OATHS.crowd - 1 }, (_, i) => ({ id: `${i}`, order: 'Squire' as const })) }] },
    creatures: { breaks: [{ creatures: 1 }], keeps: [{}] },
    decrees: { breaks: [{ obeying: true }], keeps: [{}] },
    paid: { breaks: [{ owed: true }], keeps: [{}] },
    pies: { breaks: [{ on: ['pies'], rode: ['goose'] }, { on: ['pies'], quest: war }], keeps: [{ on: ['pies'] }, { on: ['pies'], rode: ['pies'] }, { rode: ['goose'] }] },
    farm: { breaks: [{ rode: ['goose'] }, { rode: ['pigfair'] }], keeps: [{ rode: ['cheese'], on: ['goose'] }] },
    melee: { breaks: [{ rode: ['melee'] }], keeps: [{ on: ['melee'] }] },
    poetry: { breaks: [{ rode: ['poetry'] }], keeps: [{ on: ['poetry'] }] },
    wars: { breaks: [{ quest: war }], keeps: [{ quest: { id: 'q', kind: 'search' } }] },
    rest: { breaks: [{ rodeLastWeek: true, rode: ['goose'] }], keeps: [{ rodeLastWeek: true }, { rode: ['goose'] }] },
    idle: { breaks: [{ idle: OATHS.idle }], keeps: [{ idle: OATHS.idle - 1 }, { idle: 9, rode: ['goose'] }, { idle: 9, hurt: true }, { idle: 9, quest: war }] },
    quarterday: { breaks: [{ on: ['quarterday'] }], keeps: [{}, { on: ['quarterday'], hurt: true }, { on: ['quarterday'], rode: ['quarterday'] }] },
    tavern: { breaks: [{ weeks: OATHS.tavern + 1 }], keeps: [{ weeks: OATHS.tavern }, { weeks: 30, buildings: ['tavern'] }] },
  };
  it.each(OATH_IDS)('%s is broken by what it says, and nothing else', (id) => {
    expect(OATH_TEXT[id].check(calm)).toBeNull();
    for (const f of cases[id].breaks) expect(OATH_TEXT[id].check({ ...calm, ...f }), JSON.stringify(f)).not.toBeNull();
    for (const f of cases[id].keeps) expect(OATH_TEXT[id].check({ ...calm, ...f }), JSON.stringify(f)).toBeNull();
  });
});

describe('hiring on one', () => {
  const start = (): Game => { const g = weeksOn(startNew(), OPENS.oaths - 1); return { ...g, house: { ...g.house, crowns: 5000, owed: 0 } }; };
  it(`starts in week ${OPENS.oaths}, with a word on the village's notice`, () => {
    const { game, recruit } = asking(weeksOn(startNew(), OPENS.oaths - 2), 'poetry'), def = SCREENS.find((s) => s.id === 'hiring')!;
    expect(asksFor(game, recruit)).toBeNull();
    expect(why(hireSworn(game, recruit.id))).toContain('asked for anything');
    const met = nextWeek({ ...game, steward: { said: ['hiring'] } });
    expect(asksFor(met, recruit)).not.toBeNull();
    expect(def.notice!(met)).toBe('Knights with small print');
    expect(def.notice!({ ...met, steward: { said: ['hiring', 'oaths'] } })).toBeNull();
  });
  it('costs less and writes it down, and paying in full writes nothing', () => {
    const { game, recruit } = asking(start(), 'poetry'), offer = oathOf(recruit)!, after = must(hireSworn(game, recruit.id));
    expect(after.house.crowns).toBe(5000 - offer.fee);
    expect(oathIn(after, recruit.id)).toEqual({ id: 'poetry', since: OPENS.oaths, saved: offer.saved });
    expect(after.hiring.candidates).toEqual([]);
    const full = must(takeOn(game, recruit.id));
    expect(full.house.crowns).toBe(5000 - recruit.fee);
    expect(knightIn(full.house, recruit.id)!.oath).toBeUndefined();
  });
  it('refuses to swear what is already untrue', () => {
    // Cael is an Archer.
    const { game, recruit } = asking(start(), 'archers');
    expect(refusesOath(game, oathOf(recruit)!, recruit)).not.toBeNull();
    expect(why(hireSworn(game, recruit.id))).toContain('untrue');
    const gone = letGo(game.house, 'cael');
    if (!gone.ok) throw new Error(gone.message);
    expect(why(hireSworn({ ...game, house: gone.house }, recruit.id))).toBe('allowed');
  });
  it('says no to an empty purse, and to somebody who asked for nothing', () => {
    const { game, recruit } = asking(start(), 'poetry'), plain = makeRecruit(Array.from({ length: 99 }, (_, i) => i).find((i) => !oathOf(makeRecruit(i)))!);
    expect(why(hireSworn({ ...game, house: { ...game.house, crowns: 0 } }, recruit.id))).toContain('you have 0');
    expect(why(hireSworn({ ...game, hiring: { ...game.hiring, candidates: [{ recruit: plain, weeksLeft: 2, since: 1 }] } }, plain.id))).toContain('asked for anything');
  });
});

describe('breaking one', () => {
  const at3 = (): Game => weeksOn(start(), 2);
  it('costs renown, stops their training, tells the diary and starts a quarrel', () => {
    const g = sworn(at3(), 'aldous', 'archers');
    expect(oathOn(g, knightIn(g.house, 'aldous')!)!.now).toBe('atRisk');
    const clean = { ...g, house: { ...g.house, knights: g.house.knights.map((k) => { const { bond: _, ...rest } = k; return rest; }) } }, after = nextWeek(clean), aldous = knightIn(after.house, 'aldous')!;
    expect(news(after).some((t) => t.startsWith('Aldous swore never to share a roof with an Archer, and Cael'))).toBe(true);
    expect(after.house.lastWeek!.lines).toContainEqual(expect.objectContaining({ renown: -OATHS.shame, text: 'People heard about Aldous\u2019s oath' }));
    expect(aldous.bond).toMatchObject({ with: 'cael', feeling: 'notSpeaking', over: 'oath' });
    expect(aldous.deeds?.['oath-broken']).toBe(1);
    expect(trainingRate(after.house, 'aldous')).toBe(0);
    expect(oathOn(after, aldous)).toMatchObject({ now: 'sulking', weeks: OATHS.sulk });
    expect(aldous.oath!.who).toBe('Cael');
    const def = SCREENS.find((s) => s.id === 'knights')!;
    expect(def.notice!(after)).toBe('Aldous wants a word');
    expect(def.waiting!(after)).toBe(true);
    expect(def.notice!(nextWeek(after))).toBeNull();
    const over = weeksOn(after, OATHS.sulk);
    expect(sulking(knightIn(over.house, 'aldous')!, turnOf(over.house))).toBe(false);
    // The Archer is still here, so it all starts again.
    expect(oathIn(nextWeek(over), 'aldous').broke).toBe(turnOf(over.house));
  });
  it('is over sooner with a friend at home', () => {
    const g = sworn(at3(), 'aldous', 'archers'), tie = (k: HouseKnight): HouseKnight => (k.id === 'aldous' || k.id === 'pip' ? { ...k, bond: { with: k.id === 'pip' ? 'aldous' : 'pip', feeling: 'friends', over: 'questWon', since: 1 } } : k);
    const after = nextWeek({ ...g, house: { ...g.house, knights: g.house.knights.map(tie) } });
    expect(oathOn(after, knightIn(after.house, 'aldous')!)!.weeks).toBe(OATHS.sulk - OATHS.friend);
  });
  it('never happens in the week they join', () => {
    const g = sworn(at3(), 'aldous', 'archers', { since: 3 });
    expect(oathIn(nextWeek(g), 'aldous').broke).toBeUndefined();
  });
  it('can be paid off, which ends the sulk and the oath', () => {
    const g = nextWeek(sworn(at3(), 'aldous', 'archers')), paid = must(makeUp(g, 'aldous'));
    expect(paid.house.crowns).toBe(g.house.crowns - 40);
    expect(knightIn(paid.house, 'aldous')!.oath).toBeUndefined();
    expect(trainingRate(paid.house, 'aldous')).toBeGreaterThan(0);
    expect(why(makeUp({ ...g, house: { ...g.house, crowns: 0 } }, 'aldous'))).toContain('you have 0');
    expect(why(makeUp(paid, 'aldous'))).toContain('never asked');
  });
});

describe('what you send them to', () => {
  it('warns before a competition, and the week keeps to what it said', () => {
    const g = sworn(only(weeksOn(start(), 2), 'goose', 'cheese'), 'pip', 'farm');
    expect(wouldBreak(g, 'pip', { competition: 'goose' })).toContain('Never enter them');
    expect(wouldBreak(g, 'pip', { competition: 'cheese' })).toBeNull();
    expect(wouldBreak(g, 'torra', { competition: 'goose' })).toBeNull();
    expect(oathIn(nextWeek(enterIn(g, 'goose', ['pip'])), 'pip')).toMatchObject({ broke: 3, rode: 3 });
    const fine = oathIn(nextWeek(enterIn(g, 'cheese', ['pip'])), 'pip');
    expect(fine.broke).toBeUndefined();
    expect(fine.rode).toBe(3);
  });
  it('remembers last week for whoever needs a rest', () => {
    let g = nextWeek(enterIn(sworn(only(weeksOn(start(), 2), 'cheese'), 'pip', 'rest'), 'cheese', ['pip']));
    g = only({ ...g, house: { ...g.house, hurt: {} } }, 'goose');
    expect(wouldBreak(g, 'pip', { competition: 'goose' })).not.toBeNull();
    expect(oathIn(nextWeek(enterIn(g, 'goose', ['pip'])), 'pip').broke).toBe(4);
  });
  it('has one argument over one war, however long it is', () => {
    let g = start(), offer;
    for (let seed = 1; !offer; seed++) { g = weeksOn(start(seed), 5); offer = g.quests.offers.find((o) => ['geese', 'siege', 'trolls', 'duke', 'barrow'].includes(o.questId)); if (seed > 60) throw new Error('No war'); }
    g = sworn({ ...g, house: { ...g.house, hurt: {}, busy: {} } }, 'aldous', 'wars');
    expect(wouldBreak(g, 'aldous', { quest: offer.questId, weeks: 3 })).toContain('war');
    const away = must(sendParty(g, offer.id, ['aldous', 'torra', 'pip'].slice(0, 3))), first = nextWeek(away);
    expect(oathIn(first, 'aldous')).toMatchObject({ broke: turnOf(g.house), quest: offer.id });
    const later = { ...first, house: { ...first.house, knights: first.house.knights.map((k) => (k.oath ? { ...k, oath: { ...k.oath, sulk: 0 } } : k)) } };
    expect(oathIn(nextWeek(later), 'aldous').broke).toBe(turnOf(g.house));
  });
  it('looks ahead for a pie contest they would miss', () => {
    const g = sworn(weeksOn(start(), 2), 'pip', 'pies'), pies: Offer = { id: 'p', competition: 'pies', season: 1, week: 5, seed: 1 };
    const later = { ...g, competitions: { ...g.competitions, calendar: [pies] } };
    expect(wouldBreak(later, 'pip', { quest: 'griffin', weeks: 2 })).toBeNull();
    expect(wouldBreak(later, 'pip', { quest: 'griffin', weeks: 3 })).not.toBeNull();
  });
});

describe('keeping one', () => {
  it('pays renown at a season\u2019s end, and two seasons earn a name', () => {
    const calm = (g: Game): Game => { const next = nextWeek({ ...g, house: { ...g.house, crowns: 5000 } }); return next; };
    let g = sworn(weeksOn(start(), 1), 'pip', 'poetry');
    while (g.house.season < 2) g = calm(g);
    expect(g.house.lastWeek!.lines).toContainEqual(expect.objectContaining({ renown: OATHS.honour, text: 'You kept your word to Pip all season' }));
    expect(nameOffers(g.house).map((n) => n.id)).not.toContain('small-print');
    while (g.house.season < 3) g = calm(g);
    expect(nameOffers(g.house).filter((n) => n.knightId === 'pip').map((n) => n.id)).toContain('small-print');
  });
  it('three broken ones earn a different name', () => {
    let g = sworn(weeksOn(start(), 1), 'aldous', 'archers');
    for (let i = 0; i < 11; i++) g = nextWeek(g);
    expect(knightIn(g.house, 'aldous')!.deeds?.['oath-broken']).toBe(3);
    expect(nameOffers(g.house).map((n) => n.id)).toContain('wronged');
    expect(EARNED_NAMES.filter((n) => n.deeds.some((d) => d.startsWith('oath')))).toHaveLength(2);
  });
});

describe('in a save', () => {
  it('comes back the same, and one nobody has heard of is refused', () => {
    const g = nextWeek(sworn(weeksOn(start(), 2), 'aldous', 'archers')), { sections } = JSON.parse(JSON.stringify(saveOf(g))) as ReturnType<typeof saveOf>;
    expect(CHECKS['house']!(sections['house'])).toBeNull();
    expect(gameFrom(sections)!.house).toEqual(g.house);
    expect(isOathId('toString')).toBe(false);
    expect(CHECKS['house']!(sworn(g, 'pip', 'soup' as OathId).house)).toContain('knight');
  });
});
