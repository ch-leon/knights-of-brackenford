// Quests in the house game: who can go, being away, coming home, the stories, and a save that remembers them all.
import { describe, expect, it } from 'vitest';
import {
  boardIsUp, candidates, CHECKS, gameFrom, homeThisWeek, mostFor, newGame, nextWeek, outing, outOnQuests, QUESTING, questWords, saveOf, sendParty, whyNotSend, type Game,
} from '../../src/knights/game';
import { SEASON, whereabouts } from '../../src/knights/house';
import { nextPart, questDef, type QuestId } from '../../src/knights/quests';
import { comfortProblems } from '../../src/knights/ui/rules';
import { questList, QUESTS_CSS, rewardWords } from '../../src/knights/ui/screens/quests';

const start = (seed = 7): Game => newGame({ seed, name: 'Quest Test', colours: 'lastlight-teal' });
function saved(game: Game): Game {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
}
/** A board with these on it, called q0, q1 and so on. */
const board = (ids: readonly QuestId[], seed = 7): Game => { const g = start(seed); return { ...g, quests: { ...g.quests, offers: ids.map((questId, i) => ({ id: `q${i}`, questId, since: 1, lastWeek: 9 })) } }; };
const must = (sent: ReturnType<typeof sendParty>): Game => { if (!sent.ok) throw new Error(sent.message); return sent.game; };

describe('who can go', () => {
  it('puts the best suited first and the busy last, with why', () => {
    const g = must(sendParty(board(['griffin', 'shoes']), 'q0', ['torra'])), all = candidates(g, g.quests.offers[0]!);
    expect(all).toHaveLength(4); expect(all[0]!.busy).toBeNull();
    expect(all[3]).toMatchObject({ knight: { id: 'torra' }, busy: 'Away, 2 weeks' });
  });

  it('lets three out at once and no more', () => {
    let g = must(sendParty(board(['siege', 'shoes', 'geese']), 'q0', ['torra', 'aldous']));
    expect(outOnQuests(g)).toBe(2); expect(mostFor(g, g.quests.offers[0]!)).toBe(1);
    expect(whyNotSend(g, 'q2', ['cael', 'pip'])).toMatch(/only 1 more/);
    expect(whyNotSend(g, 'q1', ['cael', 'pip'])).toMatch(/Only 1 more/);
    g = must(sendParty(g, 'q1', ['cael']));
    expect(outOnQuests(g)).toBe(QUESTING.mostAway); expect(whyNotSend(g, 'q2', ['pip'])).toMatch(/3 are away/);
  });

  it('says why not, and changes nothing', () => {
    const g = board(['siege', 'griffin']);
    expect(whyNotSend(g, 'q0', [])).toBe('Pick at least 2'); expect(whyNotSend(g, 'q1', [])).toBe('Pick who goes');
    expect(whyNotSend(g, 'q0', ['torra'])).toMatch(/at least 2/); expect(whyNotSend(g, 'gone', ['torra'])).toMatch(/no longer/);
    expect(sendParty(g, 'q0', ['torra'])).toMatchObject({ ok: false }); expect(g).toEqual(board(['siege', 'griffin']));
  });

  it('warns when they would miss the Grand Tourney', () => {
    const g = board(['siege']), at = (week: number): Game => ({ ...g, house: { ...g.house, week } });
    const { weeks } = questDef('siege');
    expect(outing(at(SEASON.weeks - weeks), 'q0', ['torra', 'aldous'])!.missesGrand).toBe(false);
    expect(outing(at(SEASON.weeks - weeks + 1), 'q0', ['torra', 'aldous'])!.missesGrand).toBe(true);
  });
});

describe('away and home again', () => {
  it('is gone for as long as it said, then paid or hurt, once, saved every week', () => {
    const endings = new Set<boolean>();
    for (let seed = 1; seed <= 12; seed++) {
      let g = saved(must(sendParty(board(['siege'], seed), 'q0', ['torra', 'aldous'])));
      const { weeks, pay, hurt } = questDef('siege');
      for (let w = 0; w < weeks; w++) { expect(whereabouts(g.house, 'torra')).toMatchObject({ at: 'busy', weeks: weeks - w }); expect(homeThisWeek(g)).toEqual([]); g = saved(nextWeek(g)); }
      const [n] = homeThisWeek(g);
      endings.add(n!.success);
      expect(whereabouts(g.house, 'torra')).toEqual(n!.success ? { at: 'home' } : { at: 'hurt', weeks: hurt });
      const line = g.house.lastWeek!.lines.filter((l) => l.text === n!.story);
      expect(line).toHaveLength(1); if (n!.success) expect(line[0]).toMatchObject({ crowns: pay.coins, renown: pay.renown });
      expect(questList(g)[0]!.what).toBe('home');
      expect(homeThisWeek(nextWeek(g))).toEqual([]);
    }
    expect([...endings].sort()).toEqual([false, true]);
  });

  it('remembers the story through a save, and picks it up where it left off', () => {
    let g = must(sendParty(board(['siege']), 'q0', ['torra', 'aldous']));
    while (!homeThisWeek(g).length) g = nextWeek(g);
    const [n] = homeThisWeek(g), next = nextPart('siege', n!.success ? 'success' : 'failure')!;
    expect(n!.more).toBe(true);
    for (let w = 0; w < 12 && !g.quests.offers.some((o) => o.questId === next); w++) g = saved(nextWeek(g));
    const offer = g.quests.offers.find((o) => o.questId === next)!;
    expect(questWords(g, offer).recall).toMatch(/Torra and Aldous|Aldous and Torra/);
  });
});

describe('the board', () => {
  it('goes up in week 3', () => { let g = start(); expect(boardIsUp(g)).toBe(false); g = nextWeek(nextWeek(g)); expect(g.house.week).toBe(3); expect(boardIsUp(g)).toBe(true); });
  it('opens in a house saved before there was one, and refuses a broken one', () => {
    const { quests: _, ...older } = saveOf(start()).sections;
    expect(gameFrom(older)).toEqual(start());
    const { quests } = board(['siege']), check = CHECKS['quests']!;
    expect(check(quests)).toBeNull();
    for (const bad of [{ ...quests, offers: [{ ...quests.offers[0], questId: 'nonsense' }] }, { ...quests, stories: { siege: { told: 0 } } }, { ...quests, out: [{}] }, { ...quests, news: undefined }]) expect(check(bad)).not.toBeNull();
  });
  it('keeps the phone comfort rules, and pays in crowns', () => {
    expect(comfortProblems(QUESTS_CSS)).toEqual([]);
    expect(rewardWords({ kind: 'coins', amount: 5 })).toBe('5 crowns');
  });
});
