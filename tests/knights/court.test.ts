// The morning court: who comes and how often, what the answers cost, who remembers them, and that it is all saved.
import { describe, expect, it } from 'vitest';
import {
  answerAtCourt, atCourt, cantSay, CHECKS, gameFrom, MATTERS, newGame, nextWeek, OPENS, priceOf, saveOf, sceneAt, SCREENS, waitingAtCourt, type Game, type Visit,
} from '../../src/knights/game';
import { atLooseEnds } from '../../src/knights/game/brings';
import { add, longTogether } from '../../src/knights/armoury';
import { COURT, MATTER_NAMES, VILLAGERS, type MatterId } from '../../src/knights/court';
import { affair, AFFAIR_IDS, FAMILY_IDS } from '../../src/knights/families';
import { atHome, knightIn, turnOf, whereabouts } from '../../src/knights/house';
import { involving, record, why, type Party } from '../../src/knights/memory';
import { COMPETITIONS } from '../../src/knights/tourney';
import { COURT_CSS } from '../../src/knights/ui/courtStyle';
import { comfortProblems } from '../../src/knights/ui/rules';
import { mean, PLANS, play } from './gameBots';
import { signedForGood } from './forGood';

const YOURS = 'lastlight-teal';
const start = (seed = 7): Game => signedForGood(newGame({ seed, name: 'Brackenford', colours: YOURS }));
const weeksOn = (g: Game, n: number): Game => (n > 0 ? weeksOn(nextWeek(g), n - 1) : g);
const rich = (g: Game): Game => ({ ...g, house: { ...g.house, crowns: 5000, renown: 100, owed: 0 } });
function saved(game: Game): Game {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
}
/** A week with this one person at court. */
function visited(matter: MatterId, who: string, about: string[] = [], g: Game = rich(weeksOn(start(), 8))): { game: Game; visit: Visit } {
  const turn = turnOf(g.house), visit: Visit = { matter, who, about, since: turn, until: turn + 1 };
  return { game: { ...g, court: { ...g.court, waiting: [visit] } }, visit };
}
const ready = rich(weeksOn(start(), 8));
/** Nell, whom Cael knows well, first ridden on that turn. */
const withHorse = (since: number) => (g: Game): Game => { const { armoury } = add(g.armoury, { slot: 'horse', kind: 'fast', paid: 150, horse: longTogether({ name: 'Nell', coat: 'grey', since, habit: 'sighs', together: {} }, 'cael') }); return { ...g, armoury: { ...armoury, things: armoury.things.filter((t) => !t.horse || t.horse.name === 'Nell' || !t.horse.together?.['cael']) } }; };
/** Cael's shield and Torra's saddle, both broken. */
function withBroken(g: Game): Game {
  const shield = add({ ...g.armoury, things: [] }, { slot: 'shield', kind: 'curved' }), saddle = add(shield.armoury, { slot: 'saddle', kind: 'high' });
  return { ...g, armoury: { ...saddle.armoury, things: saddle.armoury.things.map((t) => ({ ...t, mend: 5 })), wearing: { cael: { shield: shield.thing.id }, torra: { saddle: saddle.thing.id } } } };
}
/** The Tulls have worked a season, and want land. */
const withFamily = (g: Game): Game => ({ ...g, families: { ...g.families, here: [...g.families.here, { id: 'tull', since: turnOf(g.house) - 8, plot: null }] } });
/** The Tulls have had land, heavy dues and a hungry winter, and have come to say so. */
const fedUp = (g: Game): Game => { const to: Party = { house: YOURS, people: ['tull'] }, by: Party = { house: YOURS, people: [] }; return { ...g, families: { ...g.families, here: g.families.here.map((s) => (s.id === 'tull' ? { ...s, plot: 'crooked', settled: s.since } : s)) }, estate: { ...g.estate, dues: 'heavy', felt: -24 }, memory: record(g.memory, turnOf(g.house), [{ what: 'hungry', by, to, weight: -3 }, { what: 'refused', by, to, about: 'askPlot', weight: -1 }], g.house.knights) }; };
/** Everybody has come and stayed: the Tulls are gone, and the Coles miss them. */
const withEverybody = (g: Game): Game => { const now = turnOf(g.house); return { ...g, families: { here: FAMILY_IDS.filter((id) => id !== 'tull').map((id) => ({ id, since: 1, plot: id === 'hobb' ? 'hobb' as const : null })), gone: [{ id: 'tull', since: 1, left: Math.max(1, now - 20), to: 'emerald', why: 'noPlot' }] } }; };
const withTulls = (g: Game): Game => ({ ...withEverybody(g), families: { here: [...withEverybody(g).families.here, { id: 'tull', since: 1, plot: null }], gone: [] } });
const must = (done: ReturnType<typeof answerAtCourt>): Game => { if (!done.ok) throw new Error(done.message); return done.game; };
const kinds = (g: Game, id: string): string[] => involving(g.memory, { person: id }).filter((f) => ['granted', 'refused', 'unanswered'].includes(f.what)).map((f) => f.what);

