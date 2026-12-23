// The Brackenford Crier (src/knights/crier): it prints only what happened, best story first, and doesn't repeat itself.
import { describe, expect, it } from 'vitest';
import { ADS, CRIER, HEADLINES, printCrier, rankStories, STORY_KINDS, type CrierHouse, type CrierWeek, type Edition, type StoryKind, type WeekLine } from '../../src/knights/crier';
import { HURT_NOTES, TOKENS } from '../../src/knights/crier/content';
import { QUESTS, type News, type QuestId } from '../../src/knights/quests';
import { COMPETITION_IDS, COMPETITION_NUMBERS, enter, rideOut, rivalHouses, settle, type Competition, type CompetitionId } from '../../src/knights/tourney';
import { flat, RICH } from './tourneyBots';

const KNIGHTS = [{ id: 'torra', name: 'Torra', title: 'Dame Torra Flint' }, { id: 'pip', name: 'Pip', title: 'Pip Underhill' }, { id: 'cael', name: 'Cael', title: 'Sir Cael Reed' }, { id: 'osric', name: 'Osric', title: 'Brother Osric Bell' }, { id: 'bram', name: 'Bram', title: 'Bram Holt' }];
const house = (over: Partial<CrierHouse> = {}, lines: readonly WeekLine[] = [], week = 1): CrierHouse =>
  ({ seed: 7, name: 'Brackenford', owed: 0, knights: KNIGHTS, lastWeek: { season: 1, week, crowns: { from: 400, to: 314 }, renown: { from: 0, to: 0 }, lines }, ...over });

function ride(competition: CompetitionId, seed: number, level = 40, size = COMPETITION_NUMBERS[competition].enter[0]): Competition {
  const team = KNIGHTS.slice(0, size).map((k) => ({ ...flat(k.id, level, competition), name: k.name }));
  const entry = enter({ id: `${competition}-${seed}`, competition, season: 1, week: 1, seed }, RICH, team, rivalHouses(seed, 1, RICH.house));
  if (!entry.ok) throw new Error(entry.message);
  return rideOut(entry.competition);
}
/** The first seed, up to 200, whose ride is the one wanted. */
function find(competition: CompetitionId, wanted: (c: Competition) => boolean, level?: number, size?: number): Competition {
  for (let seed = 1; seed <= 200; seed++) { const c = ride(competition, seed, level, size); if (wanted(c)) return c; }
  throw new Error(`No ${competition} like that`);
}
const place = (c: Competition): number => settle(c).finishes[0]!.place;
const fell = (c: Competition): boolean => c.bouts.some((b) => b.fallen === 'torra');
const quest = (questId: QuestId, success: boolean): News =>
  ({ kind: 'returned', questId, party: [{ id: 'pip', name: 'Pip' }, { id: 'torra', name: 'Torra' }], success, chance: 0.5, story: 'What went on.', reward: [], hurtWeeks: success ? 0 : 2 });
const kinds = (w: CrierWeek): StoryKind[] => rankStories(w).map((l) => l.kind);
const print = (w: CrierWeek): Edition => printCrier(w)!;

