// The keep's rooms: buying and pulling down, the one rule each changes, and a save that keeps them.
import { describe, expect, it } from 'vitest';
import { HOUSE_IDS, livery } from '../../src/art/knights/palette';
import { emptyRoomArt, ROOM_ART, roomArt } from '../../src/art/knights/village/rooms';
import {
  buildRoom, CHECKS, enterCompetition, finish, gameFrom, leaveThemToIt, isOver, newGame, nextWeek, onThisWeek, pullDownRoom, saveOf, whyNot, whyNotEnter, type Game,
} from '../../src/knights/game';
import { endWeek, HOUSE, hurt, knightIn, turnOf, wageBill, whereabouts, type HouseState } from '../../src/knights/house';
import { checkKeep, homeEarly, KEEP, keepSteps, newKeep, ROOM_COSTS, ROOM_IDS, roomCost, ROOMS, whyNotRoom, type HasKeep, type Rode, type RoomId } from '../../src/knights/keep';
import { COMPETITION_NUMBERS, type Offer } from '../../src/knights/tourney';
import { middle, playHouse, STYLES } from './houseBots';
import { comfortProblems } from '../../src/knights/ui/rules';
import { KEEP_CSS } from '../../src/knights/ui/screens/keep';

const start = (seed = 7, crowns = 5000): Game => { const g = newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' }); return { ...g, house: { ...g.house, crowns } }; };
const withRooms = (g: Game, ...ids: RoomId[]): Game => ids.reduce((at, id) => { const done = buildRoom(at, id); if (!done.ok) throw new Error(done.message); return done.game; }, g);
/** A house and a keep on their own, with whatever results the test wants. */
const week = (g: Game, rode: readonly Rode[] = []): HasKeep => endWeek<HasKeep>({ house: g.house, keep: g.keep }, keepSteps(() => rode));
const lastDay = (g: Game): Game => ({ ...g, house: { ...g.house, week: 12 } });
const total = (h: HouseState, id: string): number => Object.values(knightIn(h, id)!.stats).reduce((a, b) => a + b, 0);
const offer = (competition: Offer['competition']): Offer => ({ id: `s1-w1-${competition}-test`, competition, season: 1, week: 1, seed: 5 });
const offering = (g: Game, o: Offer): Game => ({ ...g, competitions: { ...g.competitions, calendar: [...g.competitions.calendar, o] } });

describe('building', () => {
  it('has fewer spaces than half the rooms, and takes the price', () => {
    expect(KEEP.spaces).toBeLessThan(ROOM_IDS.length / 2);
    const g = withRooms(start(), 'hall');
    expect(g.keep.rooms).toEqual(['hall']); expect(g.house.crowns).toBe(5000 - ROOM_COSTS.hall);
    expect(g.house.diary.lines.slice(-1)[0]).toMatchObject({ crowns: -ROOM_COSTS.hall });
  });
  it('costs more every time, and never less for changing your mind', () => {
    let g = start(1, 50_000), last = 0;
    for (const id of ['baths', 'costumes', 'press'] as const) { const cost = roomCost(g.keep, id); expect(cost).toBeGreaterThan(last); last = cost; g = withRooms(g, id); }
    const before = roomCost(g.keep, 'library'), purse = g.house.crowns, gone = pullDownRoom(g, 'press');
    expect(gone).toMatchObject({ ok: true, game: { keep: { rooms: ['baths', 'costumes'] }, house: { crowns: purse } } });
    if (gone.ok) expect(roomCost(gone.game.keep, 'library')).toBe(before);
  });
  it('says no in plain words, and changes nothing', () => {
    const poor = start(1, 100), full = withRooms(start(1, 50_000), 'hall', 'maps', 'guests', 'cheese');
    expect(whyNotRoom(poor, 'hall')).toBe(`Needs ${ROOM_COSTS.hall - 100} more crowns`);
    expect(buildRoom(full, 'baths')).toMatchObject({ ok: false }); expect(whyNotRoom(full, 'hall')).toMatch(/already/);
    expect(pullDownRoom(poor, 'hall')).toMatchObject({ ok: false });
  });
});

describe('what each room changes', () => {
  it('great hall: a win teaches everybody, even in bed, and a loss nobody', () => {
    const base = start(), g = { ...base, house: hurt(base.house, 'pip', 2, 'a fence') }, hall = withRooms(g, 'hall'), won: Rode[] = [{ competition: 'goose', place: 1 }];
    expect(total(week(hall, won).house, 'pip')).toBe(total(g.house, 'pip') + 1);
    expect(total(week(hall, [{ competition: 'goose', place: 2 }]).house, 'pip')).toBe(total(g.house, 'pip'));
    expect(total(week(g, won).house, 'pip')).toBe(total(g.house, 'pip'));
  });

  it('map room: home the same day, unless they are hurt or on a quest', () => {
    const ride = (g: Game): Game => {
      const [o] = onThisWeek(g), entered = enterCompetition(g, o!.id, ['torra']);
      if (!entered.ok) throw new Error(entered.message);
      let at = entered.game; while (!isOver(at.competitions.running!)) at = leaveThemToIt(at);
      return finish(at).game;
    };
    let fit = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const out = ride(nextWeek(withRooms(start(seed), 'maps'))), at = whereabouts(out.house, 'torra').at;
      expect(at).toBe(out.competitions.finished[0]!.hurts.length ? 'hurt' : 'home');
      if (at === 'home') { fit++; expect(whyNot(out, onThisWeek(out)[1]!, 'torra') ?? '').not.toMatch(/^Busy/); }
      expect(whereabouts(ride(nextWeek(start(seed))).house, 'torra').at).toBe('busy');
    }
    expect(fit).toBeGreaterThan(5);
    const away: HouseState = { ...start().house, busy: { torra: { kind: 'quest', id: 'q', title: 'A quest', freeFrom: 4 } } };
    expect(homeEarly({ ...newKeep(), rooms: ['maps'] }, away, ['torra'])).toEqual(away);
  });

  it('guest wing: your own Quarter-Day, every season, once', () => {
    const mine = (g: Game): Offer[] => g.competitions.calendar.filter((o) => o.id.endsWith('hosted'));
    let g = withRooms(start(), 'guests');
    expect(mine(g)).toMatchObject([{ week: KEEP.hostWeek, competition: 'quarterday', season: 1 }]);
    const gone = pullDownRoom(g, 'guests'); expect(gone.ok && mine(gone.game)).toEqual([]);
    for (let i = 0; i < 5; i++) g = nextWeek(g);
    expect(onThisWeek(g).map((o) => o.id)).toContain(mine(g)[0]!.id);
    expect(whyNotEnter(g, mine(g)[0]!, ['torra'])).toBeNull();
    for (let i = 0; i < 7; i++) g = nextWeek(g);
    expect(g.house).toMatchObject({ season: 2, week: 1 }); expect(mine(g)).toMatchObject([{ season: 2 }]);
    // Too late this season: it waits for the next.
    let late = start(); for (let i = 0; i < 8; i++) late = nextWeek(late);
    late = withRooms({ ...late, house: { ...late.house, crowns: 5000 } }, 'guests'); expect(mine(late)).toEqual([]);
  });

  it('cheese: pays what you can’t, once a season, and word still gets round', () => {
    const g = withRooms(start(), 'cheese'), broke: Game = { ...g, house: { ...g.house, crowns: 70, renown: 10 } };
    const once = week(broke);
    expect(once.house).toMatchObject({ owed: 0, crowns: 60, renown: 8 }); expect(once.keep.cheese).toBe(1);
    expect(week({ ...g, ...once }).house.owed).toBeGreaterThan(0);
    const next = week({ ...g, ...once, house: { ...once.house, season: 2 } }); expect(next.house.owed).toBe(0);
    expect(week(g).keep.cheese).toBe(0);
  });

  it('cheese: with every week paid, it pays the last one of the season instead', () => {
    const last = (h: Partial<HouseState>): Game => { const g = withRooms(start(), 'cheese'); return { ...g, house: { ...g.house, week: 12, crowns: 500, ...h } }; };
    const paid = week(last({})), bill = wageBill(last({}).house), without = week({ ...last({}), keep: newKeep() });
    expect(paid.house.crowns - without.house.crowns).toBe(bill); expect(paid.keep.cheese).toBe(1); expect(paid.house.owed).toBe(0);
    // Already used this season, or not the last week: nothing comes back.
    const used = last({}); expect(week({ ...used, keep: { ...used.keep, cheese: 1 } }).house.crowns).toBe(without.house.crowns);
    expect(week(last({ week: 11 })).keep.cheese).toBe(0);
  });

  it('baths: nobody misses more than one week', () => {
    const g = start(), hurting: Game = { ...g, house: hurt(g.house, 'pip', 4, 'a troll') }, out = week(withRooms(hurting, 'baths'));
    expect(out.house.hurt['pip']).toBe(turnOf(g.house) + 2); expect(whereabouts(out.house, 'pip')).toEqual({ at: 'hurt', weeks: 1 });
    expect(whereabouts(week(hurting).house, 'pip')).toEqual({ at: 'hurt', weeks: 4 });
    const again = week({ ...g, ...out }); expect(whereabouts(again.house, 'pip').at).toBe('home');
  });

  it('trophies: three times the renown for the first of each kind, and only the first', () => {
    const g = withRooms(start(), 'trophies'), won: Rode[] = [{ competition: 'goose', place: 1 }, { competition: 'grudge', place: 1 }, { competition: 'pigfair', place: 2 }];
    const prize = (id: 'goose' | 'grudge'): number => COMPETITION_NUMBERS[id].prizes[0]!.renown, out = week(g, won);
    expect(out.house.renown).toBe(2 * (prize('goose') + prize('grudge'))); expect(out.keep.cups).toEqual(['goose', 'grudge']);
    expect(week({ ...g, ...out }, won).house.renown).toBe(out.house.renown);
  });

  it('library: a finished stat gets three more points of room, as the season ends', () => {
    const g = withRooms(start(), 'library'), house = { ...g.house, knights: g.house.knights.map((k) => (k.id === 'torra' ? { ...k, ceilings: { ...k.ceilings, strength: k.stats.strength }, stats: { ...k.stats, speed: 99 } } : k)) };
    const done: Game = { ...g, house: { ...house, knights: house.knights.map((k) => (k.id === 'torra' ? { ...k, ceilings: { ...k.ceilings, speed: 99 } } : k)) } }, at = knightIn(done.house, 'torra')!.ceilings;
    const later = knightIn(week(lastDay(done)).house, 'torra')!.ceilings;
    expect(later).toMatchObject({ strength: at.strength + KEEP.chapter, speed: 99, melee: at.melee });
    expect(knightIn(week(done).house, 'torra')!.ceilings).toEqual(at);
  });

  it('dressing-up: anybody, whatever their class or however good', () => {
    const g = start(), dressed = withRooms(g, 'costumes');
    for (const id of ['novices', 'heavies', 'garden'] as const) {
      const o = offer(id), barred = g.house.knights.filter((k) => whyNot(g, o, k.id) !== null);
      expect(barred.length, id).toBeGreaterThan(0);
      for (const k of barred) {
        expect(whyNot(dressed, o, k.id)).toBeNull();
        if (id !== 'garden') expect(enterCompetition(offering(dressed, o), o.id, [k.id])).toMatchObject({ ok: true });
      }
    }
    // Still not famous enough for the Duke.
    expect(whyNotEnter(offering(dressed, offer('garden')), offer('garden'), ['pip'])).toMatch(/renown/);
  });

  it('printing: a loss brings the winner’s renown, and a win no more than it did', () => {
    const g = withRooms(start(), 'press'), after = (place: number): number => week(g, [{ competition: 'quarterday', place }]).house.renown, { prizes } = COMPETITION_NUMBERS.quarterday;
    expect(after(1)).toBe(0); expect(after(2)).toBe(prizes[0]!.renown - prizes[1]!.renown); expect(after(8)).toBe(prizes[0]!.renown);
  });

  it('pages: a beginner each season, for nothing, while there is a bed', () => {
    let g: HasKeep = lastDay(withRooms(start(), 'pages'));
    const purse = g.house.crowns, wages = g.house.knights.reduce((n, k) => n + k.wage, 0);
    g = week({ ...start(), ...g });
    expect(g.house.knights).toHaveLength(5); expect(g.house.crowns).toBe(purse - wages);
    for (let i = 0; i < 12; i++) g = week({ ...start(), ...g, house: { ...g.house, week: 12 } });
    expect(g.house.knights).toHaveLength(HOUSE.most); expect(new Set(g.house.knights.map((k) => k.name)).size).toBe(HOUSE.most);
    expect(JSON.stringify(g.house.lastWeek!.lines)).toMatch(/no bed/);
  });
});

