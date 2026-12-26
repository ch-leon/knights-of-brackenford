// Coming home: who gets a parade, who walks, how long it lasts, and the prizes that stay.
import { describe, expect, it } from 'vitest';
import { BADGES, dressed, FLAG_FRAMES, groundAt, keepsakeArt, muddied, paradeBannerArt, PATTERNS, prizeCartArt, TOWN, VILLAGE_H, type KeepsakePose } from '../../src/art/knights';
import { CHEESE_BITES, cheeseBites, comingHome, enterCompetition, finish, gameFrom, isOver, keepsakesIn, leaveThemToIt, newGame, nextWeek, onThisWeek, riderIn, ridesIn, saveOf, sendParty, whyNotSend, SYSTEMS, type Game } from '../../src/knights/game';
import { homecomingOf, KEEPSAKES, LOSSES, MARCH, headStart, offQuesting, offTo, PRIZE_OF, processionAt, reactionAt, QUEST_CARGO, QUEST_LOSSES, QUEST_WINS, questHomecoming, WINS, type Homecoming } from '../../src/knights/homecoming';
import { SEASON, turnOf } from '../../src/knights/house';
import { COMPETITION_IDS, type CompetitionId } from '../../src/knights/tourney';
import { trudgeFrame } from '../../src/art/knights/village/trudge';
import { castFor } from '../../src/knights/ui/roadside';
import { HOMES } from '../../src/knights/ui/homecoming';
import { coinsFor, countAt, MOST_COINS } from '../../src/knights/ui/winnings';

const at = (place: number, knightId = 'torra'): { knightId: string; place: number; for: string } => ({ knightId, place, for: '' });
const party = (id: CompetitionId, places: number[], crowns = 50, renown = 5): Homecoming | null => homecomingOf(id, { week: 3, crowns, renown, finishes: places.map((p, i) => at(p, `k${i}`)) });

/** Play the first week's goose with seeds until it goes the way we want. */
function goose(won: boolean): Game {
  for (let seed = 1; seed < 80; seed++) {
    let g = newGame({ seed, name: 'House Test', colours: 'lastlight-teal' });
    const into = enterCompetition(g, onThisWeek(g)[0]!.id, ['torra']);
    if (!into.ok) throw new Error(into.message);
    g = into.game;
    while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
    g = finish(g).game;
    if ((g.competitions.finished[0]!.finishes[0]!.place === 1) === won) return g;
  }
  throw new Error('Nobody ever did');
}

describe('who comes home how', () => {
  it('gives winners a parade, with the prize that goes with it', () => {
    expect(party('cheese', [1, 3])).toMatchObject({ mood: 'won', knights: ['k0'], cargo: 'cheese' });
    expect(party('banners', [1, 1, 1])).toMatchObject({ mood: 'won', knights: ['k0', 'k1', 'k2'], cargo: 'colours' });
    expect(party('grudge', [1], 0, 14)).toMatchObject({ mood: 'won', cargo: 'plaque' });
  });
  it('walks the beaten home, and lets the middling slip in', () => {
    expect(party('goose', [2], 15, 0)).toMatchObject({ mood: 'lost', cargo: null });
    expect(party('melee', [2, 2, 2, 2], 40, 3)?.mood).toBe('lost');
    expect(party('quarterday', [5], 0, 0)?.mood).toBe('lost');
    expect(party('quarterday', [2])).toBeNull();
    expect(party('quarterday', [])).toBeNull();
  });
  it('has short words for every competition, that suit one knight or three', () => {
    for (const id of COMPETITION_IDS) expect(WINS[id], id).toBeTruthy();
    for (const line of [...Object.values(WINS), ...LOSSES, ...Object.values(QUEST_WINS), ...QUEST_LOSSES]) { expect(line.length, line).toBeLessThanOrEqual(70); expect(line, line).not.toMatch(/^(is|was|has) /); }
  });
});

