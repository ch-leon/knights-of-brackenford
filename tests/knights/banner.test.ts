// The house banner: what it can be, who wears it, and houses that were saved before there was one.
import { describe, expect, it } from 'vitest';
import { BADGES, bannerArt, badgeArt, crestArt, dressed, HOUSE_IDS, isTrimAt, KNIGHTS, knightFrame, livery, PATTERNS } from '../../src/art/knights';
import { isoKnightFrame } from '../../src/art/knights/iso';
import { hatOf } from '../../src/art/knights/people/trophy';
import { buildingArt } from '../../src/art/knights/village/buildings';
import {
  armsFrom, asSeen, banner, CHECKS, enterCompetition, gameFrom, MOTTO_MOST, MOTTOES, newGame, nextWeek, onThisWeek, raise, riderIn, rivalsOf, rollBanner, saveOf, tidyMotto, wearing, type Banner, type Game,
} from '../../src/knights/game';
import { decodeSave, encodeSave } from '../../src/knights/save/envelope';

const GOOSE: Banner = { pattern: 'chevron', badge: 'goose', motto: 'Ask Us About the Goose' };
const start = (raised: Banner | null = null): Game => newGame({ seed: 7, name: 'House Test', colours: 'lastlight-teal' }, raised);
const same = (a: { data: Uint8ClampedArray }, b: { data: Uint8ClampedArray }): boolean => a.data.length === b.data.length && a.data.every((v, i) => v === b.data[i]);
/** The game as it comes back after being written to disk and read again. */
function reopened(game: Game): { game: Game; arms: string | undefined; motto: string | undefined } {
  const { summary, sections } = saveOf(game);
  const read = decodeSave(encodeSave({ revision: 1, savedAt: 1, summary }, new Map(Object.entries(sections).map(([k, v]) => [k, JSON.stringify(v)]))), CHECKS);
  if (read.status !== 'ok') throw new Error(JSON.stringify(read));
  return { game: gameFrom(read.saved.sections)!, arms: read.saved.summary.arms, motto: read.saved.summary.motto };
}

describe('what a banner can be', () => {
  it('paints every pattern and every badge differently', () => {
    const flags = [...PATTERNS.map((pattern) => bannerArt('emerald', { pattern, badge: 'pie' })), ...BADGES.filter((b) => b !== 'pie').map((badge) => bannerArt('emerald', { pattern: 'plain', badge }))];
    flags.forEach((a, i) => flags.slice(i + 1).forEach((b) => expect(same(a, b)).toBe(false)));
  });
  it('never fills the cloth with one colour, except when plain', () => {
    for (const p of PATTERNS) {
      let trim = 0;
      for (let y = -0.95; y < 1; y += 0.1) for (let x = -0.95; x < 1; x += 0.1) trim += Number(isTrimAt(p, x, y));
      if (p === 'plain') expect(trim).toBe(0); else { expect(trim / 400, p).toBeGreaterThan(0.2); expect(trim / 400, p).toBeLessThan(0.6); }
    }
  });
  it('fits every badge on the button that offers it', () => {
    for (const badge of BADGES) {
      const { w, h, data } = badgeArt('dragon', badge);
      for (let i = 0; i < w; i++) for (const k of [i, (h - 1) * w + i, i * w, i * w + w - 1]) expect(data[k * 4 + 3], badge).toBe(0);
    }
  });
  it('rolls only things that exist, with mottoes that fit', () => {
    for (let n = 0; n < 60; n++) expect(banner.check({ raised: rollBanner((sides) => (n * 7) % sides) })).toBeNull();
    for (const m of MOTTOES) expect(tidyMotto(m)).toBe(m);
    expect(new Set(MOTTOES).size).toBe(MOTTOES.length);
  });
  it('tidies a motto somebody typed', () => {
    expect(tidyMotto('  We   Tried ')).toBe('We Tried');
    expect(tidyMotto('x'.repeat(90))).toHaveLength(MOTTO_MOST);
    expect(raise(start(), { ...GOOSE, motto: '   ' }).banner.raised!.motto).toBe('');
  });
});

