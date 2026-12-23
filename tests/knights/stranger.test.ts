// Who is the Masked Stranger? (src/knights/rivals/stranger.ts): the clues, the suspects, the reveal, and the case in the house game.
import { describe, expect, it } from 'vitest';
import { CHECKS, enterCompetition, finish, gameFrom, isOver, leaveThemToIt, newGame, nextWeek, riderIn, saveOf, SCREENS, strangerCase, suspectFigure, talkBefore, type Game } from '../../src/knights/game';
import { bareheaded, fallFrame, helmetFrame } from '../../src/art/knights';
import { letGo } from '../../src/knights/house';
import { caseNotes, culprit, meetStranger, newMystery, whoLeft, type OldKnight, type Scene, type StrangerState } from '../../src/knights/rivals';
import { CLUES, COLD, REVEALS } from '../../src/knights/rivals/strangerWords';
import { enter, isStranger, rivalHouses, type Offer } from '../../src/knights/tourney';
import { backTo, CASE_CSS, headline, whoTheyAre } from '../../src/knights/ui/screens/stranger';
import { comfortProblems } from '../../src/knights/ui/rules';
import { flat, RICH } from './tourneyBots';

const scene = (seed: number, season = 1): Scene => ({ seed, rivals: rivalHouses(seed, season, 'lastlight-teal') });
const OLD: OldKnight = { id: 'pip', name: 'Pip', title: 'Pip', order: 'Squire', build: 'compact' };
const met = (s: StrangerState, at: Scene, won = false) => meetStranger(s, at, { won, by: 'Torra', season: 1, week: 1 });
const SEEDS = Array.from({ length: 400 }, (_, i) => i + 1);

describe('the case', () => {
  it('gives a new true clue at every meeting, and never rules out the right one', () => {
    let narrowed = 0;
    const left: number[] = [];
    for (const seed of SEEDS) {
      const at = scene(seed);
      let s: StrangerState = { ...newMystery(), old: [OLD] }, last = Infinity;
      const who = culprit(s, at), clues: string[] = [];
      for (let n = 1; n <= 7; n++) {
        const notes = caseNotes(s, at, true), out = met(s, at);
        expect(notes.meeting).toBe(n); expect(notes.clues[n - 1]).toBe(out.line); expect(notes.suspects.map((x) => x.id)).toContain(who.id);
        expect(notes.suspects.length).toBeLessThanOrEqual(last); last = notes.suspects.length;
        clues.push(out.line); s = out.state; expect(s.who).toBe(who.id);
      }
      expect(new Set(clues).size).toBe(7); expect(COLD).toContain(clues[4]);
      if (last === 1) narrowed++;
      left.push(caseNotes({ ...newMystery(), old: [OLD], met: 2 }, at).suspects.length);
    }
    expect(narrowed / SEEDS.length).toBeGreaterThan(0.8);
    // Two meetings, about a season's worth, shouldn't be enough to be sure.
    expect(left.filter((n) => n === 1).length / SEEDS.length).toBeLessThan(0.15);
  });

  it('is mostly a rival, sometimes an old knight if there is one, and once in a while the baker', () => {
    const share = (kind: string, old: OldKnight[]): number => SEEDS.filter((seed) => culprit({ ...newMystery(), old }, scene(seed)).kind === kind).length / SEEDS.length;
    expect(share('old', [])).toBe(0); expect(share('baker', [])).toBeGreaterThan(0.05); expect(share('baker', [])).toBeLessThan(0.16);
    expect(share('old', [OLD])).toBeGreaterThan(0.22); expect(share('rival', [OLD])).toBeGreaterThan(0.45);
  });

  it('keeps the same face into the next season, even when somebody leaves in between', () => {
    for (const seed of SEEDS.slice(0, 60)) {
      const { state } = met(newMystery([OLD]), scene(seed)), later = whoLeft(state, []);
      expect(later.old).toEqual([OLD]); expect(culprit(later, scene(seed, 2)).id).toBe(state.who);
    }
  });

  it('takes the mask off when they are beaten, then somebody new puts it on', () => {
    for (const seed of SEEDS.slice(0, 40)) {
      const at = scene(seed), faces: string[] = [];
      let s: StrangerState = { ...newMystery(), old: [OLD] };
      for (let n = 1; n <= 25; n++) {
        const who = culprit(s, at), out = met(s, at, true);
        expect(out.kind).toBe('unmasked'); expect(out.line).not.toMatch(/[{}]/); expect(out.line.toLowerCase()).toContain(who.title.toLowerCase());
        expect(out.state).toMatchObject({ who: null, met: 0 }); expect(out.state.unmasked).toHaveLength(n);
        faces.push(who.id); s = out.state;
      }
      // 21 rivals, one old knight and the baker: nobody twice until the land runs out of people.
      expect(new Set(faces.slice(0, 20)).size).toBe(20);
    }
  });

  it('is never somebody who is asleep upstairs', () => {
    for (const seed of SEEDS) expect(culprit({ ...newMystery([OLD]), old: [OLD] }, scene(seed)).kind).not.toBe('old');
  });

  it('has words that fit a phone and keep the secret', () => {
    const all = [...Object.values(REVEALS).flat(), ...COLD, CLUES.yours, CLUES.apron, CLUES.order(null)];
    expect(new Set(all).size).toBe(all.length);
    for (const l of all) expect(l.length).toBeLessThanOrEqual(190);
    for (const l of COLD) expect(l).toContain('Nothing new');
  });
});

