// The Armoury page: what can be bought, made better, mended and sold, and what the smith and the horse dealer do about it.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GEAR_ART, gearArt, livery } from '../../src/art/knights';
import { add, ARMOURY_TUNING as T, buy, dealerAt, dealerBack, FOR_SALE, horsesOn, horseWords, inLastSeason, KIND_TEXT, priceOf, seasonsOf, thingIn, upgradeOf, whyNotUse, worth, type NewThing, type ThingSlot } from '../../src/knights/armoury';
import { atDealer, buyHorse, buyThing, CHECKS, enterCompetition, gameFrom, improveThing, isOut, mendedIn, mendThing, newGame, nextWeek, onThisWeek, saveOf, SCREENS, seeDealer, sellThing, setsFor, type Desk, type Game } from '../../src/knights/game';
import { turnOf } from '../../src/knights/house';
import { open } from '../../src/knights/ui/screens/armoury';
import { StubNode, stubDocument } from '../ui/stubDom';
import { signedForGood } from './forGood';

vi.mock('../../src/knights/ui/faces', () => ({ face: () => new StubNode('span'), crowns: (n: number) => new StubNode('span', String(n)) }));
vi.mock('../../src/knights/joust/canvas', () => ({ toCanvas: () => new StubNode('canvas') }));

vi.mock('../../src/knights/ui/motion', async (real) => ({ ...(await real<object>()), isCalm: () => true }));

type Building = Game['village']['buildings'][number]['id'];
const ALL = ['stables', 'armoury', 'smithy', 'fletcher'] as const;
const rich = (g: Game, crowns = 5000): Game => ({ ...g, house: { ...g.house, crowns } });
const start = (week = 4, ...ids: Building[]): Game => {
  let g = signedForGood(newGame({ seed: 11, name: 'Test', colours: 'emerald' }));
  while (turnOf(g.house) < week) g = nextWeek(g);
  // Off in a corner: nobody has to walk there.
  return rich({ ...g, village: { ...g.village, buildings: [...g.village.buildings, ...ids.map((id, i) => ({ uid: g.village.nextUid + i, id, gx: 0, gy: 0 }))], nextUid: g.village.nextUid + ids.length } });
};
const yes = (done: { ok: true; game: Game } | { ok: false; message: string }): Game => { if (!done.ok) throw new Error(done.message); return done.game; };
const no = (done: { ok: true; game: Game } | { ok: false; message: string }): string => { if (done.ok) throw new Error('that should not have been allowed'); return done.message; };
const newest = (g: Game): string => g.armoury.things[g.armoury.things.length - 1]!.id;
const own = (g: Game, id: string) => thingIn(g.armoury, id)!;
const give = <S extends ThingSlot>(g: Game, what: NewThing<S>, more: object = {}): Game => { const { armoury, thing } = add(g.armoury, what); return { ...g, armoury: { ...armoury, things: armoury.things.map((t) => (t.id === thing.id ? { ...t, ...more } : t)) } }; };

