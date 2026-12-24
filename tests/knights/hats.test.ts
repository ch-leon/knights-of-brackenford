// Riding for hats: who gets dared, what changes heads, and how it looks and saves in the house game.
import { describe, expect, it } from 'vitest';
import { figureFrame, figureKey, HOUSE_IDS, KNIGHT_IDS, KNIGHTS, portraitArt, type Hat } from '../../src/art/knights';
import { HEADGEAR, type Headgear } from '../../src/art/knights/people/face';
import { hatOf, wearing } from '../../src/art/knights/people/trophy';
import { asSeen, CHECKS, enterCompetition, finish, gameFrom, hatTalk, isOver, leaveThemToIt, newGame, nextWeek, rideCall, riderIn, rivalsOf, saveOf, takeDare, type Game } from '../../src/knights/game';
import type { HouseOf } from '../../src/knights/houses';
import { hatsAfter, hatsBefore, joustKey, newLedger, newRack, onHead, onlyFor, RIVALS_TUNING, type HatOwner, type HatRack, type RivalLedger } from '../../src/knights/rivals';
import { HAT_NAMES, HAT_NEWS, HAT_TALK } from '../../src/knights/rivals/hatWords';
import { rivalHouses, type Offer } from '../../src/knights/tourney';
import { hatStory } from '../../src/knights/ui/hatDare';
import { hatYears } from './hatBots';

const hat = (headgear: Hat['headgear'], house: Hat['house'] = 'dragon'): Hat => ({ headgear, house, metal: 'steel' });
const torra: HatOwner = { id: 'torra', name: 'Torra', hat: hat('bascinet', 'emerald') }, cael: HatOwner = { id: 'cael', name: 'Cael', hat: hat('hood', 'emerald') };
const ann: HatOwner = { id: 'wenna', name: 'Ann', hat: hat('pot') }, bob: HatOwner = { id: 'rival-10-2', name: 'Bob', hat: hat('cap') }, cat: HatOwner = { id: 'rival-10-0', name: 'Cat', hat: hat('antlers') };
/** Ann and Bob ride for one house and Cat for another. Nothing in their ids says so. */
const houseOf: HouseOf = (id) => ({ [ann.id]: 'dragon', [bob.id]: 'dragon', [cat.id]: 'shadow' } as const)[id] ?? null;
const sore = (level: 0 | 1 | 2 | 3, ...ids: string[]): RivalLedger => ({ ...newLedger(), rivals: Object.fromEntries(ids.map((id) => [id, { met: 5, won: 0, metNow: 5, wonNow: 0, heat: RIVALS_TUNING.levels[level], owed: true, settled: 0, last: { season: 1, week: 1 } }])) });
const offer = (seed: number, competition: Offer['competition'] = 'cheese'): Offer => ({ id: `s1-w1-${competition}`, competition, season: 1, week: 1, seed });
const dareAccepted = (o: Offer, joust = 0, rack = newRack()): HatRack => ({ ...rack, dared: joustKey(o, joust) });
/** Torra has beaten Ann in a dare. */
const won = hatsAfter(dareAccepted(offer(1)), offer(1), 0, torra, ann, true, houseOf).rack;
const lost = hatsAfter(dareAccepted(offer(1)), offer(1), 0, torra, ann, false, houseOf).rack;

describe('the dare', () => {
  it('comes more often the worse the feud, and never from a stranger', () => {
    const asked = ([0, 1, 2, 3] as const).map((l) => Array.from({ length: 1000 }, (_, i) => hatsBefore(newRack(), sore(l, ann.id), offer(i + 1), 0, torra, ann, houseOf)).filter((t) => t?.kind === 'dare').length / 1000);
    asked.forEach((share, l) => expect(Math.abs(share - RIVALS_TUNING.dares[l]!), `level ${l}`).toBeLessThan(0.05));
    expect(asked[0]).toBe(0);
    for (let i = 1; i < 60; i++) {
      expect(hatsBefore(newRack(), sore(3, ann.id), offer(i, 'stranger'), 0, torra, ann, houseOf)).toBeNull();
      expect(hatsBefore(newRack(), sore(3, 'wanderer-1'), offer(i), 0, torra, { ...ann, id: 'wanderer-1' }, houseOf)).toBeNull();
    }
  });
  it('needs both of them to be in a hat of their own', () => {
    const dares = (rack: HatRack, mine: HatOwner, them: HatOwner): number => Array.from({ length: 100 }, (_, i) => hatsBefore(rack, sore(3, them.id), offer(i + 1), 0, mine, them, houseOf)).filter((t) => t?.kind === 'dare').length;
    expect(dares(newRack(), { ...torra, hat: null }, ann)).toBe(0); expect(dares(newRack(), torra, { ...ann, hat: null })).toBe(0);
    expect(dares(won, torra, cat)).toBe(0); expect(dares(lost, torra, cat)).toBe(0); expect(dares(won, cael, ann)).toBe(0);
    expect(dares(won, cael, cat)).toBeGreaterThan(50);
  });
  it('puts the loser’s hat on the winner, and nothing moves without a yes', () => {
    expect(onHead(won, torra)).toEqual(ann.hat); expect(onHead(won, ann)).toBeNull();
    expect(onHead(lost, ann)).toEqual(torra.hat); expect(onHead(lost, torra)).toBeNull();
    expect(won.dared).toBeNull();
    const rack = newRack();
    expect(hatsAfter(rack, offer(1), 0, torra, ann, true, houseOf)).toEqual({ rack, news: [] });
    expect(hatsAfter(dareAccepted(offer(1), 1), offer(1), 0, torra, ann, true, houseOf).rack.taken).toEqual([]);
  });
});