describe('who comes', () => {
  it(`is nobody before week ${OPENS.court}, and never in the week of a main event unless they can't wait`, () => {
    for (let seed = 1; seed <= 12; seed++) {
      let g = start(seed);
      for (; turnOf(g.house) < OPENS.court; g = nextWeek(g)) expect(waitingAtCourt(g)).toEqual([]);
      for (let i = 0; i < 24; i++, g = nextWeek(g)) if (COURT.mainEvents.includes(g.house.week)) expect(g.court.waiting.every((v) => v.since < turnOf(g.house))).toBe(true);
    }
  });
  it('leaves about one week in three empty, and is never more than three people', () => {
    const court = [1, 7920, 15839, 23758, 31677, 39596, 47515, 55434].flatMap((s) => play(s, 4, PLANS.sensible).court);
    expect(Math.max(...court)).toBe(COURT.most);
    const empty = mean(court.map((n) => Number(n === 0)));
    expect(empty).toBeGreaterThan(0.25); expect(empty).toBeLessThan(0.4);
  }, 60_000);
  it('is never the same person twice in a morning, or twice within three weeks unless it can’t wait, even if nobody is ever answered', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const last = new Map<string, number>();
      for (let g = start(seed), i = 0; i < 40; i++, g = nextWeek(g)) {
        const turn = turnOf(g.house), all = waitingAtCourt(g), fresh = all.filter((v) => v.since === turn);
        expect(all.length).toBeLessThanOrEqual(COURT.most); expect(new Set(all.map((v) => v.who)).size).toBe(all.length);
        for (const v of fresh) { if (v.matter !== 'lastSeason') expect(turn - (last.get(v.who) ?? -99), v.who).toBeGreaterThanOrEqual(COURT.away); last.set(v.who, turn); }
      }
    }
  });
  it('comes about what you did: a knight left out of the Quarter-Day asks why, once', () => {
    const g = rich(weeksOn(start(), 8)), left = { what: 'leftOut', by: { house: YOURS, people: [] }, to: { house: YOURS, people: ['cael'] }, other: { house: YOURS, people: ['torra'] }, about: 'quarterday', weight: -1 } as const;
    const sore = { ...g, court: { waiting: [], came: {} }, memory: record({ facts: [], names: {} }, turnOf(g.house), [left], g.house.knights) }, m = MATTERS.find((o) => o.id === 'leftAtHome')!;
    expect(m.callers(sore)).toMatchObject([{ who: 'cael', about: ['torra'] }]);
    expect(m.callers({ ...sore, court: { waiting: [], came: { 'leftAtHome/cael': turnOf(g.house) + 1 } } })).toEqual([]);
  });
  it('drops anybody who has left the house, and anybody it was about', () => {
    const { game } = visited('quarrel', 'cael', ['pip']), without = (id: string): Game => ({ ...game, house: { ...game.house, knights: game.house.knights.filter((k) => k.id !== id) } });
    expect(waitingAtCourt(game)).toHaveLength(1);
    expect(waitingAtCourt(without('cael'))).toEqual([]); expect(waitingAtCourt(without('pip'))).toEqual([]);
    expect(() => nextWeek(without('pip'))).not.toThrow();
  });
});