describe('the returning party', () => {
  it('uses the final competition kit, never doubles a knight or substitutes a horse', () => {
    const g = goose(true), ride = ridesIn(g)[0]!, day = g.competitions.ridden[0]!, saved = saveOf(g).sections;
    expect(ride.competition).toBe(day);
    const [torra] = castFor(g, ride);
    expect(torra).toMatchObject({ id: 'torra', mounted: true, figure: riderIn(g, day, 'torra') });
    const onlyOnce = { ...ride, party: { ...ride.party, knights: ['gone', 'torra', 'torra'] } };
    expect(castFor(g, onlyOnce)).toEqual([torra]);
    const things = g.armoury.things.filter((t) => t.id !== g.armoury.wearing.torra!.horse);
    expect(castFor({ ...g, armoury: { ...g.armoury, things } }, ride)).toMatchObject([{ id: 'torra', mounted: false }]);
    expect(castFor({ ...g, house: { ...g.house, knights: g.house.knights.filter((k) => k.id !== 'torra') } }, ride)).toEqual([]);
    expect(saveOf(g).sections).toEqual(saved);
  });
  it('guards only an active injury, including when standing still', () => {
    const g = goose(false), turn = turnOf(g.house), ride = ridesIn(g)[0]!;
    const returning = (until: number) => castFor({ ...g, house: { ...g.house, hurt: { torra: until } } }, ride)[0]!;
    expect(returning(turn).hurt).toBe(false);
    const { figure, hurt } = returning(turn + 1);
    expect(hurt).toBe(true);
    const paint = (frame: number, guarded: boolean, moving: boolean) => trudgeFrame(figure, g.house.colours, frame, guarded, moving).data.join();
    for (const moving of [true, false]) expect(paint(0, true, moving)).not.toBe(paint(0, false, moving));
    for (const guarded of [true, false]) expect(new Set(Array.from({ length: 8 }, (_, i) => paint(i, guarded, true))).size).toBeGreaterThan(4);
  });
  it('elicits looks, cheers or winces in road order and leaves distant villagers alone', () => {
    const lead = processionAt(party('goose', [1])!, headStart('won')).marchers[0]!, { gx, gy } = lead;
    expect(reactionAt('won', lead, gx, gy - 3)).toBeNull();
    expect(reactionAt('won', lead, gx, gy - 1.8)).toMatchObject({ act: 'idle', right: false });
    expect(reactionAt('won', lead, gx - 1, gy)).toMatchObject({ act: 'cheer', right: true });
    expect(reactionAt('lost', lead, gx + 1, gy)).toMatchObject({ act: 'wince', right: false });
    expect(reactionAt('won', lead, gx, gy + 2)).toBeNull();
    expect(reactionAt('won', lead, gx + 3, gy)).toBeNull();
    expect(reactionAt('out', lead, gx, gy)).toBeNull();
    expect(reactionAt('won', undefined, gx, gy)).toBeNull();
  });
});

