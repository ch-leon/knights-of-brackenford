// Knights who mind what you do with their horse (src/knights/game/minds.ts), and what they come to court about because of it
// (src/knights/game/matters/armoury.ts).
import { describe, expect, it } from 'vitest';
import { add, knowsRider, longTogether, thingIn, type Armoury, type HorseSelf } from '../../src/knights/armoury';
import { answerAtCourt, choicesFor, enterCompetition, gameFrom, getReady, horseWarnings, MATTERS, newGame, nextWeek, onThisWeek, promisedTo, saveOf, sceneAt, sellingText, sellThing, setsFor, waitingAtCourt, whyLoyal, type Asked, type Game, type Visit } from '../../src/knights/game';
import { offerFor } from '../../src/knights/game/matters/armoury';
import type { MatterId } from '../../src/knights/court';
import { knightIn, turnOf } from '../../src/knights/house';
import type { Offer } from '../../src/knights/tourney';
import { signedForGood } from './forGood';

const weeksOn = (g: Game, n: number): Game => (n > 0 ? weeksOn(nextWeek(g), n - 1) : g);
const again = (g: Game): Game => gameFrom(JSON.parse(JSON.stringify(saveOf(g).sections)) as Record<string, unknown>)!;
/** Nobody has any gear, except Nell, whom Cael knows well. Nobody feels anything about anybody. */
function house(week = 6, horse: Partial<HorseSelf> = {}): Game {
  const g = weeksOn(signedForGood(newGame({ seed: 11, name: 'Test', colours: 'emerald' })), week - 1);
  const { armoury } = add({ ...g.armoury, things: [], wearing: {} }, { slot: 'horse', kind: 'fast', paid: 150, horse: longTogether({ name: 'Nell', coat: 'grey', since: 1, habit: 'sighs', ...horse }, 'cael') });
  return { ...g, house: { ...g.house, crowns: 900, renown: 90, hurt: {}, busy: {}, knights: g.house.knights.map(({ bond: _, hero: __, captain: ___, ...k }) => k) }, armoury, court: { waiting: [], came: {} } };
}
type Feel = 'friends' | 'rivals' | 'notSpeaking';
const feel = (g: Game, a: string, b: string, feeling: Feel): Game => ({ ...g, house: { ...g.house, knights: g.house.knights.map((k) => (k.id === a || k.id === b ? { ...k, bond: { with: k.id === a ? b : a, feeling, over: 'cheese', since: 1 } as never } : k)) } });
const nell = (g: Game) => g.armoury.things.find((t) => t.horse?.name === 'Nell')!;
/** Everybody can go to this, and they can take a spare. */
const event = (g: Game): { game: Game; offer: Offer } => { const { twist: _, ...first } = onThisWeek(g)[0]!, offer: Offer = { ...first, competition: 'quarterday' }; return { offer, game: { ...g, competitions: { ...g.competitions, running: null, calendar: [offer] } } }; };
const went = (g: Game, offer: Offer, ids: string[], asked: Asked): Game => { const done = enterCompetition(g, offer.id, ids, asked); if (!done.ok) throw new Error(done.message); return done.game; };
const loyalty = (g: Game, id: string): number => knightIn(g.house, id)!.loyalty.now;
const moved = (before: Game, after: Game): Record<string, number> => Object.fromEntries(before.house.knights.map((k) => [k.id, loyalty(after, k.id) - k.loyalty.now] as const).filter(([, n]) => n));
/** Every point has a line that says why. */
const explained = (before: Game, after: Game): void => { for (const [id, n] of Object.entries(moved(before, after))) expect(whyLoyal(after, knightIn(after.house, id)!).reduce((sum, r) => sum + r.points, 0) - whyLoyal(before, knightIn(before.house, id)!).reduce((sum, r) => sum + r.points, 0), id).toBe(n); };