describe('who wears it', () => {
  it('keeps their own hat and shield, and leaves the knight in the house alone', () => {
    const was = structuredClone(KNIGHTS.torra.look), now = wearing(KNIGHTS.torra, GOOSE);
    expect(now.look).toEqual({ ...was, emblem: 'goose', pattern: 'chevron' });
    expect(KNIGHTS.torra.look).toEqual(was);
    // The same picture is asked for many times a second.
    expect(wearing(KNIGHTS.torra, GOOSE).look).toBe(now.look);
    expect(wearing(KNIGHTS.torra, { ...GOOSE, badge: 'boot' }).look.emblem).toBe('boot');
    expect(wearing(KNIGHTS.torra, null)).toBe(KNIGHTS.torra);
  });
  it('goes with a hat they won, and never onto a rival', () => {
    const game = start(GOOSE), torra = game.house.knights.find((k) => k.id === 'torra')!, rival = rivalsOf(game.house).flatMap((h) => h.riders).find((r) => hatOf(r.look, r.house))!;
    const won: Game = { ...game, hats: { ...game.hats, taken: [{ owner: rival.id, by: 'torra', hat: hatOf(rival.look, rival.house)! }] } };
    const { look } = asSeen(won, torra);
    expect(look).toMatchObject({ emblem: 'goose', pattern: 'chevron', face: { headgear: hatOf(rival.look, rival.house)!.headgear } });
    expect(asSeen(won, torra).look).toBe(look);
    expect(asSeen(won, rival).look.pattern).toBeUndefined();
    expect(asSeen(won, rival).look.emblem).toBe(rival.look.emblem);
  });
  it('is your riders and never the other side', () => {
    const game = start(GOOSE), into = enterCompetition(game, onThisWeek(game)[0]!.id, ['torra']);
    if (!into.ok) throw new Error(into.message);
    const c = into.game.competitions.running!;
    for (const e of c.entrants) {
      const { look } = riderIn(into.game, c, e.id);
      if (c.mine.includes(e.id)) expect(look).toMatchObject({ emblem: 'goose', pattern: 'chevron' }); else expect(look.pattern).toBeUndefined();
    }
  });
  it('shows on a knight, a horse, a scoreboard and the keep', () => {
    const plain = KNIGHTS.torra, ours = wearing(plain, GOOSE), house = 'lionheart' as const;
    const foot = { house, state: 'idle', frame: 0, mode: 'foot' } as const, iso = { house, heading: 'toward', state: 'idle', frame: 0 } as const;
    expect(same(knightFrame({ knight: plain, ...foot }), knightFrame({ knight: ours, ...foot }))).toBe(false);
    expect(same(isoKnightFrame({ knight: plain, ...iso }), isoKnightFrame({ knight: ours, ...iso }))).toBe(false);
    expect(same(crestArt(house, 'goose'), crestArt(house, 'goose', 'chevron'))).toBe(false);
    for (const id of ['keep', 'banner'] as const) expect(same(buildingArt(id, livery(house)).buf, buildingArt(id, { ...dressed(house, 'chevron'), badge: 'goose' }).buf), id).toBe(false);
  });
});

describe('the save', () => {
  it('brings the banner back, and puts it on the title page', () => {
    const back = reopened(start(GOOSE));
    expect(back.game.banner.raised).toEqual(GOOSE);
    expect(armsFrom(back.arms)).toEqual({ pattern: 'chevron', badge: 'goose' });
    expect(back.motto).toBe(GOOSE.motto);
  });
  it('opens a house from before banners, looking as it did, and it can raise one', () => {
    const { summary, sections } = saveOf(start()), { banner: _, ...older } = sections;
    expect(Object.keys(summary)).not.toContain('arms');
    const game = gameFrom(older)!;
    expect(game.banner.raised).toBeNull();
    expect(armsFrom(summary.arms)).toBeNull();
    const later = reopened(nextWeek(game)).game;
    expect(later.banner.raised).toBeNull();
    expect(reopened(raise(later, GOOSE)).game.banner.raised).toEqual(GOOSE);
  });
  it('refuses a banner nobody could draw', () => {
    for (const bad of [{ ...GOOSE, badge: 'dragon' }, { ...GOOSE, pattern: 'tartan' }, { ...GOOSE, motto: 4 }, 'goose', []]) expect(banner.check({ raised: bad })).not.toBeNull();
    for (const bad of [undefined, '', 'goose', 'tartan goose', 'chevron dragon']) expect(armsFrom(bad)).toBeNull();
  });
  it('has a picture for all twelve colours', () => { for (const h of HOUSE_IDS) expect(bannerArt(h, GOOSE).w).toBeGreaterThan(0); });
});
