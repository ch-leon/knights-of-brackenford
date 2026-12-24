// The neighbours' letters in the house game: hearing the week's jousts, being saved, and the letters screen's words.
import { describe, expect, it } from 'vitest';
import { canEnter, CHECKS, enterCompetition, finish, gameFrom, houseOfRider, leaveThemToIt, isOver, newGame, nextWeek, onThisWeek, OPENS, postRows, postWaiting, saveOf, SCREENS, whyNot, type Game } from '../../src/knights/game';
import { turnOf } from '../../src/knights/house';
import { answerLetter, letterOf } from '../../src/knights/neighbours';
import { COMPETITION_NUMBERS } from '../../src/knights/tourney';
import { priceOf } from '../../src/knights/ui/screens/letters';
import { LETTERS_CSS } from '../../src/knights/ui/lettersStyle';
import { comfortProblems } from '../../src/knights/ui/rules';

const start = (seed = 7): Game => newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
function rideWeek(game: Game): Game {
  let g = game;
  for (const offer of onThisWeek(g)) {
    const free = g.house.knights.filter((k) => whyNot(g, offer, k.id) === null).slice(0, COMPETITION_NUMBERS[offer.competition].enter[0]).map((k) => k.id);
    const done = canEnter(g, offer) ? enterCompetition(g, offer.id, free) : null;
    if (!done?.ok) continue;
    g = done.game;
    while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
    g = finish(g).game;
  }
  return g;
}

describe('letters in the house game', () => {
  it('come after real jousts, from a house you really met', () => {
    let came = 0;
    for (let seed = 1; seed <= 12; seed++) {
      let g = start(seed);
      for (let w = 0; w < 12; w++) {
        const ridden = rideWeek(g), had = new Set(g.neighbours.post.map((p) => p.letter));
        g = nextWeek(ridden);
        for (const p of g.neighbours.post.filter((x) => !had.has(x.letter) && ['gloat', 'sulk'].includes(letterOf(x.letter).on))) {
          came++;
          const riders = ridden.competitions.ridden.flatMap((c) => c.entrants.filter((e) => houseOfRider(ridden, e.id) === p.house).map((e) => e.name));
          expect(riders).toContain(p.details.rider);
        }
        expect(g.neighbours.met).toEqual([]);
        for (const p of g.neighbours.post) { const got = answerLetter(g, p.letter, letterOf(p.letter).answers.findIndex((a) => !a.sell && (a.crowns ?? 0) >= 0)); if (got.ok) g = got.game; }
      }
    }
    expect(came).toBeGreaterThan(10);
  });

  it('survive a save, and a house saved before there were any gets its neighbours', () => {
    let g = start();
    for (let i = 0; i < 5; i++) g = nextWeek(g);
    const { sections } = JSON.parse(JSON.stringify(saveOf(g))) as ReturnType<typeof saveOf>;
    expect(CHECKS.neighbours!(sections.neighbours)).toBeNull();
    expect(gameFrom(sections)).toEqual(g);
    const { neighbours, ...older } = sections as Record<string, unknown>;
    expect(neighbours).toBeDefined();
    expect(gameFrom(older)!.neighbours.neighbours.map((n) => n.house)).toEqual(g.neighbours.neighbours.map((n) => n.house));
  });

  it('notice a broken save', () => {
    const s = start().neighbours, bad = (v: unknown): void => expect(CHECKS.neighbours!(v)).not.toBeNull();
    bad(null); bad({ ...s, neighbours: [] }); bad({ ...s, post: [{ ...s.post[0], letter: 'nobody' }] }); bad({ ...s, neighbours: s.neighbours.map((n) => ({ ...n, feeling: 99 })) });
  });
});

describe('the letters screen', () => {
  it('has a button beside the village from the week the post opens, with a letter in it, and nobody else writes before that', () => {
    const def = SCREENS.find((s) => s.id === 'letters')!;
    expect([def.place, def.label]).toEqual(['home', 'Post']);
    for (let seed = 1; seed <= 20; seed++) {
      let g = start(seed);
      for (; turnOf(g.house) < OPENS.post; g = nextWeek(g)) { expect(def.when!(g)).toBe(false); expect(g.neighbours.post).toHaveLength(1); }
      expect(def.when!(g)).toBe(true); expect(g.neighbours.post.some((p) => p.turn === OPENS.post)).toBe(true);
    }
  });

  it('gives its button a dot while anything wants an answer, and none when nothing does', () => {
    const g = start(), empty: Game = { ...g, neighbours: { ...g.neighbours, post: [] } }, def = SCREENS.find((s) => s.id === 'letters')!;
    expect([postWaiting(g), def.waiting!(g)]).toEqual([true, true]);
    expect(postWaiting(empty)).toBe(postRows(empty).some((r) => r.waiting));
  });

  it('says what an answer costs, and who would leave', () => {
    const post = { letter: 'bills-buy', house: 'emerald', turn: 1, details: { knight: 'Torra', price: '200' }, offer: { knightId: 'torra', crowns: 200 } } as const;
    expect(letterOf('bills-buy').answers.map((a) => priceOf(post, a))).toEqual(['+200 crowns, Torra leaves', '', '']);
    expect(priceOf({ ...post, letter: 'soup-judge' }, letterOf('soup-judge').answers[0]!)).toBe('−20 crowns, +3 renown');
  });

  it('is comfortable on a phone', () => { expect(comfortProblems(LETTERS_CSS)).toEqual([]); });
  // Without this a full list squashes its rows to one height, and a name on two lines spills out of its box.
  it('lets a row grow with its words', () => { expect(LETTERS_CSS).toMatch(/\.kn-lt-list, \.kn-lt-page \{[^}]*grid-auto-rows: max-content/); });
});