const start = (seed: number): Game => {
  const game = newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' }), offer: Offer = { id: 's1-w1-stranger', competition: 'stranger', season: 1, week: 1, seed: seed * 97 };
  return { ...game, competitions: { ...game.competitions, calendar: [offer] } };
};
const saved = (game: Game): Game => {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
};

describe('the Stranger in the house game', () => {
  it('keeps the helm on when they are knocked off, so a fall shows nobody', () => {
    const entry = enterCompetition(start(1), 's1-w1-stranger', ['torra']);
    if (!entry.ok) throw new Error(entry.message);
    const face = riderIn(entry.game, entry.game.competitions.running!, 'stranger');
    expect(bareheaded(face)).toBe(face);
    expect(helmetFrame(face, 'dragon', 0).data.some((v) => v > 0)).toBe(false);
    // Anybody else in the same helm loses it.
    const { keepsHat, ...look } = face.look, other = { ...face, look };
    expect(keepsHat).toBe(true); expect(bareheaded(other)).not.toBe(other);
    expect(fallFrame(bareheaded(other), 'dragon', 6).data.join()).not.toBe(fallFrame(face, 'dragon', 6).data.join());
  });

  it('turns up in a mask, gives a clue before the joust, and is only unmasked if you win', () => {
    let won = 0, lost = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const entry = enterCompetition(start(seed), 's1-w1-stranger', ['torra']);
      if (!entry.ok) throw new Error(entry.message);
      let g = saved(entry.game);
      const c = g.competitions.running!, them = c.entrants.find(isStranger)!, talk = talkBefore(g)!, face = riderIn(g, c, 'stranger');
      expect(them.name).toBe('The Masked Stranger'); expect(face.look.face?.headgear).toBe('greathelm'); expect(talk.taunt).toBe(CLUES.build(face.look.build));
      expect(talk.record).toMatch(/^First meeting\. /);
      while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
      const { game, news } = finish(g), diary = game.house.diary.lines.map((l) => l.text);
      expect(news).toHaveLength(1); expect(diary).toContain(news[0]!.line); expect(game.rivals.rivals).toEqual({});
      if (news[0]!.kind === 'unmasked') { won++; expect(game.stranger.unmasked).toMatchObject([{ by: 'Torra', season: 1, week: 1 }]); expect(strangerCase(game).clues).toEqual([]); }
      else { lost++; expect(news[0]!.line).toBe(talk.taunt); expect(strangerCase(game).clues).toEqual([talk.taunt]); }
      expect(saved(game)).toEqual(game);
      // The Crier never finds out: it prints the mask, not the face.
      const paper = JSON.stringify(nextWeek(game).crier);
      expect(paper).not.toMatch(/[a-z,] The Masked/);
      for (const u of game.stranger.unmasked) if (u.who !== 'baker') expect(paper).not.toContain(u.title);
    }
    expect(won).toBeGreaterThan(3); expect(lost).toBeGreaterThan(20);
  });

  it('remembers who has left, and opens a house saved before there was a mystery', () => {
    const g = start(3), gone = letGo(g.house, 'pip');
    if (!gone.ok) throw new Error(gone.message);
    expect(nextWeek({ ...g, house: gone.house }).stranger.old).toEqual([OLD]);
    const { stranger, ...before } = saveOf(g).sections as Record<string, unknown>;
    expect(stranger).toBeDefined(); expect(gameFrom(before)!.stranger).toEqual(g.stranger);
    for (const bad of [{ ...g.stranger, met: -1 }, { ...g.stranger, old: [{}] }, { ...g.stranger, unmasked: null }]) expect(CHECKS.stranger!(bad)).not.toBeNull();
  });

  it('rides as well as anybody the field could send, whoever it turns out to be', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const offer: Offer = { id: 'x', competition: 'stranger', season: 1, week: 1, seed }, entry = enter(offer, RICH, [flat('k0', 50)], scene(seed).rivals);
      if (!entry.ok) throw new Error(entry.message);
      const { stats } = entry.competition.entrants[1]!;
      expect((stats.strength + stats.speed + stats.defense + stats.melee + stats.piety) / 5).toBeGreaterThan(52);
    }
  });
});