describe('the keep in the game', () => {
  it('reads the week’s real results, wherever they come from', () => {
    let wins = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const g = withRooms(start(seed), 'trophies'), entered = enterCompetition(g, onThisWeek(g)[0]!.id, ['torra']);
      // Walked out on, so the week finishes it.
      const out = nextWeek(entered.ok ? entered.game : g), won = out.competitions.finished[0]!.finishes[0]!.place === 1;
      expect(out.keep.cups).toEqual(won ? ['goose'] : []); wins += won ? 1 : 0;
    }
    expect(wins).toBeGreaterThan(0);
  });
  it('is saved, and an older save starts with four empty rooms', () => {
    const g = withRooms(start(), 'hall', 'guests'), { sections } = JSON.parse(JSON.stringify(saveOf(g))) as ReturnType<typeof saveOf>;
    expect(CHECKS['keep']!(sections.keep)).toBeNull(); expect(gameFrom(sections)).toEqual(g);
    const { keep: _, ...older } = sections; expect(gameFrom(older)!.keep).toEqual(newKeep());
    for (const bad of [{ ...newKeep(), rooms: ['moat'], built: 1 }, { ...newKeep(), rooms: ['hall'] }, { ...newKeep(), rooms: ['hall', 'hall'], built: 2 }, { ...newKeep(), cups: ['chess'] }]) expect(checkKeep(bad)).not.toBeNull();
  });
});