describe('the procession', () => {
  const most: Homecoming = { mood: 'won', knights: ['a', 'b', 'c', 'd'], cargo: 'chest', words: '' };
  /** From when it comes into a phone's view, which is not until the town's end of the road. */
  const lengthOf = (h: Homecoming, still = false): number => { const from = still ? 0 : headStart(h.mood); let ms = 0; while (!processionAt(h, from + ms, still).done && ms < 60_000) ms += 50; return ms; };
  it('is short, even with four riders and a cart', () => {
    expect(lengthOf(most)).toBeLessThan(12_000);
    expect(lengthOf({ ...most, knights: ['a'], cargo: 'goose' })).toBeLessThan(9_500);
    for (const n of [1, 2, 4, 5]) expect(lengthOf({ ...most, mood: 'lost', cargo: null, knights: [...most.knights, 'e'].slice(0, n) })).toBeLessThan(13_000);
  });
  it('never jumps, and everybody ends up indoors', () => {
    for (const h of [most, { ...most, mood: 'lost', cargo: null } as Homecoming]) {
      const last = new Map<string, { gx: number; gy: number }>(), step = 20;
      for (let ms = 0; ms < 25_000; ms += step) for (const m of processionAt(h, ms).marchers) {
        const key = `${m.kind}${m.n}`, was = last.get(key);
        if (was) expect(Math.hypot(m.gx - was.gx, m.gy - was.gy), `${key} at ${ms}`).toBeLessThan((MARCH.won * step) / 1000 + 0.01);
        last.set(key, m);
      }
      expect(last.size).toBe(h.mood === 'won' ? 5 : 7);
      for (const m of last.values()) expect(m.gy).toBeLessThan(TOWN.gy + 4.3);
    }
  });
  it('starts at the edge of the map, or at the town’s end of the road for a phone that can’t see that far', () => {
    for (const mood of ['won', 'lost'] as const) {
      expect(processionAt({ ...most, mood }, 20).marchers[0]!.gy).toBeGreaterThan(VILLAGE_H);
      const [first, ...rest] = processionAt({ ...most, mood }, headStart(mood)).marchers;
      expect(first!.gy).toBeCloseTo(TOWN.gy + 16.8); for (const m of rest) expect(m.gy).toBeGreaterThan(first!.gy);
    }
  });
  it('gathers and cheers before it goes in', () => {
    let cheered = 0;
    for (let ms = 0; ms < 16_000; ms += 100) { const p = processionAt(most, ms); if (p.gathered) { cheered += 100; expect(p.marchers.every((m) => m.cheering !== null)).toBe(true); } }
    expect(cheered).toBeGreaterThan(2000);
  });
  it('stands still when the phone asks for less motion', () => {
    for (const mood of ['won', 'lost'] as const) {
      const h = { ...most, mood }, first = processionAt(h, 0, true);
      expect(first.marchers.some((m) => m.moving || m.cheering !== null)).toBe(false);
      expect(processionAt(h, 2000, true).marchers).toEqual(first.marchers);
      expect(lengthOf(h, true)).toBeLessThan(5000);
    }
  });
});

describe('riding out', () => {
  const four = offTo('The Cheese Round', ['a', 'b', 'c', 'd']);
  it('says where to, and when they will be back', () => {
    expect(four.words).toBe('rode out for the Cheese Round.');
    for (let leftWeek = 1; leftWeek < 5; leftWeek++) {
      expect(offQuesting({ party: [{ id: 'a', name: 'A' }], leftWeek, backWeek: leftWeek + 1 }).words).toMatch(/1 week\b/);
      expect(offQuesting({ party: [{ id: 'a', name: 'A' }], leftWeek, backWeek: leftWeek + 3 }).words).toMatch(/3 weeks/);
    }
  });
  it('leaves by the gate and is soon out of sight', () => {
    expect(processionAt(four, -300).marchers).toEqual([]);
    const first = processionAt(four, 20).marchers;
    expect(first).toHaveLength(1); expect(first[0]!.gy).toBeLessThan(TOWN.gy + 4.3);
    const away = (n: number): number => { let ms = 0; while (((p) => !p.done && !p.marchers.some((m) => m.n === n - 1 && m.gy > TOWN.gy + TOWN.h))(processionAt({ ...four, knights: four.knights.slice(0, n) }, ms)) && ms < 60_000) ms += 50; return ms; };
    expect(away(1)).toBeLessThan(3600); expect(away(4)).toBeLessThan(5000);
    expect(processionAt(four, 0, true).done).toBe(true);
  });
  it('shows a competition once it is entered, and then the way home instead', () => {
    let g = newGame({ seed: 3, name: 'House Test', colours: 'lastlight-teal' });
    expect(ridesIn(g)).toEqual([]);
    const into = enterCompetition(g, onThisWeek(g)[0]!.id, ['torra']);
    if (!into.ok) throw new Error(into.message);
    expect(ridesIn(into.game)).toMatchObject([{ next: 'contest', party: { mood: 'out', knights: ['torra'] } }]);
    g = into.game;
    while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
    expect(ridesIn(finish(g).game).filter((r) => r.next)).toEqual([]);
  });
});