describe('making things better', () => {
  it('takes everything the shop sells, and every horse, to Master', () => {
    for (const slot of FOR_SALE) for (const kind of Object.keys(KIND_TEXT[slot])) {
      let g = start(4, ...ALL); g = yes(buyThing(g, slot, kind as never)); const id = newest(g), price = priceOf(slot, kind);
      for (const [step, wait] of [[1, 1], [2, 3]] as const) {
        const before = g.house.crowns; g = yes(improveThing(g, id));
        expect(before - g.house.crowns, `${slot} ${kind}`).toBe(Math.round(price * [0.5, 1][step - 1]!));
        for (let w = wait; w > 0; w--) { expect(whyNotUse(own(g, id), turnOf(g.house))).toBe(`Being worked on, back ${w === 1 ? 'next week' : `in ${w} weeks`}`); expect(no(sellThing(g, id))).toBe('Not here at the moment'); g = rich(nextWeek(g)); }
        expect(own(g, id).step).toBe(step); expect(whyNotUse(own(g, id), turnOf(g.house))).toBeNull();
      }
      expect(no(improveThing(g, id))).toBe('As good as they come');
    }
    let g = start(4, 'stables'); const bramble = g.armoury.things[0]!.id;
    g = yes(improveThing(g, bramble)); expect(whyNotUse(own(g, bramble), 4)).toBe('In training, back next week');
  });
  it('needs the right building, one job at a time, and nothing broken or out', () => {
    let g = start(4); const bramble = g.armoury.things[0]!.id, pudding = g.armoury.things[1]!.id;
    expect(no(improveThing(g, bramble))).toBe('Needs stables in the village'); expect(no(improveThing(g, 'lances'))).toBe('Needs a fletcher in the village');
    g = start(4, 'stables', 'smithy'); g = yes(improveThing(g, bramble)); expect(no(improveThing(g, pudding))).toBe('Busy with Bramble. Free next week');
    g = give(g, { slot: 'shield', kind: 'curved' }, { mend: 5 }); expect(no(improveThing(g, newest(g)))).toBe('Needs mending first');
    g = give(g, { slot: 'shield', kind: 'small' }); g = yes(improveThing(g, newest(g)));
    g = give(g, { slot: 'shield', kind: 'small' }); expect(no(improveThing(rich(g, 5), newest(g)))).toBe('Busy with the fine small shield. Free next week');
  });
  it('leaves what has gone to an event alone until it is over', () => {
    // The goose, before anybody can buy anything, but a horse still goes.
    let g = signedForGood(newGame({ seed: 11, name: 'Test', colours: 'emerald' })); const bramble = g.armoury.things[0]!.id;
    g = yes(enterCompetition(g, onThisWeek(g)[0]!.id, ['torra'])); expect(isOut(g, bramble)).toBe(true); expect(no(sellThing(g, bramble))).toBe('Out at an event');
  });
  it('does the lances all at once, and leaves the old ones to use meanwhile', () => {
    let g = yes(improveThing(start(4, 'fletcher'), 'lances')); expect(g.armoury.lances).toBe(0); expect(no(improveThing(g, 'lances'))).toContain('Busy with the lances');
    g = rich(nextWeek(g)); expect(g.armoury).toMatchObject({ lances: 1 }); expect(g.armoury.fletching).toBeUndefined();
    g = yes(improveThing(g, 'lances')); for (let i = 0; i < 2; i++) { g = rich(nextWeek(g)); expect(g.armoury.lances).toBe(1); } g = nextWeek(g); expect(g.armoury.lances).toBe(2);
  });
});

describe('buying and selling', () => {
  it('never makes a profit, however much work has gone in', () => {
    for (const slot of FOR_SALE) for (const kind of Object.keys(KIND_TEXT[slot])) for (const step of [0, 1, 2] as const) {
      let paid = priceOf(slot, kind), thing = buy({ things: [], lances: 0, wearing: {}, next: 1 }, { slot, kind: kind as never }).thing;
      for (let s = 0; s < step; s++) { const next = upgradeOf(thing)!; paid += next.crowns; thing = { ...thing, step: next.step, paid }; }
      expect(worth(thing, 1)).toBeLessThanOrEqual(paid / 2);
    }
    const g = start(7), before = g.house.crowns, [horse] = atDealer(g)!, after = yes(sellThing(yes(buyHorse(g, horse!.id)), `thing-${g.armoury.next}`));
    expect(before - after.house.crowns).toBe(horse!.crowns - Math.floor((horse!.crowns / 2) * (1 - seasonsOf(horse!.horse, 7) * T.horseAges)));
    // Going round and round only ever costs money.
    expect(atDealer(after)!.map((h) => h.id)).not.toContain(horse!.id);
  });
  it('gives nothing for a horse who was here first, less each season for one who was not, and less for a dent', () => {
    const g = start(4); expect(worth(g.armoury.things[0]!, 4)).toBe(0);
    const { thing } = buy(g.armoury, { slot: 'horse', kind: 'fast', horse: { name: 'Ham', coat: 'grey', since: 7 } }, 200);
    expect([7, 19, 43, 100].map((t) => worth(thing, t))).toEqual([100, 83, 50, 0]);
    const plate = buy(g.armoury, { slot: 'armour', kind: 'plate' }).thing; expect(worth({ ...plate, mend: 6 }, 4)).toBe(39);
  });
  it('stops when the stalls or the racks are full, or the purse is empty', () => {
    let g = start(7); g = yes(buyHorse(g, atDealer(g)![0]!.id)); expect(no(buyHorse(g, atDealer(g)![0]!.id))).toBe('No stall free');
    for (let i = 0; i < T.room.things; i++) g = yes(buyThing(g, 'shield', 'small')); expect(no(buyThing(g, 'shield', 'small'))).toBe('No room on the racks');
    expect(no(buyThing(rich(start(4), 10), 'armour', 'plate'))).toBe('Costs 80 more than you have');
    let big = start(7, ...ALL); for (const h of atDealer(big)!) big = yes(buyHorse(big, h.id)); expect(atDealer(big)).toEqual([]);
  });
});

