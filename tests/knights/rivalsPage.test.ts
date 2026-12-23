// The Rivals page: the facts it is made of, where it opens, how it puts things, and what other systems can add to it.
import { describe, expect, it } from 'vitest';
import { newGame, nextWeek, openAt, raceIn, rivalBook, rivalsOf, SCREENS, type Game } from '../../src/knights/game';
import { FEUD_NAMES, RIVALS_TUNING as T, STYLES, type RivalRecord } from '../../src/knights/rivals';
import { PARTS, said, seenAs, type RivalPart } from '../../src/knights/ui/rivalParts';
import { hatLines, hats } from '../../src/knights/ui/rivalHats';
import { hasCase } from '../../src/knights/ui/rivalStranger';
import { MOOD_WORDS, moods } from '../../src/knights/ui/rivalMoods';
import { lineText, race, raceRows } from '../../src/knights/ui/rivalRace';
import { recordText, ridingText } from '../../src/knights/ui/screens/rivals';

const record = (r: Partial<RivalRecord>): RivalRecord => ({ met: 1, won: 0, metNow: 1, wonNow: 0, heat: 0, owed: false, settled: 0, last: { season: 1, week: 1 }, ...r });
const start = (rivals: Record<string, RivalRecord> = {}, seed = 7): Game => { const g = newGame({ seed, name: 'House Test', colours: 'dragon' }); return { ...g, rivals: { ...g.rivals, rivals } }; };

describe('what the page knows', () => {
  it('has all seven houses and 21 riders from the first day, in the order they always have', () => {
    const book = rivalBook(start());
    expect(book.map((h) => h.house)).toEqual(rivalsOf(start().house).map((h) => h.house));
    expect(book.flatMap((h) => h.riders)).toHaveLength(21);
    for (const h of book) expect(h).toMatchObject({ met: 0, won: 0, feud: 0, riding: null, more: T.learn.rumour });
  });

  it('adds up a house, and gives its worst feud', () => {
    const [h] = rivalBook(start({ 'rival-0-0': record({ met: 3, won: 1 }), 'rival-0-2': record({ met: 4, won: 2, heat: T.levels[2], owed: true }), 'rival-1-0': record({ met: 9 }) }));
    expect(h).toMatchObject({ met: 7, won: 3, feud: 2, more: 0 });
    expect(h!.riders.map((r) => [r.record.met, r.feud, r.honour])).toEqual([[3, 0, false], [0, 0, false], [4, 2, true]]);
    expect(h!.riding!.name).toBe(STYLES[h!.riders[0]!.rider.style].name);
  });

  it('counts down to the rumour, then to the habit', () => {
    const more = (met: number) => rivalBook(start({ 'rival-0-0': record({ met }) }))[0]!;
    expect(more(1)).toMatchObject({ riding: null, more: T.learn.rumour - 1 });
    expect(more(T.learn.rumour)).toMatchObject({ riding: { name: null }, more: T.learn.habit - T.learn.rumour });
    expect(more(T.learn.habit).more).toBe(0);
  });

  it('counts this season afresh once the season has turned, even before the week has', () => {
    const g = start({ 'rival-0-0': record({ met: 5, metNow: 5, heat: 8 }) }), [h] = rivalBook({ ...g, house: { ...g.house, season: 2 } });
    expect(h!.riders[0]).toMatchObject({ record: { met: 5, metNow: 0 }, feud: 1 });
  });
});

describe('the page', () => {
  it('can be opened from the keep, and not the crowded corner, once you have met somebody', () => {
    const def = SCREENS.find((s) => s.id === 'rivals')!;
    expect(def).toMatchObject({ place: 'inside', at: 'keep' }); expect(def.when!(start())).toBe(false); expect(def.when!(start({ 'rival-3-1': record({}) }))).toBe(true);
  });

  it('opens where it is asked, or else where the trouble is', () => {
    const sore = record({ met: 2, heat: T.levels[1], owed: true }), book = rivalBook(start({ 'rival-2-0': record({ met: 8 }), 'rival-5-1': sore }));
    expect(openAt(book)).toBe(book[5]); expect(openAt(book, 'rival-3-1')).toBe(book[3]); expect(openAt(book, book[6]!.house)).toBe(book[6]);
    expect(openAt(book, 'nobody')).toBe(book[5]);
    const calm = rivalBook(start({ 'rival-2-0': record({ met: 8 }) })); expect(openAt(calm)).toBe(calm[2]);
  });

  it('puts it in plain words', () => {
    expect(recordText(record({ met: 0, metNow: 0 }))).toBe('You have never met.');
    expect(recordText(record({ met: 1, won: 1 }))).toBe('You have won 1 of 1 joust, all this season.');
    expect(recordText(record({ met: 5, won: 2, metNow: 3, wonNow: 1 }))).toBe('You have won 2 of 5 jousts, and 1 of 3 this season.');
    expect(recordText(record({ met: 5, won: 2, metNow: 0 }))).toBe('You have won 2 of 5 jousts.');
    expect(ridingText({ riding: null, more: 1 })).toBe('Nobody here knows how they ride. Joust them once more to hear a rumour.');
    expect(ridingText({ riding: { name: null, text: 'They hum.' }, more: 4 })).toBe('Rumour: They hum. Joust them 4 times more to be sure.');
    expect(ridingText({ riding: { name: 'Humming', text: 'They hum.' }, more: 0 })).toBe('They hum.');
    expect(new Set(Object.values(FEUD_NAMES)).size).toBe(4);
  });

  it('takes looks from every part in turn, and leaves out the ones with nothing to say', () => {
    const game = start(), rider = rivalsOf(game.house)[0]!.riders[0]!;
    const named = (add: string): RivalPart => ({ look: (_, r) => ({ ...r, name: r.name + add }) });
    expect(seenAs([named('a'), {}, named('b')], game, rider).name).toBe(`${rider.name}ab`);
    expect(seenAs(PARTS, game, rider).id).toBe(rider.id);
    expect(said([{}, { rider: () => null }], (p) => p.rider?.(game, rider))).toEqual([]);
  });
});