describe('quests', () => {
  it('puts the best of what they won on the cart', () => {
    const back = (reward: Parameters<typeof questHomecoming>[0]['reward'], success = true) => questHomecoming({ party: [{ id: 'a', name: 'A' }], success, reward }, 4);
    expect(back([{ kind: 'coins', amount: 50 }, { kind: 'renown', amount: 2 }])).toMatchObject({ mood: 'won', cargo: 'chest' });
    expect(back([{ kind: 'coins', amount: 50 }, { kind: 'land', amount: 1 }])).toMatchObject({ cargo: 'turf' });
    expect(back([{ kind: 'renown', amount: 2 }])).toMatchObject({ mood: 'won', cargo: null, words: QUEST_WINS.nothing });
    expect(back([], false)).toMatchObject({ mood: 'lost', cargo: null });
  });
  it('shows a party leaving and coming home, once each', () => {
    let g = newGame({ seed: 5, name: 'House Test', colours: 'lastlight-teal' }), sent = '';
    const keys: string[] = [];
    for (let w = 0; w < 30 && !keys.some((k) => k.startsWith('quest/')); w++) {
      if (!sent) for (const o of g.quests.offers) {
        const ids = g.house.knights.map((k) => k.id).find((id) => !whyNotSend(g, o.id, [id])), gone = ids ? sendParty(g, o.id, [ids]) : null;
        if (gone?.ok) { g = gone.game; sent = o.id; break; }
      }
      keys.push(...ridesIn(g).map((r) => r.key)); g = nextWeek(g);
    }
    expect(sent).not.toBe(''); expect(keys).toContain(`out/${sent}`);
    expect(keys.filter((k) => k.startsWith('quest/'))).toHaveLength(1);
  });
});

describe('the banner at the head of the parade', () => {
  it('shows every pattern and every badge, and never runs off its picture', () => {
    const paint = (pattern: (typeof PATTERNS)[number], badge: (typeof BADGES)[number], f = 0): string => {
      const { buf } = paradeBannerArt(dressed('lastlight-teal', pattern), badge, f);
      for (let y = 0; y < buf.h; y++) for (const x of [0, buf.w - 1]) expect(buf.get(x, y).alpha, `${pattern} ${badge}`).toBe(0);
      for (let x = 0; x < buf.w; x++) for (const y of [0, buf.h - 1]) expect(buf.get(x, y).alpha, `${pattern} ${badge}`).toBe(0);
      return buf.data.join();
    };
    expect(new Set(PATTERNS.map((p) => paint(p, 'snail'))).size).toBe(PATTERNS.length);
    expect(new Set(BADGES.map((b) => paint('halves', b))).size).toBe(BADGES.length);
    for (let f = 0; f < FLAG_FRAMES; f++) paint('checks', 'goose', f);
  });
});

