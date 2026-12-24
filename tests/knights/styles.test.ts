// How each rival house rides (src/knights/rivals/styles.ts): that the habits are true, that knowing one is
// worth something and not too much, and that you find them out by riding.
import { describe, expect, it } from 'vitest';
import { CALLS, jouster, leanings, simulateJoust, startJoust, tellOf, type Call, type Jouster } from '../../src/match/joust';
import { KNIGHT_IDS } from '../../src/art/knights/roster';
import { dealStyles, fightingTalk, metHouse, newLedger, RIVALS_TUNING as T, STYLE_IDS, STYLES, styleEffects, type RivalLedger, type StyleId } from '../../src/knights/rivals';
import { expects } from '../../src/knights/rivals/styles';
import { houseOf } from '../../src/knights/houses';
import { enter, rivalHouses, type Offer, type Rival } from '../../src/knights/tourney';
import { asJouster } from '../../src/knights/tourney/sports';
import { newGame } from '../../src/knights/game';
import { startNeighbours } from '../../src/knights/neighbours';
import { both, knows, reads, wins } from './styleBots';
import { flat, RICH } from './tourneyBots';

const styled = (r: Jouster, id: StyleId): Jouster => ({ ...r, effects: styleEffects(id) });
const offer: Offer = { id: 'x', competition: 'quarterday', season: 1, week: 4, seed: 9 };

/** Every pass of many jousts between equals, just before it is ridden, with the call the right-hand rider then made. */
function passes(id: StyleId, each = 150): { expected: Call | null; made: Call; dropped: Call | null }[] {
  return KNIGHT_IDS.flatMap((k, i) => Array.from({ length: each }, (_, s) => {
    const me = jouster(k), m = simulateJoust({ seed: s * 7919 + i * 1000003, left: me, right: styled(me, id) });
    let score = { left: 0, right: 0 };
    return m.passes.map((p, n) => {
      const before = { ...m, passes: m.passes.slice(0, n), score, verdict: null }, last = m.passes[n - 1];
      score = p.score;
      return { expected: expects(id, before, 'right'), made: p.calls.right, dropped: last?.edge === 'right' ? last.calls.right : null };
    });
  }).flat());
}

describe('the seven riding styles', () => {
  it('goes to the house whose letters talk that way', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const { house } = newGame({ seed, name: 'House Test', colours: 'dragon' }), writes = new Map(startNeighbours(house, 0).neighbours.map((n) => [n.house, n.who as string]));
      for (const h of rivalHouses(seed, 1, 'dragon')) expect(h.riders[0]!.style, `${h.house}, seed ${seed}`).toBe(writes.get(h.house));
    }
  });

  it('gives each house one of its own, the same all career, whatever its riders are like', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const [first, later] = [1, 6].map((season) => rivalHouses(seed, season, RICH.house).map((h) => { expect(new Set(h.riders.map((r) => r.style)).size).toBe(1); return h.riders[0]!.style; }));
      expect([...first!].sort()).toEqual([...STYLE_IDS].sort());
      expect(later).toEqual(first);
      expect(first).toEqual(dealStyles(seed));
    }
  });

  it.each(STYLE_IDS.filter((id) => id !== 'cows'))('%s does what its words say, more often than not', (id) => {
    const told = passes(id).filter((p) => p.expected), kept = told.filter((p) => p.made === p.expected).length / told.length;
    expect(told.length).toBeGreaterThan(200);
    expect(kept).toBeGreaterThan(0.6); expect(kept).toBeLessThan(0.9);
  });

  it('keeps the two promises about what a house will not do', () => {
    const spurs = passes('cows'), worked = passes('moon').filter((p) => p.dropped);
    expect(spurs.filter((p) => p.made === 'spur').length / spurs.length).toBeLessThan(0.1);
    expect(worked.filter((p) => p.made === p.dropped).length / worked.length).toBeLessThan(0.1);
  });

  it('waits for a first pass before copying, repeating or changing its mind', () => {
    const me = jouster('pip');
    for (const id of ['soup', 'hedge', 'moon'] as const) expect(leanings(startJoust({ seed: 1, left: me, right: styled(me, id) }), 'right')).toEqual(leanings(startJoust({ seed: 1, left: me, right: me }), 'right'));
  });

  it('shows in the tell, and is never announced', () => {
    const me = jouster('pip');
    for (const id of STYLE_IDS) for (let seed = 1; seed <= 60; seed++) {
      const m = simulateJoust({ seed, left: me, right: styled(me, id) });
      expect(m.passes.flatMap((p) => p.fired)).toEqual([]);
    }
    const spurring = (id?: StyleId): number => Array.from({ length: 400 }, (_, s) => tellOf(startJoust({ seed: s, left: me, right: id ? styled(me, id) : me }), 'right')!.suggests).filter((c) => c === 'spur').length;
    expect(spurring('cows')).toBeLessThan(spurring());
  });

  it('leaves the choice to anyone who is told what to do', () => {
    const me = jouster('pip');
    for (const call of CALLS) expect(simulateJoust({ seed: 5, left: me, right: styled(me, 'cows') }, { right: [call] }).passes[0]!.calls.right).toBe(call);
  });
});