describe('the case page', () => {
  it('takes no room in the village, and goes back where it came from', () => {
    expect(SCREENS.find((s) => s.id === 'stranger')).toMatchObject({ place: 'inside' });
    expect(backTo()).toBeNull(); expect(backTo('calendar')).toEqual(['calendar']); expect(backTo('entry:s1-w4-stranger')).toEqual(['entry', 's1-w4-stranger']);
  });
  it('counts everybody once, and has a face for all but a hired knight who left', () => {
    const g = start(5), hired: OldKnight = { ...OLD, id: 'r9', name: 'Wat', title: 'Wat Tuck' }, open: Game = { ...g, stranger: { ...g.stranger, home: [], old: [OLD, hired] } };
    const fresh = strangerCase(open);
    expect([fresh.suspects.length, fresh.ruledOut]).toEqual([24, 0]);
    expect(fresh.suspects.filter((s) => !suspectFigure(open, s)).map((s) => s.id)).toEqual(['r9']);
    for (const s of fresh.suspects) expect(whoTheyAre(s)).not.toContain('undefined');
    const later = strangerCase({ ...open, stranger: { ...open.stranger, met: 3 } });
    expect(later.suspects.length + later.ruledOut).toBe(24); expect(later.clues).toHaveLength(3);
  });
  it('shows today\'s clue while you are facing them', () => {
    const entry = enterCompetition(start(5), 's1-w1-stranger', ['torra']);
    if (!entry.ok) throw new Error(entry.message);
    expect(strangerCase(entry.game).clues).toEqual([talkBefore(entry.game)!.taunt]);
  });
  it('says how many are left, and is comfortable on a phone', () => {
    expect([headline(0, 22, 0), headline(1, 9, 13), headline(4, 1, 21)]).toEqual(['It could be anybody', 'It could be any of 9 people. 13 ruled out', 'It can only be one person']);
    expect(comfortProblems(CASE_CSS)).toEqual([]);
  });
});
