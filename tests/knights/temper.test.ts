// Rivals who wear the result: which temper a history puts them in, and that you can see it on anybody.
import { describe, expect, it } from 'vitest';
import { figureFrame, figureKey, portraitArt, TEMPERS, inTemper } from '../../src/art/knights';
import { Brush } from '../../src/art/knights/brush';
import { livery } from '../../src/art/knights/palette';
import { drawFaceBack } from '../../src/art/knights/people/back';
import { HEADGEAR, type Face } from '../../src/art/knights/people/face';
import { drawFace } from '../../src/art/knights/people/head';
import { fightingTalk, newLedger, noteCompetition, RIVALS_TUNING as T, temperOf, type RivalLedger } from '../../src/knights/rivals';
import { houseOf } from '../../src/knights/houses';
import { enter, rivalHouses, type Bout, type Competition, type CompetitionId, type Entrant, type Offer } from '../../src/knights/tourney';
import { flat, RICH } from './tourneyBots';

const offerOf = (competition: CompetitionId, week: number, season = 1): Offer => ({ id: `s${season}-w${week}-${competition}`, competition, season, week, seed: week });
const HOUSES = rivalHouses(1, 1, RICH.house), ANN = HOUSES[0]!.riders[0]!, ME = flat('k0', 45);

/** `W` you won, `D` you won by knocking them down, `L` you lost, `F` you lost by falling off. */
function joust(l: RivalLedger, how: string, offer: Offer): RivalLedger {
  const them: Entrant = { ...flat(ANN.id, 45), name: ANN.name, house: 'dragon' }, won = how === 'W' || how === 'D';
  const bout: Bout = { label: 'The joust', left: ME.id, right: them.id, winner: won ? ME.id : them.id, by: 'points', score: { left: 1, right: 1 }, fallen: how === 'D' ? them.id : how === 'F' ? ME.id : null };
  const entry = enter(offer, RICH, [ME], HOUSES);
  if (!entry.ok) throw new Error(entry.message);
  const c: Competition = { ...entry.competition, entrants: [ME, them], bouts: [bout] };
  return noteCompetition(l, c).ledger;
}
const after = (story: string): RivalLedger => [...story].reduce((l, how, i) => joust(l, how, offerOf('goose', i + 1)), newLedger());
const next = (story: string, gap = 1) => temperOf(after(story), offerOf('goose', story.length + gap), ANN);

describe('which temper they are in', () => {
  it('is none at all until you have met', () => { expect(next('')).toBeNull(); });

  it('is bruised after you knock them off, whoever is ahead, until it heals', () => {
    expect(next('D')).toBe('bruised'); expect(next('LLD')).toBe('bruised'); expect(next('D', T.bruisedFor)).toBe('bruised');
    expect(next('D', T.bruisedFor + 1)).toBe('nervous'); expect(next('LLD', T.bruisedFor + 1)).toBe('smug');
    // Only the last joust counts, and only their own fall.
    expect(next('DL')).toBe('smug'); expect(next('F')).toBe('smug');
  });

  it('heals across the winter too', () => {
    const l = joust(newLedger(), 'D', offerOf('goose', 11));
    expect(temperOf(l, offerOf('goose', 2, 2), ANN)).toBe('bruised'); expect(temperOf(l, offerOf('goose', 4, 2), ANN)).toBe('nervous');
  });

  it('is smug when they are ahead, and goes by the last joust when you are level', () => {
    expect(next('L')).toBe('smug'); expect(next('LLW')).toBe('smug'); expect(next('WL')).toBe('smug'); expect(next('LW')).toBe('nervous');
  });

  it('is nervous when you are ahead, and furious once there is bad blood', () => {
    expect(next('W')).toBe('nervous'); expect(next('WWWW')).toBe('nervous'); expect(next('WWWWWWWWW')).toBe('furious'); expect(next('LLWWWWWW')).toBe('furious');
  });

  it('is forgotten once settled, until the next time', () => {
    const settled = joust(after('LLL'), 'W', offerOf('grudge', 4));
    expect(temperOf(settled, offerOf('goose', 5), ANN)).toBeNull(); expect(temperOf(joust(settled, 'L', offerOf('goose', 5)), offerOf('goose', 6), ANN)).toBe('smug');
  });

  it('comes with the words, and gives nobody away', () => {
    expect(fightingTalk(after('L'), offerOf('goose', 2), ANN, houseOf(HOUSES))!.temper).toBe('smug');
    expect(temperOf(after('L'), offerOf('stranger', 2), ANN)).toBeNull(); expect(temperOf(after('L'), offerOf('goose', 2), { id: 'wanderer-0' })).toBeNull();
  });

  it('copes with a record from before the last result was kept', () => {
    const { rivals, ...l } = after('W'), r = rivals[ANN.id]!;
    expect(temperOf({ ...l, rivals: { [ANN.id]: { ...r, last: { season: 1, week: 1 } } } }, offerOf('goose', 2), ANN)).toBe('nervous');
  });
});

const print = (buf: { data: Uint8ClampedArray }): string => { let h = 2166136261; for (const v of buf.data) h = Math.imul(h ^ v, 16777619) >>> 0; return String(h); };

describe('wearing it', () => {
  it('shows on every hat, closed helms included, close up, in the saddle and from behind', () => {
    for (const headgear of HEADGEAR) {
      const small = new Set<string>(), large = new Set<string>(), behind = new Set<string>();
      for (const temper of [undefined, ...TEMPERS]) {
        const face: Face = { ...ANN.look.face!, headgear, ...(temper ? { temper } : {}) }, b = new Brush(72, 72, 36, 40), back = new Brush(72, 72, 36, 40), still = { blink: false, shout: false, sway: 0 };
        drawFace(b, face, 'steel', livery('emerald'), still); drawFaceBack(back, face, 'steel', livery('emerald'), still); behind.add(print(back.out));
        small.add(print(b.out)); large.add(print(portraitArt({ ...ANN.look, face }, 'emerald')));
      }
      expect(small.size, headgear).toBe(TEMPERS.length + 1); expect(large.size, headgear).toBe(TEMPERS.length + 1); expect(behind.size, headgear).toBe(TEMPERS.length + 1);
    }
  });

  it('changes nothing but the face, and comes off again', () => {
    const was = JSON.stringify(ANN), smug = inTemper(ANN, 'smug');
    expect(smug.look.face!.temper).toBe('smug'); expect(JSON.stringify(ANN)).toBe(was); expect(inTemper(smug, null)).toEqual(ANN); expect(inTemper(ANN, null)).toBe(ANN);
    expect(figureKey(smug)).not.toBe(figureKey(ANN));
    const spec = { house: ANN.house, mode: 'mounted', state: 'idle', frame: 0 } as const;
    expect(print(figureFrame(smug, spec))).not.toBe(print(figureFrame(ANN, spec)));
  });
});
