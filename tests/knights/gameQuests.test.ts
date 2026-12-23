// Quests in the house game: who can go, being away, coming home, the stories, and a save that remembers them all.
import { describe, expect, it } from 'vitest';
import {
  boardIsUp, candidates, CHECKS, gameFrom, homeThisWeek, mail, mostFor, newGame, nextWeek, outing, outOnQuests, QUESTING, questWords, reply, saveOf, sendParty, whyNotSend, type Game,
  OPENS,
} from '../../src/knights/game';
import { SEASON, whereabouts } from '../../src/knights/house';
import { LETTER, letterAfter, nextPart, payFor, QUEST_IDS, QUEST_KINDS, QUEST_TUNING, questDef, rewardFor, type QuestId } from '../../src/knights/quests';
import { comfortProblems } from '../../src/knights/ui/rules';
import { questList, QUESTS_CSS, rewardWords, termsFor } from '../../src/knights/ui/screens/quests';
import { YARDSTICK } from './questBots';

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
  it('counts friends and quarrels in the odds it shows, and sends them with those odds', () => {
    const g = board(['shoes']), feel = (feeling: 'friends' | 'notSpeaking'): Game => ({ ...g, house: { ...g.house, knights: g.house.knights.map((k) => (
      k.id === 'torra' || k.id === 'cael' ? { ...k, bond: { with: k.id === 'torra' ? 'cael' : 'torra', feeling, over: 'pie' as const, since: 1 } } : k)) } });
    const odds = (game: Game): number => outing(game, 'q0', ['torra', 'cael'])!.chance;
    expect(odds(feel('friends'))).toBeGreaterThan(odds(g)); expect(odds(feel('notSpeaking'))).toBeLessThan(odds(g));
    for (const game of [feel('friends'), feel('notSpeaking')]) {
      expect(outing(game, 'q0', ['torra', 'cael'])!.bonds).toHaveLength(1);
      expect(must(sendParty(game, 'q0', ['torra', 'cael'])).quests.out[0]!.chance).toBe(odds(game));
    }
  });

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