describe('the smith', () => {
  const broken = (n: number, ...ids: Building[]): { g: Game; ids: string[] } => { let g = start(5, ...ids); const got: string[] = []; for (let i = 0; i < n; i++) { g = give(g, { slot: 'shield', kind: 'small' }, { mend: 5, used: i }); got.push(newest(g)); } return { g, ids: got }; };
  it('mends what was used last first, one a week, or three with a smithy, and the page says when', () => {
    for (const [yard, each] of [[[], 1], [['smithy'], 3]] as [Building[], number][]) {
      let { g, ids } = broken(5, ...yard); const said = ids.map((id) => mendedIn(g, id));
      expect(said).toEqual([4, 3, 2, 1, 0].map((at) => 1 + Math.floor(at / each)));
      for (let w = 1; w <= Math.max(...said); w++) { g = rich(nextWeek(g)); ids.forEach((id, i) => expect(!own(g, id).mend, `${id} week ${w}`).toBe(said[i]! <= w)); }
    }
  });
  it('lets you say what goes first', () => {
    let { g, ids } = broken(3); const crowns = g.house.crowns; g = yes(mendThing(g, ids[0]!)); expect(crowns - g.house.crowns).toBe(5);
    expect(whyNotUse(own(g, ids[0]!), 5)).toBe('With the smith, back next week'); expect(no(mendThing(g, ids[1]!))).toBe('The smith is full up this week'); expect(mendedIn(g, ids[2]!)).toBe(2);
    g = nextWeek(g); expect(whyNotUse(own(g, ids[0]!), 6)).toBeNull(); expect(own(g, ids[2]!).mend).toBe(5);
  });
  it('waits for a house with nothing in the purse, and never makes it owe wages', () => {
    const { g, ids } = broken(1), next = nextWeek(rich(g, 60)); expect(own(next, ids[0]!).mend).toBe(5); expect(next.house.lastWeek!.lines.some((l) => l.text.startsWith('Oats'))).toBe(false);
  });
  it('earns less while it works, but never less than nothing', () => {
    const text = 'The smithy was busy with your things', cost = (g: Game): number => nextWeek(g).house.lastWeek!.lines.find((l) => l.text === text)?.crowns ?? 0, { g } = broken(3, 'smithy');
    const made = nextWeek(g).house.lastWeek!.lines.find((l) => l.text === 'Work in the village')?.crowns ?? 0;
    expect(cost(g)).toBe(-Math.min(30, made)); expect(cost(broken(3).g)).toBe(0); expect(cost(start(5, 'smithy'))).toBe(0);
  });
  it('feeds the horses from the week the armoury opens', () => {
    const oats = (g: Game): number => nextWeek(g).house.lastWeek!.lines.find((l) => l.text === 'Oats for 2 horses')?.crowns ?? 0; expect(oats(start(3))).toBe(0); expect(oats(start(4))).toBe(-2 * T.eats);
  });
});

