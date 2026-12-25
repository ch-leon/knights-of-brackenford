// tests/knights/affairs.test.ts — what families come to court about once they live here: every chapter of it, what it leads to, and
// that nobody is sent away without the button saying who will mind.
import { describe, expect, it } from 'vitest';
import { affair, AFFAIR_IDS, AFFAIRS, chapter, FAMILIES, FAMILIES_TUNING, FAMILY_IDS, type Affair, type AffairId, type FamilyId } from '../../src/knights/families';
import { answerAtCourt, cantSay, CHECKS, gameFrom, MATTERS, newGame, nextWeek, priceOf, saveOf, sceneAt, settlerIn, waitingAtCourt, type Game, type Visit } from '../../src/knights/game';
import { turnOf } from '../../src/knights/house';
import { involving, tell } from '../../src/knights/memory';
import { play, PLANS } from './gameBots';

const { affairs: T, comeHome: HOME } = FAMILIES_TUNING;
const weeks = (g: Game, n: number): Game => { for (let i = 0; i < n; i++) g = nextWeek(g); return g; };
const ready = ((): Game => { const g = weeks(newGame({ seed: 3, name: 'Hill', colours: 'emerald' }), 8); return { ...g, court: { waiting: [], came: {} }, house: { ...g.house, crowns: 5000, renown: 100, owed: 0 } }; })();
/** These live here as well as Hobb, and have for a while. */
const living = (...ids: FamilyId[]): Game => ({ ...ready, families: { here: (['hobb', ...ids.filter((id) => id !== 'hobb')] as FamilyId[]).map((id) => ({ id, since: 1, plot: id === 'hobb' ? 'hobb' : null })), gone: [] } });
const at = (g: Game, id: AffairId, key: string | null): { g: Game; v: Visit } => {
  const turn = turnOf(g.house), v: Visit = { matter: id, who: chapter(id, key)!.by, about: [affair(id).knight ?? 'pip'], since: turn, until: turn };
  return { g: { ...g, families: { ...g.families, ...(key === null ? {} : { told: { [id]: { turn: 1, next: key } } }) }, court: { ...g.court, waiting: [v] } }, v };
};
const must = (d: ReturnType<typeof answerAtCourt>): Game => { if (!d.ok) throw new Error(d.message); return d.game; };
const chapters = AFFAIR_IDS.flatMap((id) => [null, ...Object.keys(affair(id).later ?? {})].map((key) => ({ id, key })));
const callers = (id: string, g: Game) => MATTERS.find((m) => m.id === id)!.callers(g);

describe('every chapter', () => {
  it.each(chapters)('$id/$key fits a phone, costs something whatever you say, and does what it says', ({ id, key }) => {
    const { g, v } = at(living(...FAMILY_IDS), id, key), s = sceneAt(g, v);
    expect(s.says.length, s.says).toBeLessThanOrEqual(190);
    expect(s.answers.length).toBeGreaterThanOrEqual(2); expect(s.answers.length).toBeLessThanOrEqual(3);
    expect(s.answers.some((a) => (a.crowns ?? 0) >= 0)).toBe(true);
    for (const text of [s.says, s.never.then, ...s.answers.flatMap((a) => [a.say, a.then])]) { expect(text).not.toMatch(/[{}]/); expect(text, text).toMatch(/[.!?\u201d]$/); }
    s.answers.forEach((a, i) => {
      expect(a.say.length, a.say).toBeLessThanOrEqual(62); expect(a.then.length, a.then).toBeLessThanOrEqual(190);
      const { does, remembers } = priceOf(g, a); expect(does.length > 0 || remembers !== null, a.say).toBe(true); expect(cantSay(g, a, v.who)).toBeNull();
      const after = must(answerAtCourt(g, v, i)); expect(CHECKS.families!(after.families)).toBeNull(); expect(CHECKS.memory!(after.memory)).toBeNull();
      expect(gameFrom(JSON.parse(JSON.stringify(saveOf(after).sections)) as Record<string, unknown>)!.families).toEqual(after.families);
    });
    // Saying nothing is worse than nothing: they remember it, and it may come back.
    const silent = nextWeek(g); expect(waitingAtCourt(silent).some((o) => o.matter === id)).toBe(false);
    expect(involving(silent.memory, { person: v.who }).some((f) => f.what === 'unanswered' && f.about === id)).toBe(true);
    expect(silent.families.told?.[id]?.next).toBe(chapter(id, key)!.never.next ?? null);
  });
  it('is reached from another, and leads somewhere', () => {
    for (const id of AFFAIR_IDS) {
      const a: Affair = AFFAIRS[id], all = [a.first, ...Object.values(a.later ?? {})], leads = all.flatMap((c) => [...c.answers.map((o) => o.next), c.never.next]).filter((n) => n !== undefined);
      expect([...new Set(leads)].sort(), id).toEqual(Object.keys(a.later ?? {}).sort());
      for (const c of all) expect(a.between as readonly FamilyId[], id).toContain(c.by);
    }
  });
  it('covers everybody: a quarrel for each two who can\u2019t stand each other, and something each of them wants', () => {
    const pairs = AFFAIR_IDS.map((id) => affair(id).between).filter((b) => b.length === 2);
    for (const id of FAMILY_IDS) {
      const { foe } = FAMILIES[id]; expect(pairs.filter((p) => (p as readonly string[]).includes(id)).length, id).toBe(foe ? 1 : 0);
      if (foe) expect(pairs.some((p) => (p as readonly string[]).includes(id) && (p as readonly string[]).includes(foe)), id).toBe(true);
      expect(AFFAIR_IDS.filter((a) => affair(a).between.length === 1 && affair(a).between[0] === id), id).toHaveLength(1);
    }
  });
});