describe('somebody in their last season', () => {
  const end = weeksOn(start(), 11), told: Game = nextWeek({ ...end, ageing: { notices: {}, best: {} } });
  const says = (g: Game, id: string): Game => ({ ...g, ageing: { ...g.ageing, notices: { [id]: turnOf(g.house) - 1 + 12 } } });
  const m = MATTERS.find((o) => o.id === 'lastSeason')!;
  it('comes the morning after they said so, and nobody loses anything by not answering', () => {
    const g = says(told, 'cael'), [c] = m.callers(g);
    expect(c).toMatchObject({ who: 'cael', ends: true });
    expect(m.callers(nextWeek(g))).toEqual([]);
    const { game, visit } = visited('lastSeason', 'cael', [...c!.about!], g);
    expect(kinds(nextWeek({ ...game, court: { ...game.court, waiting: [{ ...visit, until: visit.since }] } }), 'cael').filter((k) => k === 'unanswered')).toEqual(kinds(game, 'cael').filter((k) => k === 'unanswered'));
  });
  it('is never asked to teach somebody who is past learning', () => {
    const old: Game = { ...told, house: { ...told.house, knights: told.house.knights.map((k) => ({ ...k, age: 30 })) } };
    expect(m.callers(says(old, 'cael'))[0]!.about).toEqual([]);
    for (const id of ['lastSeason', 'thanks', 'leftAtHome'] as const) {
      const { game, visit } = visited(id, 'cael', [], old), { answers } = sceneAt(game, visit);
      expect(answers.length, id).toBeGreaterThanOrEqual(2); expect(answers.some((a) => a.more?.includes('earns a lot')), id).toBe(false);
    }
  });
});

describe('every matter', () => {
  const about: Partial<Record<MatterId, [string, string[]]>> = {
    leftAtHome: ['cael', ['torra']], quarrel: ['cael', ['pip']], thanks: ['cael', ['pip']], lastSeason: ['cael', ['pip']], contract: ['cael', []], turnip: ['hobb', ['pip']], snoring: ['maud', ['torra']], bellRope: ['agnes', ['cael']],
    portrait: ['quill', ['cael', 'torra']], wedding: ['joan', ['pip']], gooseBed: ['cael', ['torra']],
    sameHorse: ['cael', ['torra']], smithsTime: ['wat', ['cael', 'torra']],
    askWork: ['tull', []], askShelter: ['reed', []], askPlot: ['tull', []], askLeave: ['tull', []], comeHome: ['cole', ['pip']], askCottage: ['cael', []], askHand: ['hobb', []],
    ...Object.fromEntries(AFFAIR_IDS.map((id) => [id, [affair(id).first.by, [affair(id).knight ?? 'pip']]])),
  };
  it('has a name for "why?", and no two things share one id', () => {
    expect(MATTERS.map((m) => m.id).sort()).toEqual(Object.keys(MATTER_NAMES).sort());
    for (const id of Object.keys(MATTER_NAMES)) expect(id in COMPETITIONS, id).toBe(false);
  });
  /** Two broken things, a horse somebody loves and one on its last legs: whatever the matter needs to be about. */
  const stage: Partial<Record<MatterId, (g: Game) => Game>> = { sameHorse: withHorse(1), horseOffer: withHorse(1), oldHorse: withHorse(-100), smithsTime: withBroken, askPlot: withFamily, askLeave: (g) => fedUp(withFamily(g)), comeHome: (g) => withEverybody(weeksOn(g, 16)), askHand: (g) => atLooseEnds(g, g.houses.houses[0]!.riders[0]!), ...Object.fromEntries(AFFAIR_IDS.map((id) => [id, withTulls])) };
  for (const m of MATTERS) {
    const [who, others] = about[m.id] ?? ['cael', []];
    it(`${m.id}: two or three answers, each with a cost or somebody to remember it, and one an empty purse can give`, () => {
      const { game, visit } = visited(m.id, who, others, stage[m.id]?.(ready)), s = sceneAt(game, visit);
      expect(s.answers.length).toBeGreaterThanOrEqual(2); expect(s.answers.length).toBeLessThanOrEqual(3);
      expect(s.never.warning).toMatch(/\.$/);
      for (const a of s.answers) { const { does, remembers } = priceOf(game, a); expect(does.length > 0 || remembers !== null, a.say).toBe(true); expect(cantSay(game, a, who), a.say).toBeNull(); }
      expect(s.answers.some((a) => (a.crowns ?? 0) >= 0)).toBe(true);
      // Short enough for a phone on its side.
      expect(s.says.length, s.says).toBeLessThanOrEqual(190);
      for (const a of s.answers) expect(a.say.length, a.say).toBeLessThanOrEqual(62);
    });
    it(`${m.id}: does what each answer says, and no more`, () => {
      const { game, visit } = visited(m.id, who, others, stage[m.id]?.(ready));
      expect(waitingAtCourt(game)).toHaveLength(1);
      sceneAt(game, visit).answers.forEach((a, i) => {
        const after = must(answerAtCourt(game, visit, i));
        expect(after.house.crowns - game.house.crowns, a.say).toBe(a.crowns ?? 0); expect(after.house.renown - game.house.renown, a.say).toBe(a.renown ?? 0);
        expect(waitingAtCourt(after)).toEqual([]);
        for (const id of a.away?.who ?? []) expect(whereabouts(after.house, id).at).toBe('busy');
        const marked = new Set((a.marks ?? []).flatMap((k) => k.who));
        for (const k of game.house.knights) expect(kinds(after, k.id).length > kinds(game, k.id).length, `${a.say}: ${k.name}`).toBe(marked.has(k.id));
        saved(nextWeek(after));
      });
    });
  }
});