describe('the words', () => {
  const all = STORY_KINDS.flatMap((kind) => Object.entries(HEADLINES[kind]).map(([id, line]) => ({ kind, id, ...line })));

  it('has about sixty headlines, and one for any event of every kind', () => {
    expect(all.length).toBeGreaterThanOrEqual(60);
    for (const kind of STORY_KINDS) expect(all.some((l) => l.kind === kind && !l.on), kind).toBe(true);
    expect(new Set(all.map((l) => l.head)).size).toBe(all.length);
  });

  it('only uses words its kind of story has', () => {
    for (const l of all) for (const [, word] of `${l.head} ${l.under}`.matchAll(/\{(\w+)\}/g)) expect(TOKENS[l.kind], `${l.kind}.${l.id}`).toContain(word);
  });

  it('keeps headlines short, and every line finished', () => {
    for (const l of all) { expect(l.head.length, l.head).toBeLessThanOrEqual(45); expect(l.head).not.toMatch(/\.$/); expect(l.under, l.under).toMatch(/[.!?"]$/); }
    for (const ad of Object.values(ADS)) expect(ad).toMatch(/[.!?]$/);
  });

  it('never wagers, kills anyone or guesses who is a he or a she', () => {
    // "He is the baker" is about the baker.
    const text = [...all.flatMap((l) => [l.head, l.under]), ...Object.values(ADS), ...Object.values(HURT_NOTES)].filter((t) => t !== ADS['sorry'] && !t.includes('One stood up'));
    for (const t of text) expect(t).not.toMatch(/\b(bets?|wagers?|odds|gambl\w*|dead|dies|died|killed|he|she|his|her|him)\b|—/i);
  });
});

describe('the editor', () => {
  it('prints nothing before there has been a week, and something quiet after an empty one', () => {
    expect(printCrier({ house: house({ lastWeek: null }) })).toBeNull();
    const paper = print({ house: house() });
    expect(paper).toMatchObject({ id: 's1-w1', lead: { kind: 'quiet', knightId: null }, others: [], crowns: { from: 400, to: 314 } });
    expect(paper.ads).toHaveLength(CRIER.ads);
  });

  it('puts the knight who fell in the pigs on the front', () => {
    const paper = print({ house: house({}, [{ what: 'joined', text: 'Sir Cael Reed joined the house' }]), competitions: [find('pigfair', (c) => fell(c) && place(c) > 1)] });
    expect(paper.lead).toMatchObject({ kind: 'fall', knightId: 'torra' });
    expect(paper.lead.line).toMatch(/^fall\.pigfair/);
    expect(paper.others.map((s) => [s.kind, s.knightId])).toEqual([['joined', 'cael']]);
    expect(paper.others[0]!.under).toContain('Sir Cael Reed joined the house.');
  });

  it('leads with the Grand Tourney over anything else', () => {
    const w = { house: house({ owed: 90 }), competitions: [find('goose', (c) => place(c) === 1), find('grand', (c) => place(c) === 1, 75)], quests: [quest('geese', true), quest('griffin', false)] };
    expect(rankStories(w, 'win')[0]!.on).toBe('grand');
    expect(print(w).lead.line).toMatch(/^win\.grand/);
    expect(print(w).others).toHaveLength(CRIER.others);
  });

  it('tells each kind of result apart', () => {
    const one = (c: Competition): StoryKind[] => kinds({ house: house(), competitions: [c] });
    expect(one(find('cheese', (c) => place(c) === 2 && !fell(c)))).toEqual(['runnerUp']);
    expect(one(find('neighbours', (c) => place(c) === 1))).toEqual(['houseWin']);
    expect(one(find('neighbours', (c) => place(c) === 2 && !c.bouts.some((b) => b.fallen)))).toEqual(['houseLoss']);
    expect(one(find('bridge', (c) => c.bouts.length === 4 && !fell(c), 60))).toEqual(['held']);
    expect(one(find('grudge', (c) => place(c) === 2 && !fell(c)))).toEqual(['loss']);
    expect(one(find('cheese', (c) => place(c) > 1 && !c.bouts.some((b) => c.mine.includes(b.fallen ?? '')), 40, 2))).toEqual(['ownSide']);
  });

  it('says so when a fall hurt, and only then', () => {
    const hurts = (c: Competition): boolean => settle(c).hurts.length > 0, lost = (c: Competition): boolean => fell(c) && place(c) > 1;
    expect(print({ house: house({}, [{ what: 'hurt', knightId: 'torra', weeks: 1, text: 'x' }]), competitions: [find('grudge', (c) => lost(c) && hurts(c))] }).lead.under).toMatch(/Torra is in the infirmary for a week\.$/);
    expect(print({ house: house(), competitions: [find('grudge', (c) => lost(c) && !hurts(c))] }).lead.under).not.toContain('infirmary');
  });

  it('writes up quests, with the full account kept for a tap', () => {
    for (const id of Object.keys(QUESTS) as QuestId[]) {
      expect(print({ house: house(), quests: [quest(id, true)] }).lead).toMatchObject({ kind: 'questWon', line: `questWon.${QUESTS[id].kind}`, knightId: 'pip', report: 'What went on.' });
      expect(print({ house: house({}, [{ what: 'hurt', knightId: 'pip', weeks: 2, text: 'x' }]), quests: [quest(id, false)] }).lead.under).toMatch(/for 2 weeks\.$/);
    }
    expect(kinds({ house: house(), quests: [{ kind: 'arrived', questId: 'geese' }] })).toEqual(['quiet']);
  });

  it('reports the house: unpaid, leaving, asking and mending', () => {
    const lines = [{ what: 'fit', knightId: 'pip', text: 'x' }, { what: 'raise', knightId: 'torra', text: 'Torra now asks 30 crowns a week, up from 22' }, { what: 'left', knightId: 'gone', text: 'Sir Bram Oake packed a bag and left' }, { what: 'stat', knightId: 'pip', text: 'x' }];
    expect(rankStories({ house: house({ owed: 86 }, lines) }).map((l) => [l.kind, l.knightId])).toEqual([['unpaid', null], ['left', null], ['raise', 'torra'], ['fit', 'pip']]);
  });

  it('writes a melee up once, for the house and not for each of the four', () => {
    for (const seed of [1, 2, 3, 4]) {
      const c = ride('melee', seed, 50), won = settle(c).finishes[0]!.place === 1;
      expect(rankStories({ house: house(), competitions: [c] }).map((l) => [l.kind, l.knightId])).toEqual([[won ? 'houseWin' : 'houseLoss', null]]);
    }
  });

  it('leaves out a competition still being ridden', () => {
    const c = ride('pigfair', 1);
    expect(kinds({ house: house(), competitions: [{ ...c, bouts: c.bouts.slice(0, 1) }] })).toEqual(['quiet']);
  });
});

describe('week after week', () => {
  const season = (seed: number): Edition[] => {
    const back: Edition[] = [];
    for (let week = 1; week <= 36; week++) back.push(print({ house: house({ seed }, [], week), competitions: week % 3 ? [ride(COMPETITION_IDS[(week + seed) % COMPETITION_IDS.length]!, seed * 100 + week)] : [], back: [...back] }));
    return back;
  };
  const papers = [1, 2, 3].map(season);

  it('fills in every word, and changes nothing it was given', () => {
    for (const p of papers.flat()) for (const s of [p.lead, ...p.others]) { expect(`${s.headline} ${s.under}`).not.toMatch(/[{}]|undefined/); expect(s.headline).toMatch(/^["A-Z0-9]/); }
  });

  it('is the same paper every time, another for another seed, and survives a save', () => {
    expect(season(1)).toEqual(papers[0]);
    expect(papers[1]).not.toEqual(papers[0]);
    expect(JSON.parse(JSON.stringify(papers[0]))).toEqual(papers[0]);
  });

  it('never runs a small ad or a quiet week twice in quick succession', () => {
    for (const run of papers) run.forEach((p, i) => {
      const lately = run.slice(Math.max(0, i - CRIER.memory), i);
      for (const ad of p.ads) expect(lately.some((e) => e.ads.some((a) => a.id === ad.id))).toBe(false);
      if (p.lead.kind === 'quiet') expect(lately.map((e) => e.lead.line)).not.toContain(p.lead.line);
    });
  });

  it('uses every line it has before one comes round again', () => {
    const back: Edition[] = [];
    for (let week = 1; week <= 9; week++) back.push(print({ house: house({ owed: 50 }, [], week), back: [...back] }));
    const used = back.map((e) => e.lead.line);
    expect(new Set(used).size).toBe(Object.keys(HEADLINES.unpaid).length);
    used.slice(1).forEach((line, i) => expect(line).not.toBe(used[i]));
  });

  it('would sooner not lead with the same kind of story twice', () => {
    const w = { house: house({ owed: 50 }), quests: [quest('geese', false)] };
    expect(rankStories(w)[0]!.kind).toBe('questLost');
    expect(rankStories(w, 'questLost')[0]!.kind).toBe('unpaid');
  });
});