describe('a quarrel', () => {
  it('needs both of them, and time', () => {
    expect(callers('barley', living())).toEqual([]);
    expect(callers('barley', living('sallow'))).toMatchObject([{ who: 'hobb' }]);
    const fresh = living('sallow'); expect(callers('barley', { ...fresh, families: { ...fresh.families, here: fresh.families.here.map((s) => (s.id === 'sallow' ? { ...s, since: turnOf(fresh.house) } : s)) } })).toEqual([]);
  });
  it('is remembered by both, and each knows whose side you took', () => {
    const { g, v } = at(living('sallow'), 'barley', null), after = must(answerAtCourt(g, v, 0)), said = (id: string): string => involving(after.memory, { person: id }).filter((f) => f.about === 'barley').map((f) => tell(after.memory, f, 'emerald', id)).join(' ');
    expect(said('hobb')).toContain('You said yes to the Hobbs about the sheep in the barley.');
    expect(said('sallow')).toContain('You said no to the Sallows about the sheep in the barley, and sided with the Hobbs.');
    expect(priceOf(g, sceneAt(g, v).answers[0]!).remembers).toBe('The Hobbs and the Sallows will remember');
  });
  it('comes back seasons later from whoever lost, and then it is over', () => {
    const { g, v } = at(living('sallow'), 'barley', null), after = must(answerAtCourt(g, v, 0)), later = (n: number): Game => ({ ...after, house: { ...after.house, season: after.house.season + n } });
    expect(callers('barley', after)).toEqual([]); expect(callers('barley', later(2 + Math.ceil(T.spread / 12)))).toMatchObject([{ who: 'sallow', pull: T.pull.later }]);
    const second = at(after, 'barley', 'longWay'), done = must(answerAtCourt(second.g, second.v, 1));
    expect(done.families.told!.barley!.next).toBeNull(); expect(callers('barley', { ...done, house: { ...done.house, season: 9 } })).toEqual([]);
  });
  it('can end with one of them gone, and the button says who will mind and who won\u2019t', () => {
    const { g, v } = at(living('sallow', 'reed'), 'barley', 'fence'), { answers } = sceneAt(g, v), out = answers.length - 1, price = priceOf(g, answers[out]!).does.join('. ');
    expect(price).toContain('The Sallows will leave for'); expect(price).toContain('The Reeds will mind'); expect(price).toContain('The Hobbs will be glad');
    const after = must(answerAtCourt(g, v, out));
    expect(settlerIn(after, 'sallow')).toBeUndefined(); expect(after.families.gone).toMatchObject([{ id: 'sallow', why: 'sentAway' }]);
    expect(involving(after.memory, { person: 'reed' }).map((f) => f.what)).toContain('friendGone');
  });
});

describe('a friend who was sent away', () => {
  const gone = (ago: number): Game => { const g = living('reed', 'brandt'), now = turnOf(g.house); return { ...g, house: { ...g.house, season: 3 }, families: { ...g.families, gone: [{ id: 'sallow', since: 1, left: now + 24 - ago, to: 'emerald', why: 'sentAway' }] } }; };
  it('is asked for once, after a while', () => {
    expect(callers('comeHome', gone(HOME.after - 1))).toEqual([]);
    const g = gone(HOME.after); expect(callers('comeHome', g)).toMatchObject([{ who: 'reed' }]);
    const turn = turnOf(g.house), v: Visit = { matter: 'comeHome', who: 'reed', about: ['pip'], since: turn, until: turn }, asked = { ...g, court: { ...g.court, waiting: [v] } };
    const no = must(answerAtCourt(asked, v, 2)); expect(callers('comeHome', no)).toEqual([]); expect(settlerIn(no, 'sallow')).toBeUndefined();
    // Home again, in the barn, and their enemy has something to say about it.
    const back = must(answerAtCourt(asked, v, 0)); expect(settlerIn(back, 'sallow')).toMatchObject({ plot: null }); expect(back.families.gone).toEqual([]); expect(CHECKS.families!(back.families)).toBeNull();
    expect(involving(back.memory, { person: 'hobb' }).slice(-1)[0]).toMatchObject({ what: 'refused', about: 'comeHome' });
  });
});

describe('over a few seasons', () => {
  it('is somebody else\u2019s business each time, a few weeks apart, and some of it comes back', () => {
    let told = 0, back = 0;
    for (const seed of [1, 7920, 15839, 23758]) {
      const { game } = play(seed, 5, PLANS.sensible), all = Object.values(game.families.told ?? {});
      told += all.length; back += game.memory.facts.filter((f) => (AFFAIR_IDS as readonly string[]).includes(f.about ?? '')).length ? AFFAIR_IDS.filter((id) => new Set(game.memory.facts.filter((f) => f.about === id).map((f) => f.turn)).size > 1).length : 0;
    }
    expect(told / 4).toBeGreaterThan(4); expect(back).toBeGreaterThan(0);
  }, 60_000);
});
