// Overheard at supper (src/knights/house/supper.ts): one line a week, true to the diary, fit for any knight.
import { describe, expect, it } from 'vitest';
import { KNIGHT_IDS, STAT_IDS } from '../../src/art/knights/roster';
import {
  applyResult, atHome, endWeek, hire, hurt, letGo, newHouse, note, overheard, send, SUPPER, type CompetitionResult, type HouseState, type Outcome, type Overheard,
} from '../../src/knights/house';
import { atSupper, CHECKS, enterCompetition, gameFrom, newGame, nextWeek, onThisWeek, saveOf, type Game } from '../../src/knights/game';
import { SUPPER_LINES, SUPPER_TOPICS, TOPIC_WORDS, type SupperTopic } from '../../src/knights/house/supperWords';
import { makeRecruit } from '../../src/knights/people';
import { trait } from '../../src/knights/people/traits';
import { nameList, QUEST_IDS, QUEST_KINDS, QUESTS, type QuestId } from '../../src/knights/quests';
import { COMPETITION_IDS, COMPETITION_NUMBERS, COMPETITIONS } from '../../src/knights/tourney';
import { playHouse, STYLES } from './houseBots';

const start = (seed = 7): HouseState => newHouse({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
const week = (h: HouseState): HouseState => endWeek({ house: h }).house;
const ok = (o: Outcome): HouseState => { if (!o.ok) throw new Error(o.message); return o.house; };
/** What this week's lines were over many houses, so a rule about dice is not a test of one throw. */
const many = (play: (h: HouseState) => HouseState, n = 60): Overheard[] => Array.from({ length: n }, (_, seed) => overheard(play(start(seed)))!);
const topics = (all: readonly Overheard[]): SupperTopic[] => [...new Set(all.map((o) => o.topic))].sort();

const PIGS = COMPETITIONS.pigfair.title;
function ride(h: HouseState, won: number, ridden: number, hurts: CompetitionResult['hurts'] = [], title: string | undefined = PIGS): HouseState {
  const away = ok(send(h, ['pip'], { kind: 'competition', id: 'pigs', title: PIGS }));
  return week(applyResult(away, { id: 'pigs', week: 1, crowns: won, renown: 0, xp: { pip: 20 }, hurts, record: { pip: { ridden, won, unhorsings: 0 } } }, title));
}
function quest(h: HouseState, id: QuestId, won: boolean, party: readonly string[]): HouseState {
  const names = party.map((p) => h.knights.find((k) => k.id === p)!.name), story = QUESTS[id][won ? 'success' : 'failure'];
  const told = note(h, { what: 'news', text: story.split('{party}').join(nameList(names)).split('{lead}').join(names[0]!) });
  return week(won ? told : party.reduce((now, p) => hurt(now, p, 1, QUESTS[id].title), told));
}

describe('what they talk about', () => {
  it('says nothing before there has been a week', () => expect(overheard(start())).toBeNull());

  it('talks about a joust for what it was: won, lost, a bit of both, or a fall', () => {
    expect(topics(many((h) => ride(h, 2, 2)))).toEqual(['won']);
    expect(topics(many((h) => ride(h, 0, 1)))).toEqual(['lost']);
    expect(topics(many((h) => ride(h, 1, 2)))).toEqual(['mixed']);
    const falls = many((h) => ride(h, 0, 1, [{ knightId: 'pip', weeks: 1 }]));
    expect(topics(falls)).toEqual(['fell']);
    expect(falls.every((o) => o.knightId === 'pip')).toBe(true);
    expect(falls.map((o) => o.text)).toContain('Pip says it was a tactical lie-down.');
  });

  it('knows which competition it was, and keeps other people\'s jokes out of it', () => {
    const said = new Set(many((h) => ride(h, 2, 2), 200).map((o) => o.id));
    expect(said).toContain('won.pigfair');
    for (const id of said) expect(SUPPER_LINES.won[id.slice(4)]!.on ?? ['pigfair']).toContain('pigfair');
  });

  it('copes with a competition it has never heard of', () => {
    for (const title of ['The Otter Derby', undefined]) for (const o of many((h) => ride(h, 1, 1, [], title))) {
      expect(o.topic).toBe('won');
      expect(o.text).not.toMatch(/[{}]|the Competition|^the /);
    }
  });

  it('works out every quest and how it ended from the story in the diary', () => {
    for (const id of QUEST_IDS) for (const won of [true, false]) for (const party of [['pip'], ['pip', 'torra', 'cael']]) {
      const said = Array.from({ length: 12 }, (_, seed) => overheard(quest(start(seed), id, won, party))!);
      expect(topics(said), id).toEqual([won ? 'questWon' : 'questLost']);
      for (const o of said) {
        expect(party).toContain(o.knightId);
        const { on } = SUPPER_LINES[o.topic][o.id.split('.')[1]!]!;
        if (on) expect([id, QUESTS[id].kind].some((x) => on.some((y) => y === x)), `${o.id} after ${id}`).toBe(true);
      }
    }
  });

  it('notices who came, who went, who is better and who has not been paid', () => {
    const r = makeRecruit(11, { tier: 'prospect' });
    expect(overheard(week(ok(hire(start(), r))))).toMatchObject({ topic: 'joined', knightId: r.id });
    const gone = overheard(week(ok(letGo(start(), 'cael'))))!;
    expect(gone).toMatchObject({ topic: 'left', knightId: null });
    expect(gone.text).toContain('Sir Cael Reed');
    expect(overheard(week(week(hurt(start(), 'pip', 1, 'a goose'))))).toMatchObject({ topic: 'fit', knightId: 'pip' });
    const broke = week({ ...start(), crowns: 0 });
    expect(overheard(broke)!.topic).toBe('unpaid');
    expect(overheard(week({ ...broke, crowns: 999 }))!.topic).toBe('backPay');
  });

  it('only talks about training when nothing else happened', () => {
    expect(topics(many(week))).toEqual(['quiet', 'stat']);
  });

  it('never has somebody at the table who is hurt, away, or was there when it happened', () => {
    for (let seed = 0; seed < 80; seed++) {
      const away = ok(send(start(seed), ['torra'], { kind: 'quest', id: 'x', title: 'A long one' }, 4)), h = ride(hurt(away, 'cael', 2, 'a goose'), 1, 1);
      expect(atHome(h).map((k) => k.id)).toEqual(['pip', 'aldous']);
      expect(overheard(h)!.text).not.toMatch(/Torra|Cael/);
      expect(overheard(quest(start(seed), 'geese', true, ['torra', 'cael', 'pip']))!.text.match(/Torra|Cael|Pip/g)?.length ?? 0).toBeLessThanOrEqual(2);
    }
  });

  it('has something to say in an empty hall, and in a house of one', () => {
    const everyone = ['torra', 'cael', 'pip', 'aldous'];
    expect(overheard(week(ok(send(start(), everyone, { kind: 'quest', id: 'x', title: 'A long one' }, 4))))!.topic).toBe('empty');
    const alone = newHouse({ seed: 3, name: 'One', colours: 'lastlight-teal', knights: ['pip'] });
    for (const h of [week(alone), ride(alone, 1, 1), ride(alone, 0, 1), ride(alone, 1, 2), week({ ...alone, crowns: 0 })]) expect(overheard(h)!.text).not.toMatch(/[{}]/);
  });
});

describe('odd contests', () => {
  it('works out who went, hurt or not, and never says they fell off a horse', () => {
    for (const id of COMPETITION_IDS.filter((c) => (COMPETITION_NUMBERS[c].sport ?? 'joust') !== 'joust')) for (const hurts of [[], [{ knightId: 'pip', weeks: 1 }]]) {
      const said = many((h) => week(applyResult(h, { id, week: 1, crowns: 0, renown: 0, xp: { pip: 20 }, hurts, record: { pip: { ridden: 0, won: 0, unhorsings: 0 } } }, COMPETITIONS[id].title)), 30);
      expect(topics(said), id).toEqual(['contest']);
      expect(said.every((o) => o.knightId === 'pip')).toBe(true);
    }
  });
});

describe('in the house game', () => {
  const begin = (): Game => newGame({ seed: 7, name: 'Brackenford', colours: 'lastlight-teal' });

  it('has a new line every week, and keeps it in the save', () => {
    let g = begin();
    expect(atSupper(g)).toBeNull();
    const heard: string[] = [];
    for (let i = 0; i < SUPPER.memory + 4; i++) {
      g = nextWeek(g);
      const now = atSupper(g)!, { sections } = JSON.parse(JSON.stringify(saveOf(g))) as ReturnType<typeof saveOf>;
      expect(CHECKS['supper']!(sections['supper'])).toBeNull();
      expect(atSupper(gameFrom(sections)!)).toEqual(now);
      heard.push(now.id);
    }
    expect(new Set(heard.slice(0, 10)).size).toBe(10);
    expect(g.supper.said).toHaveLength(SUPPER.memory);
  });

  it('talks about the joust you just rode', () => {
    let g = begin();
    const done = enterCompetition(g, onThisWeek(g)[0]!.id, ['torra']);
    if (!done.ok) throw new Error(done.message);
    g = nextWeek(done.game);
    expect(['won', 'lost', 'fell']).toContain(atSupper(g)!.topic);
    expect(atSupper(g)!.knightId).toBe('torra');
  });
});

describe('over a long career', () => {
  it('says the same thing about the same week, and leaves the house alone', () => {
    const h = ride(start(), 2, 2), before = JSON.stringify(h);
    expect(overheard(h)).toEqual(overheard(JSON.parse(before) as HouseState));
    expect(JSON.stringify(h)).toBe(before);
  });

  it('does not repeat a line until it has to', () => {
    let h = start();
    const said: string[] = [], alone: string[] = [];
    for (let i = 0; i < 36; i++) {
      h = week({ ...h, crowns: 500 });
      const { id } = overheard(h, said)!;
      expect(said.slice(-8)).not.toContain(id);
      said.push(id); alone.push(overheard(h)!.id);
    }
    expect(new Set(said).size).toBeGreaterThan(new Set(alone).size);
    // Everything has been said lately, so the oldest comes round again.
    const every = Object.keys(SUPPER_LINES.empty).map((k) => `empty.${k}`), out = week(ok(send(start(), ['torra', 'cael', 'pip', 'aldous'], { kind: 'quest', id: 'x', title: 'A long one' }, 4)));
    expect(overheard(out, every)!.id).toBe(every[0]);
  });

  it('gets through two seasons of a real house with every line filled in', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const h = playHouse(seed, 2, STYLES.sensible).house, o = overheard(h)!;
      expect(o.text).not.toMatch(/[{}]|undefined/);
    }
  });
});