describe('how it looks', () => {
  it('has a different picture of every room, in any colours', () => {
    const seen = new Set<string>([emptyRoomArt().data.join()]);
    for (const id of ROOM_IDS) { const art = roomArt(id, livery('dragon')); expect([art.w, art.h]).toEqual([ROOM_ART.w, ROOM_ART.h]); seen.add(art.data.join()); for (const h of HOUSE_IDS) roomArt(id, livery(h)); }
    expect(seen.size).toBe(ROOM_IDS.length + 1);
  });
  it('is comfortable on a phone, and says its rules briefly', () => {
    expect(comfortProblems(KEEP_CSS)).toEqual([]);
    for (const id of ROOM_IDS) { expect(ROOMS[id].rule.length).toBeLessThanOrEqual(130); expect(ROOMS[id].about.length).toBeLessThanOrEqual(100); }
  });
});

describe('the money', () => {
  it('gives a house with a finished town something to spend on, without ruining it', { timeout: 60_000 }, () => {
    const play = (style: Parameters<typeof playHouse>[2]) => Array.from({ length: 16 }, (_, i) => playHouse(i * 7919 + 1, 5, style));
    const plain = play(STYLES.sensible), roomy = play(STYLES.roomy), putBy = (all: typeof plain): number => middle(all.map((c) => c.seasons[4]!.crowns / c.seasons[4]!.bill));
    expect(putBy(roomy)).toBeLessThan(putBy(plain) * 0.75);
    expect(middle(roomy.map((c) => c.seasons[4]!.rooms))).toBeGreaterThanOrEqual(3);
    expect(roomy.reduce((n, c) => n + c.owing, 0)).toBeLessThan(20);
  });
});