describe('giving away somebody’s horse', () => {
  const { game, offer } = event(house()), to = (rider: string): Asked => ({ [rider]: { horse: nell(game).id } });
  it('costs 3 with whoever it knows, says so first, and says why afterwards', () => {
    const after = went(game, offer, ['torra'], to('torra'));
    expect(moved(game, after)).toEqual({ cael: -3 }); explained(game, after);
    expect(whyLoyal(after, knightIn(after.house, 'cael')!).map((r) => r.text).join(' ')).toContain('You gave Nell to Torra, and Cael thought of Nell as theirs.');
    expect(horseWarnings(game, offer, ['torra'], to('torra')).map((n) => n.text)).toContain('Nell for Torra: Cael will mind, and lose 3 loyalty.');
    expect(choicesFor(game, offer, ['torra'], {}, 'torra', 'horse').find((c) => c.id === nell(game).id)!.notes).toContainEqual({ tone: 'bad', text: 'Cael will mind, and lose 3 loyalty' });
  });
  it('costs nothing for its own rider, between friends, or for somebody it knows as well', () => {
    expect(moved(game, went(game, offer, ['cael'], to('cael')))).toEqual({});
    const pals = feel(game, 'cael', 'torra', 'friends'); expect(moved(pals, went(pals, offer, ['torra'], to('torra')))).toEqual({}); expect(horseWarnings(pals, offer, ['torra'], to('torra'))).toEqual([]);
    const both: Game = { ...game, armoury: { ...game.armoury, things: game.armoury.things.map((t) => ({ ...t, horse: longTogether(t.horse!, 'torra') })) } }; expect(moved(both, went(both, offer, ['torra'], to('torra')))).toEqual({});
  });
  it('is felt when it changes hands, and not again each week after that', () => {
    const rode = (rider: string): Game => ({ ...game, armoury: { ...game.armoury, things: game.armoury.things.map((t) => ({ ...t, outings: [{ turn: 1, rider, at: '', won: false }] })) } });
    expect(moved(rode('Torra'), went(rode('Torra'), offer, ['torra'], to('torra')))).toEqual({}); expect(moved(rode('Cael'), went(rode('Cael'), offer, ['torra'], to('torra')))).toEqual({ cael: -3 });
  });
  it('is never done for you: not by the squire, and not for somebody new', () => {
    expect(setsFor(game, ['torra'])['torra']!.horse).toBeUndefined(); expect(getReady(game, offer, ['torra'])['torra']?.horse).toBeUndefined();
    expect(setsFor(game, ['cael'])['cael']!.horse).toBe(nell(game).id);
  });
  it('counts twice against your word: whoever was promised it minds, even if it knows them both', () => {
    const word = { ...game, armoury: { ...game.armoury, things: game.armoury.things.map((t) => ({ ...t, horse: { ...longTogether(t.horse!, 'torra'), promised: { to: 'cael', until: turnOf(game.house) } } })) } };
    expect(promisedTo(word, nell(word))!.id).toBe('cael'); expect(moved(word, went(word, offer, ['torra'], to('torra')))).toEqual({ cael: -3 });
    expect(horseWarnings(word, offer, ['torra'], to('torra')).map((n) => n.text)).toContain('Nell for Torra: You promised Nell to Cael, who will lose 3 loyalty.');
    expect(promisedTo(weeksOn(word, 1), nell(word))).toBeNull();
  });
});

describe('selling one', () => {
  it('costs 8 with everybody it knows, for good, and the page says who', () => {
    const g = house(), done = sellThing(g, nell(g).id); if (!done.ok) throw new Error(done.message);
    expect(sellingText(g, nell(g))).toBe('Cael will never forget it, and loses 8 loyalty');
    expect(moved(g, done.game)).toEqual({ cael: -8 }); explained(g, done.game);
    expect(whyLoyal(done.game, knightIn(done.game.house, 'cael')!).map((r) => r.text).join(' ')).toContain('You sold Nell, who knew Cael.');
    expect(again(done.game).memory).toEqual(done.game.memory);
  });
  it('costs nothing for a horse nobody knows, or for a saddle', () => {
    const g = house(6, {}), stranger: Game = { ...g, armoury: { ...g.armoury, things: g.armoury.things.map((t) => ({ ...t, horse: { ...t.horse!, together: {} } })) } }, sold = sellThing(stranger, nell(stranger).id);
    expect(sold.ok && moved(stranger, sold.game)).toEqual({});
    const { armoury, thing } = add(g.armoury, { slot: 'saddle', kind: 'high' }), gone = sellThing({ ...g, armoury }, thing.id); expect(gone.ok && moved(g, gone.game)).toEqual({});
  });
});

