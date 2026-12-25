// Rivals' moods in the house game: on the entry screen, in the lists, and under a hat they won.
import { describe, expect, it } from 'vitest';
import { enterCompetition, newGame, othersAt, riderIn, type Game, type Rider } from '../../src/knights/game';
import { atHome } from '../../src/knights/house';
import { hatOf } from '../../src/art/knights/people/trophy';
import { newLedger, type RivalRecord } from '../../src/knights/rivals';
import { COMPETITION_NUMBERS, isStranger, rivalHouses, type CompetitionId, type Offer } from '../../src/knights/tourney';

const record = (r: Partial<RivalRecord>): RivalRecord => ({ met: 4, won: 1, metNow: 4, wonNow: 1, heat: 0, owed: false, settled: 0, last: { season: 1, week: 1, won: false }, ...r });
/** A game with this on in week 2, where everybody has met you and feels the same about it. */
function week2(competition: CompetitionId, feels: Partial<RivalRecord>, seed = 5): { game: Game; offer: Offer } {
  const fresh = newGame({ seed, name: 'Moods', colours: 'lastlight-teal' }), offer: Offer = { id: `s1-w2-${competition}`, competition, season: 1, week: 2, seed: seed * 31 };
  const ids = rivalHouses(seed, 1, 'lastlight-teal').flatMap((h) => h.riders.map((r) => r.id));
  return { offer, game: { ...fresh, house: { ...fresh.house, week: 2, crowns: 5000, renown: 500 }, competitions: { ...fresh.competitions, calendar: [offer] }, rivals: { ...newLedger(), rivals: Object.fromEntries(ids.map((id) => [id, record(feels)])) } } };
}
/** Without what they ride in: before the day, that is only what you would expect of them (tests/knights/ready.test.ts). */
const bare = ({ look, ...r }: Rider): object => { const { armour: _a, shield: _s, lance: _l, saddle: _d, made: _m, ...self } = look; return { ...r, look: self }; };
const named = (id: string): boolean => id.startsWith('rival-');

describe('who else is going', () => {
  it('is exactly who turns up, looking the same, however many you send', () => {
    let named_ = 0;
    for (const competition of ['quarterday', 'pigfair', 'cheese', 'goose', 'bridge', 'neighbours', 'pies', 'popinjay'] as const) for (let seed = 1; seed <= 4; seed++) {
      const { game, offer } = week2(competition, {}, seed), [few, many] = COMPETITION_NUMBERS[competition].enter, home = atHome(game.house).map((k) => k.id);
      for (let n = few; n <= Math.min(many, home.length); n++) {
        const ids = home.slice(0, n), told = othersAt(game, offer, ids), done = enterCompetition(game, offer.id, ids);
        if (!done.ok) throw new Error(done.message);
        const c = done.game.competitions.running!, came = c.entrants.filter((e) => !ids.includes(e.id)).map((e) => riderIn(done.game, c, e.id));
        const byId = (a: { id: string }, b: { id: string }): number => (a.id < b.id ? -1 : 1);
        expect([...told].sort(byId).map(bare), `${competition} ${n}`).toEqual(came.sort(byId).map(bare));
        named_ += told.filter((r) => named(r.id)).length;
      }
    }
    expect(named_).toBeGreaterThan(20);
  });
  it('is somebody before you have picked anyone', () => {
    const { game, offer } = week2('quarterday', {});
    expect(othersAt(game, offer, [])).toHaveLength(7);
  });
});

describe('moods', () => {
  it('shows on every rival you have met, and on nobody else', () => {
    for (const [feels, temper] of [[{}, 'smug'], [{ won: 3, last: { season: 1, week: 1, won: true } }, 'nervous'], [{ won: 3, last: { season: 1, week: 1, won: true, fell: true } }, 'bruised']] as const) {
      const { game, offer } = week2('quarterday', feels), all = othersAt(game, offer, ['torra']);
      expect(all.some((r) => named(r.id))).toBe(true);
      for (const r of all) expect(r.look.face?.temper, r.id).toBe(named(r.id) ? temper : undefined);
    }
    const { game, offer } = week2('quarterday', {});
    for (const r of othersAt({ ...game, rivals: newLedger() }, offer, ['torra'])) expect(r.look.face?.temper).toBeUndefined();
  });
  it('goes with a hat they won from you', () => {
    const { game, offer } = week2('goose', {}), them = othersAt(game, offer, ['torra'])[0]!, hat = hatOf(game.house.knights.find((k) => hatOf(k.look, 'lastlight-teal'))!.look, 'lastlight-teal')!;
    const after: Game = { ...game, hats: { ...game.hats, taken: [{ owner: 'torra', by: them.id, hat }] } };
    expect(othersAt(after, offer, ['torra'])[0]!.look.face).toMatchObject({ temper: 'smug', headgear: hat.headgear });
  });
  it('never gives away who the Masked Stranger is', () => {
    const { game, offer } = week2('stranger', {}), [them, ...rest] = othersAt(game, offer, ['torra']);
    expect(rest).toEqual([]); expect(isStranger(them!)).toBe(true); expect(them!.look.face?.temper).toBeUndefined();
    expect(them).toEqual(othersAt({ ...game, rivals: newLedger() }, offer, ['torra'])[0]);
  });
});