describe('moods on the page', () => {
  it('puts a rival’s mood on their face, and leaves strangers as they are', () => {
    const game = start({ 'rival-0-0': record({ met: 3, won: 0, owed: true, heat: 6 }) }), [sore, stranger] = rivalsOf(game.house)[0]!.riders;
    expect(moods.look!(game, sore!).look).not.toEqual(sore!.look); expect(moods.look!(game, stranger!)).toEqual(stranger);
    expect(moods.rider!(game, stranger!)).toBeNull();
    for (const words of Object.values(MOOD_WORDS)) expect(words).not.toMatch(/\.$/);
  });
});

describe('hats on the page', () => {
  const plain = start(), [them, friend] = rivalsOf(plain.house)[0]!.riders, mine = plain.house.knights[0]!;
  const theirs = { headgear: 'pot', metal: 'steel', house: them!.house } as const;
  const out = (owner: string, by: string): Game => ({ ...plain, hats: { taken: [{ hat: theirs, owner, by }], dared: null } });

  it('says who has whose, and nothing when every hat is at home', () => {
    expect(hats.rider!(plain, them!)).toBeNull();
    expect(hatLines(out(them!.id, mine.id), them!)).toEqual([`${mine.name} has their saucepan, and wears it everywhere.`]);
    expect(hatLines(out(mine.id, them!.id), them!)).toEqual([`Wearing ${mine.name}’s saucepan. Beat them to get it back.`]);
    expect(hatLines(out(mine.id, them!.id), friend!)).toEqual([]);
    expect(hatLines(out('nobody', them!.id), them!)).toEqual([]);
  });
  it('puts the hat they won on their head, with any bandage on top of it', () => {
    const game = { ...out(mine.id, them!.id), rivals: start({ [them!.id]: record({ met: 3, owed: true, heat: 6 }) }).rivals }, won = hats.look!(game, them!);
    expect(won.look.face!.headgear).toBe('pot');
    expect(moods.look!(game, won).look).not.toEqual(won.look);
    expect(seenAs(PARTS, game, them!)).toEqual(moods.look!(game, won));
  });
});

describe('the Stranger on the page', () => {
  it('is kept quiet until you have met them, and stays once they have been unmasked', () => {
    const game = start();
    expect(hasCase(game)).toBe(false);
    expect(hasCase({ ...game, stranger: { ...game.stranger, met: 1 } })).toBe(true);
    expect(hasCase({ ...game, stranger: { ...game.stranger, unmasked: [{ who: 'x', title: 'X', by: 'Y', season: 1, week: 3 }] as Game['stranger']['unmasked'] } })).toBe(true);
  });
});

describe('the race on the page', () => {
  let game = newGame({ seed: 7, name: 'House Test', colours: 'dragon' });
  it('starts with your knights and nobody through', () => {
    const { through, rest } = raceRows(game);
    expect(through).toEqual([]); expect(rest.map((r) => r.id).sort()).toEqual(game.house.knights.map((k) => k.id).sort());
    expect(race.rider!(game, rivalsOf(game.house)[0]!.riders[0]!)).toBeNull();
  });
  it('then has everybody who has scored, in order, with seven above the line', () => {
    for (let i = 0; i < 6; i++) game = nextWeek(game);
    const { through, rest } = raceRows(game), all = [...through, ...rest];
    expect(through).toHaveLength(7); expect(all.map((r) => r.place)).toEqual([...all.map((r) => r.place)].sort((a, b) => a - b));
    expect(all.filter((r) => r.yours)).toHaveLength(game.house.knights.length);
    expect(all.filter((r) => !r.yours)).toHaveLength(raceIn(game).filter((r) => !r.yours && r.points).length);
  });
  it('says what the line means', () => {
    expect(lineText(7)).toBe('Only the first 7 ride. One more place is kept for a local hero.');
    expect(lineText(6)).toBe('1 place still empty. One more place is kept for a local hero.');
  });
});