describe('the horse dealer', () => {
  it('comes in week 7 and every four weeks after, for two weeks', () => {
    expect(Array.from({ length: 24 }, (_, i) => i + 1).filter((t) => dealerAt(t) !== null)).toEqual([7, 8, 11, 12, 15, 16, 19, 20, 23, 24]);
    expect([1, 7, 9, 11].map(dealerBack)).toEqual([7, 11, 11, 15]);
  });
  it('brings one of each kind, all with names of their own, and different ones next time', () => {
    const { armoury } = start(4), names = new Set<string>(), ages = new Set<number>();
    for (let seed = 0; seed < 60; seed++) for (const t of [7, 11]) {
      const horses = horsesOn(armoury, seed, t)!; expect(new Set(horses.map((h) => h.kind)).size).toBe(3); expect(new Set(horses.map((h) => h.horse.name)).size).toBe(3);
      for (const h of horses) { const old = seasonsOf(h.horse, t), left = 1 - old * T.horseAges; expect(h.crowns).toBeGreaterThanOrEqual(T.horse.from * left - 5); expect(h.crowns).toBeLessThanOrEqual(T.horse.to * left + 5); expect(inLastSeason(h.horse, t)).toBe(false); names.add(h.horse.name); ages.add(old); }
    }
    expect(names.size).toBeGreaterThan(30); expect([...ages].sort()).toEqual([0, 1, 2, 3]);
  });
  it('still has the others when you have bought one, after closing the game and a week later', () => {
    let g = seeDealer(start(7)); const all = atDealer(g)!; g = yes(buyHorse(g, all[1]!.id));
    g = gameFrom(JSON.parse(JSON.stringify(saveOf(g).sections)) as Record<string, unknown>)!; expect(CHECKS.armoury(g.armoury)).toBeNull();
    expect(atDealer(g)).toEqual([all[0], all[2]]); expect(atDealer(nextWeek(g))).toEqual([all[0], all[2]]);
    expect(own(g, newest(g))).toMatchObject({ slot: 'horse', kind: all[1]!.kind, horse: all[1]!.horse, paid: all[1]!.crowns });
    // And somebody can ride it.
    expect(setsFor(g, ['pip'], { pip: { horse: newest(g) } }).pip).toEqual({ horse: newest(g) });
  });
  it('is on the village notice until you have been to look', () => {
    const def = SCREENS.find((s) => s.id === 'armoury')!; expect(def.when!(start(3))).toBe(false); expect(def.when!(start(4))).toBe(true);
    expect(def.notice!(start(6))).toBeNull(); expect(def.notice!(start(7))).toBe('Horses for sale'); expect(def.notice!(seeDealer(start(7)))).toBeNull();
  });
});

describe('the page', () => {
  beforeEach(() => { stubDocument(); });
  const page = (first: Game, about?: string): string => { let g = first; return (open({ game: () => g, keep: (n: Game) => { g = n; }, set: () => {}, say: () => {}, tell: () => {} } as unknown as Desk<Game>, about).node as unknown as StubNode).textContent; };
  it('says when each thing is back, and why it can’t be made better', () => {
    let g = give(start(5, 'smithy'), { slot: 'armour', kind: 'plate' }); const id = newest(g); g = yes(improveThing(g, id));
    expect(page(g)).toContain('Being worked on, back next week'); expect(page(g, id)).not.toContain('Sell'); expect(page(start(5), 'lances')).toContain('Needs a fletcher in the village');
  });
  it('has everything for sale in the shop, and says when the dealer is back', () => {
    const shop = page(start(5), 'shop'); for (const slot of FOR_SALE) for (const { name } of Object.values(KIND_TEXT[slot])) expect(shop).toContain(name);
    expect(page(start(5), 'dealer')).toContain('first expected in 2 weeks, in week 7'); expect(page(start(7), 'dealer')).toContain(atDealer(start(7))![0]!.horse.name);
    expect(page(start(7), 'dealer')).toContain(horseWords(atDealer(start(7))![0]!.horse, 7)[1]); expect(page(start(7), 'thing-1')).toContain('Knows Torra.');
  });
  it('draws every kind of thing whole, and every step of it differently', () => {
    const c = livery('emerald');
    for (const [slot, kinds] of Object.entries(KIND_TEXT)) for (const kind of Object.keys(kinds)) {
      const steps = ([0, 1, 2] as const).map((s) => gearArt(slot, kind, s, c)); expect(new Set(steps.map((b) => b.data.join())).size, `${slot} ${kind}`).toBe(3);
      expect(steps[0]).toMatchObject(GEAR_ART); expect(steps[0]!.data.some((v) => v > 0)).toBe(true);
    }
  });
});