describe('an answer', () => {
  it('is remembered in words, by the one who won and the one who lost', () => {
    const { game, visit } = visited('gooseBed', 'cael', ['torra']), after = must(answerAtCourt(game, visit, 0)), at = turnOf(game.house);
    expect(why(after.memory, 'cael', { house: YOURS }, at, YOURS).join(' ')).toContain('You said yes to Cael about the goose.');
    expect(why(after.memory, 'torra', { house: YOURS }, at, YOURS).join(' ')).toContain('You said no to Torra about the goose, and sided with Cael.');
  });
  it('can be given only once, even after closing the game', () => {
    const { game, visit } = visited('turnip', 'hobb', ['pip']), after = saved(must(answerAtCourt(game, visit, 0)));
    expect(answerAtCourt(after, visit, 0)).toMatchObject({ ok: false }); expect(after.house.crowns).toBe(game.house.crowns - 10);
  });
  it('is refused, with the reason, when you can\'t pay or the knight is out', () => {
    const { game, visit } = visited('turnip', 'hobb', ['pip']), broke = { ...game, house: { ...game.house, crowns: 3, renown: 0, hurt: { pip: turnOf(game.house) + 2 } } };
    expect(sceneAt(broke, visit).answers.map((a) => cantSay(broke, a, visit.who))).toEqual(['Costs 10 crowns and you have 3', expect.stringContaining('infirmary'), expect.stringContaining('2 renown')]);
    expect(answerAtCourt(broke, visit, 0)).toMatchObject({ ok: false });
  });
  it('comes back to you: two noes bring a knight with a list, and two yeses bring one who wants to help', () => {
    let { game } = visited('gooseBed', 'cael', ['torra']);
    const fact = (what: 'granted' | 'refused', about: string) => ({ what, by: { house: YOURS, people: [] }, to: { house: YOURS, people: ['cael'] }, about, weight: what === 'granted' ? 1 : -1 }) as const;
    const callers = (id: MatterId, g: Game): string[] => MATTERS.find((m) => m.id === id)!.callers(g).map((c) => c.who);
    game = { ...game, memory: { facts: [], names: {} } };
    const told = (what: 'granted' | 'refused'): Game => ({ ...game, memory: record(game.memory, turnOf(game.house), [fact(what, 'turnip'), fact(what, 'gooseBed')], game.house.knights) });
    expect(callers('enough', game)).toEqual([]); expect(callers('enough', told('refused'))).toEqual(['cael']); expect(callers('thanks', told('refused'))).toEqual([]);
    expect(callers('thanks', told('granted'))).toEqual(['cael']); expect(callers('enough', told('granted'))).toEqual([]);
    const { game: g, visit } = visited('enough', 'cael', [], told('refused'));
    expect(sceneAt(g, visit).says).toContain('You said no to Cael about the turnip.');
  });
  it('sends knights off for the week, so they can\'t ride, and has them back for the next', () => {
    const { game, visit } = visited('tiredLegs', 'cael'), after = must(answerAtCourt(game, visit, 0));
    expect(atHome(after.house).some((k) => k.id === 'cael')).toBe(false); expect(whereabouts(nextWeek(after).house, 'cael').at).not.toBe('busy');
  });
  it('settles a quarrel when they clear the ditch together', () => {
    const base = rich(weeksOn(start(), 8)), since = turnOf(base.house), tie = (id: string, other: string) => ({ ...knightIn(base.house, id)!, bond: { with: other, feeling: 'notSpeaking', over: 'pie', since, until: since + 9 } as const });
    const g: Game = { ...base, house: { ...base.house, knights: base.house.knights.map((k) => (k.id === 'cael' ? tie('cael', 'pip') : k.id === 'pip' ? tie('pip', 'cael') : { ...k, bond: undefined as never })) } };
    const { game, visit } = visited('quarrel', 'cael', ['pip'], g), after = must(answerAtCourt(game, visit, 2));
    expect(knightIn(after.house, 'cael')!.bond).toBeUndefined(); expect(knightIn(after.house, 'pip')!.bond).toBeUndefined();
  });
});