describe('riding beside somebody better dressed', () => {
  function dressedUp(feeling: Feel | null, better = 3): { game: Game; offer: Offer; asked: Asked } {
    const g = house(); let a: Armoury = { ...g.armoury, things: [] }; const on: Record<string, string> = {};
    for (const [slot, kind] of ([['armour', 'plate'], ['shield', 'curved'], ['saddle', 'high']] as const).slice(0, better)) { const done = add(a, { slot, kind } as never); a = done.armoury; on[slot] = done.thing.id; }
    const with_ = { ...g, armoury: a }; return { ...event(feeling ? feel(with_, 'cael', 'torra', feeling) : with_), asked: { torra: on } };
  }
  it('costs 2 if they can’t stand each other, with a warning and a reason', () => {
    for (const f of ['rivals', 'notSpeaking'] as const) {
      const { game, offer, asked } = dressedUp(f), after = went(game, offer, ['cael', 'torra'], asked);
      expect(moved(game, after)).toEqual({ cael: -2 }); explained(game, after); expect(horseWarnings(game, offer, ['cael', 'torra'], asked).map((n) => n.text)).toContain('Cael can see what Torra was given, and will lose 2 loyalty.');
    }
  });
  it('costs nothing between friends, between strangers, or for a small difference', () => {
    for (const [f, better] of [['friends', 3], [null, 3], ['rivals', 2]] as const) { const { game, offer, asked } = dressedUp(f, better); expect(moved(game, went(game, offer, ['cael', 'torra'], asked)), `${f}`).toEqual({}); }
  });
});