describe('winning it back', () => {
  it('is on the line whenever its wearer meets the house it came from, and not otherwise', () => {
    expect(hatsBefore(won, newLedger(), offer(2), 0, torra, ann, houseOf)).toMatchObject({ kind: 'theirs', win: ann.hat, lose: ann.hat });
    expect(hatsBefore(won, newLedger(), offer(2), 0, torra, bob, houseOf)?.kind).toBe('theirs');
    expect(hatsBefore(won, newLedger(), offer(2), 0, torra, cat, houseOf)).toBeNull();
    expect(hatsBefore(won, newLedger(), offer(2), 0, cael, ann, houseOf)).toBeNull();
    expect(hatsAfter(won, offer(2), 0, torra, bob, false, houseOf)).toMatchObject({ rack: { taken: [] }, news: [{ kind: 'returned' }] });
    expect(hatsAfter(won, offer(2), 0, torra, bob, true, houseOf)).toEqual({ rack: won, news: [] });
    expect(hatsAfter(won, offer(2), 0, torra, cat, false, houseOf).rack).toBe(won);
  });
  it('works for any of your knights when a rival has yours', () => {
    expect(hatsBefore(lost, newLedger(), offer(2), 0, cael, ann, houseOf)).toMatchObject({ kind: 'yours', win: torra.hat, lose: null });
    expect(hatsAfter(lost, offer(2), 0, cael, ann, true, houseOf)).toMatchObject({ rack: { taken: [] }, news: [{ kind: 'home', owner: 'torra' }] });
    expect(hatsAfter(lost, offer(2), 0, cael, ann, false, houseOf).rack).toBe(lost);
  });
  it('forgets the hats of a knight who has left', () => {
    expect(onlyFor(won, ['torra'])).toBe(won); expect(onlyFor(won, ['cael']).taken).toEqual([]); expect(onlyFor(lost, ['cael']).taken).toEqual([]);
  });
});

describe('the words', () => {
  it('are filled in, and there is a name for every hat', () => {
    for (const h of HEADGEAR) if (h !== 'none') expect(HAT_NAMES[h]).toBeTruthy();
    for (const l of [...Object.values(HAT_TALK), ...Object.values(HAT_NEWS)].flat()) expect(l.replace(/{(knight|rival|hat)}/g, ''), l).not.toMatch(/[{}]|crown/i);
    for (let i = 1; i < 80; i++) expect(hatsBefore(newRack(), sore(3, ann.id), offer(i), 0, torra, ann, houseOf)?.line ?? '').not.toMatch(/[{}]|undefined/);
  });
});

describe('drawing it', () => {
  it('puts any hat on all eight named knights, in the colours of the house it came from', () => {
    for (const id of KNIGHT_IDS) {
      const k = KNIGHTS[id], seen = new Set<string>(), keys = new Set<string>([figureKey(k)]);
      for (const h of [null, hat('pot'), hat('cap'), hat('cap', 'emerald'), hat('greathelm'), hat('greathelm', 'emerald')]) {
        const w = wearing(k, h); keys.add(figureKey(w));
        seen.add(figureFrame(w, { house: 'sun-templar', mode: 'foot', state: 'idle', frame: 0 }).data.join()); seen.add(portraitArt(w.look, 'sun-templar').data.join());
      }
      expect(seen.size, id).toBe(12); expect(keys.size, id).toBe(7);
    }
  });
  it('looks on its owner just as it did before', () => {
    const found = rivalHouses(4, 1, 'emerald').flatMap((h) => h.riders).find((x) => x.look.face?.headgear !== 'none')!, r = { ...found, look: { ...found.look, face: found.look.face! } };
    expect(portraitArt(wearing(r, hatOf(r.look, r.house)).look, r.house).data.join()).toBe(portraitArt(r.look, r.house).data.join());
  });
});