describe('the lines', () => {
  const all = SUPPER_TOPICS.flatMap((topic) => Object.entries(SUPPER_LINES[topic]).map(([key, line]) => ({ topic, id: `${topic}.${key}`, line })));

  it('has a line for anybody, needing nobody else, for everything that can happen', () => {
    for (const topic of SUPPER_TOPICS.filter((t) => t !== 'stat')) expect(Object.values(SUPPER_LINES[topic]).some((l) => !l.on && !l.by && !l.say.includes('{other}')), topic).toBe(true);
    for (const s of STAT_IDS) expect(Object.values(SUPPER_LINES.stat).some((l) => l.on?.some((o) => o === s) && !l.say.includes('{other}')), s).toBe(true);
    expect(Object.keys(SUPPER.weight).sort()).toEqual([...SUPPER_TOPICS].sort());
  });

  it('only uses words, traits and events that exist', () => {
    const events: Partial<Record<SupperTopic, readonly string[]>> = {
      won: COMPETITION_IDS, mixed: COMPETITION_IDS, lost: COMPETITION_IDS, fell: COMPETITION_IDS, contest: COMPETITION_IDS, questWon: [...QUEST_IDS, ...QUEST_KINDS], questLost: [...QUEST_IDS, ...QUEST_KINDS], stat: STAT_IDS,
    };
    for (const { topic, id, line } of all) {
      for (const [, w] of line.say.matchAll(/\{(\w+)\}/g)) expect(TOPIC_WORDS[topic], id).toContain(w);
      for (const o of line.on ?? []) expect(events[topic] ?? [], id).toContain(o);
      for (const b of line.by ?? []) if (!(KNIGHT_IDS as readonly string[]).includes(b)) expect(() => trait(b), id).not.toThrow();
    }
  });

  it('is short, said once, and calls nobody he or she', () => {
    expect(new Set(all.map((a) => a.line.say)).size).toBe(all.length);
    for (const { id, line } of all) {
      expect(line.say.length, id).toBeLessThanOrEqual(140);
      expect(line.say, id).toMatch(/[.!?]"?$/);
      expect(line.say, id).not.toMatch(/—|\{(name|other)\} (were|are|have)\b/);
      // The duke and the mother are the only ones we have met.
      if (!['fell.grand', 'questWon.duke'].includes(id)) expect(line.say, id).not.toMatch(/\b(he|she|his|her|him)\b/i);
    }
  });
});