describe('letters from the road', () => {
  /** Two knights at the siege, on the week their letter comes. */
  const written = (seed = 7): Game => {
    let g = must(sendParty(board(['siege'], seed), 'q0', ['torra', 'aldous']));
    for (let w = 0; w < letterAfter('siege')!; w++) { expect(mail(g)).toEqual([]); g = nextWeek(g); }
    return saved(g);
  };
  const told = (g: Game, how: Parameters<typeof reply>[2]): Game => must(reply(g, 'q0', how));

  it('come halfway, wait for an answer, and are answered once', () => {
    let g = written();
    expect(mail(g)).toHaveLength(1); expect(mail(nextWeek(g))).toHaveLength(1);
    g = saved(told(g, 'push'));
    expect(mail(g)).toEqual([]); expect(reply(g, 'q0', 'safe')).toMatchObject({ ok: false }); expect(reply(g, 'q0', 'home')).toMatchObject({ ok: false });
  });

  it('give the chance and the pay that were on the button', () => {
    for (const how of ['push', 'safe'] as const) {
      let won = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const before = written(seed), { after } = mail(before)[0]!;
        let g = told(before, how);
        expect(g.quests.out[0]!.chance).toBe(after[how].chance);
        while (!homeThisWeek(g).length) g = nextWeek(g);
        const [n] = homeThisWeek(g);
        expect(n!.chance).toBe(after[how].chance); expect(n!.reward).toEqual(n!.success ? after[how].pays : []);
        if (n!.success) won++;
      }
      expect(won).toBeGreaterThan(0);
    }
  });

  it('never let a worse chance win where a better one lost', () => {
    const end = (from: Game): boolean => { let g = from; while (!homeThisWeek(g).length) g = nextWeek(g); return homeThisWeek(g)[0]!.success; };
    for (let seed = 1; seed <= 40; seed++) {
      const g = written(seed), carried = end(g);
      if (end(told(g, 'push'))) expect(carried).toBe(true);
      if (carried) expect(end(told(g, 'safe'))).toBe(true);
    }
  });

  it('can call them home next week, unhurt and with nothing, and leave the story where it was', () => {
    const g = told(written(), 'home');
    expect(whereabouts(g.house, 'torra')).toMatchObject({ at: 'busy', weeks: 1 }); expect(mail(g)).toEqual([]);
    const next = saved(nextWeek(g));
    for (const id of ['torra', 'aldous']) expect(whereabouts(next.house, id)).toEqual({ at: 'home' });
    expect(next.quests.out).toEqual([]); expect(homeThisWeek(next)).toEqual([]); expect(next.quests.stories).toEqual({});
    expect(next.house.renown).toBe(g.house.renown); expect(next.house.lastWeek!.lines.some((l) => /came home early/.test(l.text))).toBe(true);
  });

  it('are written for every quest long enough, and no other', () => {
    expect(Object.keys(LETTER).sort()).toEqual(QUEST_IDS.filter((id) => questDef(id).weeks >= QUEST_TUNING.letters.from).sort());
    for (const [id, { text, push, safe }] of Object.entries(LETTER)) {
      expect(text.length, id).toBeGreaterThan(80); expect(text.length, id).toBeLessThanOrEqual(190);
      for (const words of [push, safe]) { expect(words.length, words).toBeLessThanOrEqual(26); expect(words.length).toBeGreaterThan(5); }
      expect(text + push + safe).not.toMatch(/[—–{}]/);
    }
  });

  it('have no answer that is always best: push when it was going well, play safe when it was not', () => {
    const { min, max } = QUEST_TUNING.odds;
    /** What a party of the fewest loses by coming home hurt, in coins: about what they would have earned riding. */
    const knock = (id: QuestId): number => questDef(id).party[0] * questDef(id).hurt * 12;
    const worth = (id: QuestId, how: 'push' | 'safe' | undefined, p: number): number => {
      const q = Math.min(max, Math.max(min, p + (how ? QUEST_TUNING.letters[questDef(id).kind][how].chance : 0)));
      return q * payFor(id, how).reduce((n, r) => n + r.amount * YARDSTICK[r.kind], 0) - (1 - q) * knock(id);
    };
    const best = (id: QuestId, p: number): string => { const by = { push: worth(id, 'push', p), safe: worth(id, 'safe', p), nothing: worth(id, undefined, p) }; return Object.entries(by).sort((a, b) => b[1] - a[1])[0]![0]; };
    for (const kind of QUEST_KINDS) {
      const ids = QUEST_IDS.filter((id) => questDef(id).kind === kind && id in LETTER);
      expect(ids.map((id) => best(id, 0.9)), kind).toContain('push');
      expect(ids.map((id) => best(id, 0.35)), kind).toContain('safe'); expect(ids.map((id) => best(id, 0.35)), kind).not.toContain('push');
    }
    expect(payFor('siege')).toEqual(rewardFor('siege'));
  });
});

describe('the terms on the page', () => {
  it('are the quest\'s own until enough are picked, then what this party would really get', () => {
    const g = board(['siege', 'griffin']), traits: Readonly<Record<string, readonly string[]>> = { torra: ['thick-skull', 'no-direction'], aldous: ['good-nose'] };
    const game: Game = { ...g, house: { ...g.house, knights: g.house.knights.map((k) => ({ ...k, traits: traits[k.id] ?? [] })) } };
    const siege = questDef('siege'), search = questDef('griffin');
    expect(termsFor('siege', outing(game, 'q0', ['torra']), game.keep)).toEqual({ away: siege.weeks, pays: rewardFor('siege'), hurt: `Hurt for ${siege.hurt} weeks` });
    const two = termsFor('siege', outing(game, 'q0', ['torra', 'aldous']), game.keep);
    expect(two.away).toBe(siege.weeks + 1);
    expect(two.hurt).toMatch(/^Hurt: /); expect(two.hurt).toContain(`Torra for ${siege.hurt - 1}`); expect(two.hurt).toContain(`Aldous for ${siege.hurt} weeks`);
    // What is shown is what is sent.
    const [trip] = must(sendParty(game, 'q1', ['aldous'])).quests.out, one = termsFor('griffin', outing(game, 'q1', ['aldous']), game.keep);
    expect(one.pays).toEqual(payFor('griffin', undefined, trip!.extraCoins)); expect(one.pays).not.toEqual(rewardFor('griffin')); expect(one.away).toBe(search.weeks);
  });
});

describe('the board', () => {
  it(`goes up in week ${OPENS.quests}`, () => { let g = start(); while (g.house.week < OPENS.quests) { expect(boardIsUp(g)).toBe(false); g = nextWeek(g); } expect(boardIsUp(g)).toBe(true); });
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