describe('at court about the armoury', () => {
  const matter = (id: MatterId) => MATTERS.find((m) => m.id === id)!;
  const seen = (g: Game, id: MatterId, who: string, about: string[] = []): { game: Game; visit: Visit } => { const turn = turnOf(g.house), visit: Visit = { matter: id, who, about, since: turn, until: turn + 1 }; return { visit, game: { ...g, court: { ...g.court, waiting: [visit] } } }; };
  const say = (g: Game, visit: Visit, i: number): Game => { const done = answerAtCourt(g, visit, i); if (!done.ok) throw new Error(done.message); return done.game; };

  it('two knights want one horse before a great day, and whoever gets it has it until the season ends', () => {
    const g = feel(house(10), 'cael', 'torra', 'rivals'); expect(matter('sameHorse').callers(g)).toMatchObject([{ who: 'cael', about: ['torra'] }]);
    expect(matter('sameHorse').callers({ ...g, house: { ...g.house, week: 6 } })).toEqual([]); expect(matter('sameHorse').callers(feel(g, 'cael', 'torra', 'friends'))).toEqual([]);
    const { game, visit } = seen(g, 'sameHorse', 'cael', ['torra']), torras = say(game, visit, 1), caels = say(game, visit, 0);
    expect([promisedTo(torras, nell(torras))!.id, promisedTo(caels, nell(caels))!.id]).toEqual(['torra', 'cael']);
    expect(setsFor(torras, ['cael', 'torra'])).toMatchObject({ torra: { horse: nell(g).id } });
    // Cael has already been told, so it costs nothing more on the day. Going back on it would.
    const day = event(torras); expect(moved(torras, went(day.game, day.offer, ['torra'], { torra: { horse: nell(g).id } }))).toEqual({});
    expect(moved(torras, went(day.game, day.offer, ['cael'], { cael: { horse: nell(g).id } }))).toEqual({ torra: -3 });
    expect(promisedTo(weeksOn(torras, 3), nell(torras))).toBeNull();
  });
  it('the smith does whoever’s you said first', () => {
    const g = house(), one = add({ ...g.armoury, things: [] }, { slot: 'shield', kind: 'curved' }), two = add(one.armoury, { slot: 'saddle', kind: 'high' });
    const broken: Game = { ...g, armoury: { ...two.armoury, things: two.armoury.things.map((t) => ({ ...t, mend: 5 })), wearing: { cael: { shield: one.thing.id }, torra: { saddle: two.thing.id } } } }, [c] = matter('smithsTime').callers(broken);
    expect(c).toMatchObject({ who: 'wat' });
    const { game, visit } = seen(broken, 'smithsTime', 'wat', [...c!.about!]), seenTo = (a: Armoury): string[] => a.things.filter((t) => !t.mend).map((t) => t.id);
    [one.thing.id, two.thing.id].forEach((id) => { const i = sceneAt(game, visit).answers.findIndex((a) => a.say.startsWith(id === one.thing.id ? 'Cael' : 'Torra')); expect(seenTo(nextWeek(say(game, visit, i)).armoury)).toEqual([id]); });
    const both = say(game, visit, 2); expect(both.armoury.things.every((t) => t.away && !t.mend)).toBe(true); expect(both.house.crowns).toBe(game.house.crowns - 10 - 12);
    // Seen to on the armoury's own page, there is nothing to come about.
    expect(waitingAtCourt({ ...game, armoury: { ...game.armoury, things: game.armoury.things.map(({ mend: _, ...t }) => t) } })).toEqual([]);
  });
  it('an offer for a horse somebody loves brings the crowns and the 8, or a week without it', () => {
    const g0 = house(), other = add(g0.armoury, { slot: 'horse', kind: 'heavy', horse: { name: 'Dot', coat: 'bay', since: 1 } }).armoury, g: Game = { ...g0, armoury: other };
    expect(matter('horseOffer').callers(g)).toMatchObject([{ who: 'cael' }]); expect(matter('horseOffer').callers(g0)).toEqual([]);
    const { game, visit } = seen(g, 'horseOffer', 'cael'), sold = say(game, visit, 0), kept = say(game, visit, 1), lent = say(game, visit, 2);
    expect(offerFor(nell(g))).toBe(255); expect(sold.house.crowns - g.house.crowns).toBe(255); expect(nell(sold)).toBeUndefined(); expect(moved(game, sold)).toEqual({ cael: -8 }); explained(game, sold);
    expect(moved(game, kept)['cael']).toBeGreaterThan(0); expect(nell(kept)).toEqual(nell(g));
    expect(nell(lent).away!.why).toBe('lent'); expect(setsFor(lent, ['cael'], { cael: { horse: nell(g).id } })['cael']!.horse).toBeUndefined(); expect(nell(nextWeek(lent)).away).toBeUndefined();
  });
  it('an old horse goes to grass, or has a last season with one rider or with anybody', () => {
    const g = house(8, { since: -100 }); expect(matter('oldHorse').callers(g)).toMatchObject([{ who: 'cael' }]); expect(matter('oldHorse').callers(house(8))).toEqual([]);
    const { game, visit } = seen(g, 'oldHorse', 'cael'), grass = say(game, visit, 0), his = say(game, visit, 1), any = say(game, visit, 2);
    expect(grass.armoury.field).toMatchObject([{ name: 'Nell' }]); expect(thingIn(grass.armoury, nell(g).id)).toBeUndefined(); expect(again(grass).armoury).toEqual(grass.armoury);
    expect(promisedTo(his, nell(his))!.id).toBe('cael'); expect(knowsRider(nell(any), 'cael')).toBe(true); expect(loyalty(any, 'cael')).toBeLessThan(loyalty(game, 'cael'));
  });
});