describe('putting somebody off', () => {
  const notice = (g: Game): string | null => SCREENS.find((s) => s.id === 'court')!.notice!(g);
  it('leaves them on the village\'s notice, and in the save', () => {
    const { game } = visited('gooseBed', 'cael', ['torra']);
    expect(notice(game)).toBe('At court: Cael'); expect(notice(saved(game))).toBe('At court: Cael'); expect(notice(start())).toBeNull();
    const two = { ...game, court: { ...game.court, waiting: [...game.court.waiting, { matter: 'turnip', who: 'hobb', about: ['pip'], since: 9, until: 9 } as const] } };
    expect(notice(two)).toBe(`At court: Cael and 1 more`); expect(VILLAGERS.hobb.name).toBe('Farmer Hobb');
  });
  it('keeps their place next week, then counts as never answering', () => {
    const { game, visit } = visited('gooseBed', 'cael', ['torra']), later = nextWeek(game);
    expect(waitingAtCourt(later)).toContainEqual(visit);
    const gone = nextWeek(later);
    expect(waitingAtCourt(gone).some((v) => v.since === visit.since)).toBe(false);
    expect(kinds(gone, 'cael')).toContain('unanswered'); expect(gone.house.lastWeek!.lines.some((l) => l.text === sceneAt(game, visit).never.then)).toBe(true);
  });
  it('shows them in a main event\'s week only when it is their last', () => {
    const { game, visit } = visited('gooseBed', 'cael', ['torra'], rich(weeksOn(start(), 11)));
    expect(game.house.week).toBe(12); expect(atCourt(game)).toEqual([]); expect(waitingAtCourt(game)).toEqual([visit]);
    const last = { ...visit, until: visit.since }; expect(atCourt({ ...game, court: { ...game.court, waiting: [last] } })).toEqual([last]);
  });
});

describe('the save', () => {
  it('opens a house from before there was a court, with nobody waiting', () => {
    const { sections } = JSON.parse(JSON.stringify(saveOf(weeksOn(start(), 9)))) as ReturnType<typeof saveOf>, { court: _, ...before } = sections as Record<string, unknown>;
    expect(gameFrom(before)!.court).toEqual({ waiting: [], came: {} }); expect(() => nextWeek(gameFrom(before)!)).not.toThrow();
  });
  it('turns away a court that makes no sense, and leaves out a matter it has never heard of', () => {
    expect(CHECKS.court!({ waiting: [{ matter: 'turnip' }], came: {} })).not.toBeNull(); expect(CHECKS.court!({ waiting: [], came: { cael: 'x' } })).not.toBeNull();
    const { game, visit } = visited('gooseBed', 'cael', ['torra']), odd = { ...game, court: { ...game.court, waiting: [{ ...visit, matter: 'dragonTax' as MatterId, until: visit.since }] } };
    expect(waitingAtCourt(saved(odd))).toEqual([]); expect(nextWeek(odd).court.waiting.every((v) => v.since > visit.since)).toBe(true);
  });
});

it('keeps the phone comfort rules', () => expect(comfortProblems(COURT_CSS)).toEqual([]));