describe('what knowing a house is worth', () => {
  it.each(STYLE_IDS)('%s: no weaker or stronger if you ignore it, better if you know it, and never easy', (id) => {
    const each = 1000, ignored = wins(undefined, id, each), known = wins(knows(id), id, each), read = wins(reads, id, each), all = wins(both(id), id, each);
    expect(Math.abs(ignored - 0.5), 'ignored').toBeLessThan(0.035);
    expect(known, 'known').toBeGreaterThan(ignored);
    expect(all, 'both').toBeGreaterThan(read);
    expect(all, 'both').toBeLessThan(0.66);
  });
});

describe('finding out', () => {
  const all = rivalHouses(1, 1, RICH.house), AT = houseOf(all), [house] = all, [ann, ben] = house!.riders as [Rival, Rival];
  const met = (n: Record<string, number>): RivalLedger => ({ ...newLedger(), rivals: Object.fromEntries(Object.entries(n).map(([id, times]) => [id, { met: times, won: 0, metNow: times, wonNow: 0, heat: 0, owed: false, settled: 0, last: { season: 1, week: 1 } }])) });
  const riding = (l: RivalLedger) => fightingTalk(l, offer, ann, AT)!.riding;

  it('takes a few jousts with a house, and every rider in it counts', () => {
    const { rumour, habit } = T.learn, style = STYLES[ann.style];
    expect(riding(met({ [ann.id]: rumour - 1 }))).toBeNull();
    expect(riding(met({ [ann.id]: rumour }))).toEqual({ name: null, text: style.rumour });
    expect(riding(met({ [ann.id]: 1, [ben.id]: habit - 2 }))).toEqual({ name: null, text: style.rumour });
    expect(riding(met({ [ben.id]: habit }))).toEqual({ name: style.name, text: style.habit });
    expect(metHouse(met({ 'rival-1-0': 9 }), 'rival-0-0', AT)).toBe(0);
    expect(fightingTalk(met({ [ann.id]: 99 }), { ...offer, competition: 'stranger' }, ann, AT)).toBeNull();
  });

  it('comes with a rider into a competition, and survives a save from before there were styles', () => {
    const entry = enter(offer, RICH, [flat('k0', 45)], rivalHouses(1, 1, RICH.house));
    if (!entry.ok) throw new Error(entry.message);
    for (const e of entry.competition.entrants) expect(Boolean(e.style)).toBe(e.id.startsWith('rival-'));
    const rival = entry.competition.entrants.find((e) => e.style)!, { style: _style, ...old } = rival;
    expect(asJouster(rival).effects!.map((e) => e.name)).toContain(STYLES[rival.style!].name);
    expect((asJouster(old).effects ?? []).some((e) => e.id.startsWith('style-'))).toBe(false);
    expect(fightingTalk(met({ [rival.id]: 99 }), offer, old, AT)!.riding).toBeNull();
  });
});