const saved = (game: Game): Game => {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
};
/** Torra about to ride a sworn enemy who has a hat and has dared them. */
function dared(from: number): Game {
  for (let seed = from; seed < from + 200; seed++) {
    const game = newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' }), them = rivalsOf(game).flatMap((h) => h.riders).find((r) => r.look.face?.headgear !== 'none')!;
    const o: Offer = { id: 's1-w1-grudge', competition: 'grudge', season: 1, week: 1, seed: seed * 97 };
    const entry = enterCompetition({ ...game, competitions: { ...game.competitions, calendar: [o] }, rivals: sore(3, them.id) }, o.id, ['torra']);
    if (entry.ok && hatTalk(entry.game)) return entry.game;
  }
  throw new Error('Nobody dared');
}
const rideOn = (game: Game): Game => { let g = game; while (!isOver(g.competitions.running!)) g = leaveThemToIt(g); return g; };
const headOf = (g: Game, id: string): Headgear | undefined => riderIn(g, g.competitions.running!, id).look.face?.headgear;

describe('in the house game', () => {
  it('hands over the hat as the joust ends, tells the diary, and comes back the same from a save', () => {
    const kinds = new Set<string>();
    for (let from = 1; kinds.size < 2 && from < 4000; from += 200) {
      const asked = dared(from), rival = asked.competitions.running!.entrants[1]!.id, theirs = headOf(asked, rival);
      expect(hatTalk(asked)).toMatchObject({ kind: 'dare', accepted: false });
      const yes = saved(takeDare(asked));
      expect(hatTalk(yes)?.accepted).toBe(true); expect(takeDare(yes)).toBe(yes);
      const over = saved(rideOn(yes)), won_ = over.competitions.running!.bouts[0]!.winner === 'torra';
      kinds.add(String(won_));
      expect(headOf(over, 'torra')).toBe(won_ ? theirs : 'none'); expect(headOf(over, rival)).toBe(won_ ? 'none' : 'bascinet');
      expect(over.house.diary.lines.filter((l) => l.what === 'news')).toHaveLength(1);
      const next = nextWeek(finish(over).game);
      expect(next.hats.taken).toEqual(over.hats.taken);
      expect(asSeen(next, next.house.knights.find((k) => k.id === 'torra')!).look.face!.headgear).toBe(won_ ? theirs : 'none');
    }
    expect(kinds.size).toBe(2);
  });
  it('tells the screen what became of a hat, and only when one moved', () => {
    const asked = dared(1), yes = takeDare(asked), over = rideOn(yes);
    expect(hatStory(yes, over)).toEqual([over.house.diary.lines[over.house.diary.lines.length - 1]!.text]);
    expect(hatStory(asked, rideOn(asked))).toEqual([]); expect(hatStory(over, finish(over).game)).toEqual([]);
  });
  it('dresses somebody once for each time a hat moves', () => {
    const over = rideOn(takeDare(dared(1))), torra = over.house.knights.find((k) => k.id === 'torra')!, pip = over.house.knights.find((k) => k.id === 'pip')!;
    expect(asSeen(over, torra)).toBe(asSeen(over, torra)); expect(asSeen(over, pip)).toBe(pip);
    expect(asSeen({ ...over, hats: newRack() }, torra)).toBe(torra);
  });
  it('lets a dare lapse at the first pass, and still settles one the week finished for you', () => {
    const asked = dared(1);
    expect(hatTalk(rideCall(asked, 'high').game)).toBeNull();
    expect(rideOn(asked).hats.taken).toEqual([]);
    expect(nextWeek(takeDare(asked)).hats.taken).toHaveLength(1);
  });
  it('opens a save from before there were hats, and refuses a broken one', () => {
    const { hats: _, ...old } = saveOf(dared(1)).sections as Record<string, unknown>;
    expect(gameFrom(old)!.hats).toEqual(newRack());
    const [t] = won.taken;
    expect(CHECKS.hats!(won)).toBeNull();
    for (const bad of [{ ...t, by: t!.owner }, { ...t, hat: { ...ann.hat, headgear: 'none' } }, { ...t, hat: { ...ann.hat, metal: 'cheese' } }, { ...t, hat: { ...ann.hat, house: 'nobody' } }]) expect(CHECKS.hats!({ ...won, taken: [bad] })).not.toBeNull();
    expect(HOUSE_IDS).not.toContain('nobody');
  });
  it('never puts two hats on one head, or one hat on two', () => {
    let some = 0;
    for (let seed = 1; seed <= 3; seed++) {
      const y = hatYears(seed, 3, (g) => { const ids = g.hats.taken.flatMap((t) => [t.owner, t.by]); expect(new Set(ids).size).toBe(ids.length); });
      some += y.won + y.lost;
    }
    expect(some).toBeGreaterThan(0);
  });
});