describe('the prizes that stay', () => {
  it('moves the goose in at once, keeps it through the season’s end and through a save', () => {
    let g = goose(true);
    expect(comingHome(g, g.competitions.finished[0]!)).toMatchObject({ mood: 'won', knights: ['torra'], cargo: 'goose' });
    expect(keepsakesIn(g)).toEqual({ goose: 1 });
    for (let w = 0; w < SEASON.weeks; w++) g = nextWeek(g);
    expect(g.competitions.finished).toEqual([]); expect(turnOf(g.house)).toBe(13);
    const back = gameFrom(JSON.parse(JSON.stringify(saveOf(g).sections)) as Record<string, unknown>)!;
    expect(keepsakesIn(back).goose).toBe(1);
  });
  it('moves nothing in for a loser', () => { const g = goose(false); expect(keepsakesIn(g)).toEqual({}); expect(comingHome(g, g.competitions.finished[0]!)?.mood).toBe('lost'); });
  it('opens a house saved before there were any', () => {
    const { keepsakes: _, ...old } = saveOf(goose(true)).sections as Record<string, unknown>;
    expect(keepsakesIn(gameFrom(old)!)).toEqual({ goose: 1 });
  });
  it('checks its part of the save', () => {
    const { check } = SYSTEMS.find((s) => s.id === 'keepsakes')!;
    for (const won of [{}, { goose: 4 }, { somethingNew: 4 }]) expect(check({ won })).toBeNull();
    for (const bad of [null, [], {}, { won: [] }, { won: { goose: 'yes' } }, { won: { goose: 0 } }]) expect(check(bad)).toBeTruthy();
  });
  it('loses the cheese to the hens a bite at a time', () => {
    expect([0, 1, 2, 4, 6, 8, 30].map((n) => cheeseBites(5, 5 + n))).toEqual([0, 0, 1, 2, 3, CHEESE_BITES, CHEESE_BITES]);
  });
  it('keeps every one on a road, where nobody can build on it', () => {
    expect(new Set(Object.values(PRIZE_OF))).toEqual(new Set(KEEPSAKES));
    for (const k of KEEPSAKES) { const { gx, gy, roams = 0 } = HOMES[k]; for (const dx of [-roams, roams]) for (const dy of [-roams, roams]) expect(groundAt(Math.floor(gx + dx), Math.floor(gy + dy)), k).not.toBe('grass'); }
  });
  it('gives every competition its own', () => expect(Object.keys(PRIZE_OF).sort()).toEqual([...COMPETITION_IDS].sort()));
  it('draws them all small, whole and on the ground', () => {
    const poses: KeepsakePose[] = [{ id: 'goose', honk: true }, { id: 'pig', step: 1 }, { id: 'goat', chew: true }, { id: 'mask' }, { id: 'cup' }, { id: 'egg', rock: 1 },
      ...(['chest', 'boots', 'bigcup', 'plaque', 'hedge', 'colours', 'roses', 'plank', 'chair', 'pie', 'bust', 'scarecrow', 'mudflag', 'fort', 'parrot', 'luggage', 'turf', 'scroll', 'gear'] as const).map((id) => ({ id })), ...[0, 1, 2, 3].map((bites) => ({ id: 'cheese' as const, bites }))];
    expect(new Set(poses.map((p) => p.id))).toEqual(new Set([...KEEPSAKES, ...QUEST_CARGO]));
    const widths = poses.map((p) => {
      const a = keepsakeArt(p); expect(a.w).toBeLessThan(40); expect(a.h).toBeLessThan(40);
      expect(Array.from({ length: a.w }, (_, x) => a.get(x, a.h - 1).alpha).some((v) => v > 0)).toBe(true);
      expect(prizeCartArt(a).h).toBeGreaterThan(a.h); return a.w;
    });
    expect(widths.slice(-4)).toEqual([...widths.slice(-4)].sort((a, b) => b - a));
    const pig = keepsakeArt({ id: 'pig', step: 0 }), dirty = muddied(pig);
    expect(dirty.data).not.toEqual(pig.data); expect(muddied(pig).data).toEqual(dirty.data);
  });
});

describe('counting out the prize', () => {
  it('uses more coins for more money, within reason', () => {
    expect(coinsFor(0)).toBe(0); expect(coinsFor(15)).toBeGreaterThan(1); expect(coinsFor(420)).toBeGreaterThan(coinsFor(70)); expect(coinsFor(1000)).toBe(MOST_COINS); expect(coinsFor(9999)).toBe(MOST_COINS);
  });
  it('only ever goes up, and ends on the prize exactly', () => {
    for (const sum of [15, 70, 333, 1000]) { const n = coinsFor(sum), said = Array.from({ length: n + 1 }, (_, i) => countAt(sum, i, n)); expect(said).toEqual([...said].sort((a, b) => a - b)); expect(said[n]).toBe(sum); }
  });
});
