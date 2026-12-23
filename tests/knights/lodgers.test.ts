// Strange lodgers: turning up, moving in, helping, being a nuisance, and leaving.
import { describe, expect, it } from 'vitest';
import { LODGER_ART, lodgerArt, LODGER_FRAMES } from '../../src/art/knights';
import { atGate, CHECKS, findHome, gameFrom, livingHere, newGame, nextWeek, saveOf, SCREENS, sendOn, takeIn, turnUp, type Game } from '../../src/knights/game';
import { buildAt, passTime, sendTo, turnOf, villageOf } from '../../src/knights/house';
import { ADVICE, FINDS, LODGER_IDS, LODGER_TEXT, LODGERS, QUIRKS, type LodgerId } from '../../src/knights/lodgers';
import { effectWords, offerOf, openSpots, TRADES } from '../../src/knights/village';
import type { BuildingId } from '../../src/art/knights';

const start = (seed = 7): Game => newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
const must = (done: ReturnType<typeof takeIn>): Game => { if (!done.ok) throw new Error(done.message); return done.game; };
const house = (game: Game, id: LodgerId): Game => must(takeIn(turnUp(game, LODGER_TEXT[id].quest), id));
/** Put one up wherever it fits, whatever it costs. */
function put(game: Game, id: BuildingId): { game: Game; uid: number } {
  const rich = { ...game, house: { ...game.house, crowns: 5000 } }, at = openSpots(villageOf(rich), id)[0]!, done = buildAt(rich, id, at.x, at.y);
  if (!done.ok) throw new Error(done.message);
  return { game: done.game, uid: done.uid };
}
const news = (game: Game): string[] => (game.house.lastWeek?.lines ?? []).filter((l) => l.what === 'news' || l.what === 'crowns').map((l) => l.text);
const saved = (game: Game): Game => {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
};

describe('the gate', () => {
  it('has somebody at it the week after they start coming, in every house, and never sooner by itself', () => {
    const came = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      let g = start(seed);
      while (turnOf(g.house) <= LODGERS.first) { expect(g.lodgers.gate).toEqual([]); g = nextWeek(g); }
      expect(g.lodgers.gate).toHaveLength(1); came.add(g.lodgers.gate[0]!.id);
      expect(news(g).join()).toContain('is at the gate');
    }
    expect([...came].sort()).toEqual([...LODGER_IDS].sort());
  });
  it('is only waited at for two weeks', () => {
    let g = turnUp(start(), 'cellar');
    g = nextWeek(nextWeek(g)); expect(atGate(g, 'dragon')).toBe(true);
    g = nextWeek(g); expect(atGate(g, 'dragon')).toBe(false);
    expect(g.lodgers.gone.dragon).toBe(3 + LODGERS.sentOn);
  });
  it('is where a quest sends them, once, even one sent away before', () => {
    const g = turnUp(start(), 'griffin');
    expect(turnUp(g, 'griffin')).toBe(g); expect(turnUp(g, 'geese')).toBe(g);
    expect(atGate(turnUp(must(sendOn(g, 'griffin')), 'griffin'), 'griffin')).toBe(true);
    const home = must(takeIn(g, 'griffin'));
    expect(turnUp(home, 'griffin')).toBe(home);
  });
  it('lets in no more than there is room for, and nobody who isn’t there', () => {
    const g = turnUp(house(house(start(), 'dragon'), 'key'), 'ghost');
    expect(takeIn(g, 'lady')).toMatchObject({ ok: false }); expect(takeIn(g, 'griffin')).toMatchObject({ ok: false }); expect(findHome(g, 'griffin')).toMatchObject({ ok: false });
    expect(livingHere(must(takeIn(must(findHome(g, 'key')), 'lady')), 'lady')).toBe(true);
  });
  it('opens the page only when there is somebody to see', () => {
    const page = SCREENS.find((s) => s.id === 'lodgers')!, g = turnUp(start(), 'well');
    expect(page.when!(start())).toBe(false); expect(page.notice!(start())).toBeNull();
    expect(page.when!(g)).toBe(true); expect(page.notice!(g)).toBe('At the gate: the key');
  });
});

describe('living here', () => {
  it('changes what buildings give, and stops when they leave', () => {
    for (const id of LODGER_IDS) for (const q of QUIRKS[id]) {
      const { game, uid } = q.id === 'barracks' ? { game: start(), uid: start().village.buildings.find((b) => b.id === 'barracks')!.uid } : put(start(), q.id);
      const before = offerOf(villageOf(game), uid).gives, during = house(game, id), after = must(findHome(during, id));
      expect(offerOf(villageOf(during), uid).gives, id).not.toEqual(before);
      expect(offerOf(villageOf(after), uid).gives, id).toEqual(before);
      expect('quirks' in after.village).toBe(false);
    }
    expect(effectWords({ coins: -2 })).toBe('−2 coins');
  });
  it('never leaves a building giving less than something', () => {
    for (const q of Object.values(QUIRKS).flat()) {
      const { gives } = TRADES[q.id];
      if (q.effect.coins) expect((gives.coins ?? 0) + q.effect.coins).toBeGreaterThan(0);
      if (q.effect.rest) expect((gives.rest ?? 0) + q.effect.rest).toBeGreaterThan(0);
    }
  });
  it('says what it really does on its card', () => {
    const { dragon, griffin, lady } = QUIRKS;
    expect(LODGER_TEXT.dragon.helps).toContain(`${dragon[0]!.effect.coins} more crowns`);
    expect(LODGER_TEXT.griffin.nuisance).toContain(`${-griffin[0]!.effect.coins!} crowns less`);
    expect(LODGER_TEXT.lady.nuisance).toContain(`${-lady[1]!.effect.rest!} less Energy`);
  });

  it('with a dragon means a building shut now and then, for one week, that nobody can use', () => {
    let g = house(start(3), 'dragon'), shut = 0, weeks = 0;
    for (; weeks < 80; weeks++) {
      const was = g.village.shut; g = nextWeek(g);
      if (g.village.shut) {
        expect(was).toBeUndefined(); shut++;
        const { uid } = g.village.shut[0]!;
        expect(news(g).join()).toContain('hiccuped');
        expect(sendTo(g, 'pip', uid)).toBe(g);
        const { events } = passTime(g, 599);
        expect(events.some((e) => e.kind === 'arrive' && e.building === uid)).toBe(false);
        g = saved(g);
      }
    }
    expect(shut).toBeGreaterThan(5); expect(shut).toBeLessThan(25);
  });
  it('with a griffin brings in a little, but not a living', () => {
    let g = house(start(5), 'griffin'), found = 0;
    for (let i = 0; i < 48; i++) { g = nextWeek(g); found += g.house.lastWeek!.lines.filter((l) => l.text.startsWith('The griffin came')).reduce((n, l) => n + l.crowns!, 0); }
    expect(found / 48).toBeGreaterThan(3); expect(found / 48).toBeLessThan(9);
  });
  it('with a key teaches one knight, and locks up another, who learns nothing else', () => {
    let told = 0, locked = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const with_ = nextWeek(house(start(seed), 'key')), lines = with_.house.lastWeek!.lines, xp = (g: Game, id: string): number => { const k = g.house.knights.find((o) => o.id === id)!; return Object.values(k.stats).reduce((a, b) => a + b, 0) * 10 + k.xp; };
      const pupil = lines.find((l) => l.text.startsWith('The key told'))?.knightId, shut = lines.find((l) => l.text.startsWith('The key locked'))?.knightId;
      expect(pupil).toBeDefined(); expect(shut).not.toBe(pupil); told++;
      const without = nextWeek(start(seed));
      expect(xp(with_, pupil!) - xp(without, pupil!)).toBe(10);
      if (shut) { locked++; expect(xp(with_, shut)).toBeLessThanOrEqual(xp(without, shut)); }
    }
    expect(told).toBe(60); expect(locked).toBeGreaterThan(8); expect(locked).toBeLessThan(30);
  });
});

describe('the save', () => {
  it('keeps everybody where they were, all season', () => {
    let g = house(house(start(11), 'dragon'), 'lady');
    for (let i = 0; i < 14; i++) { g = saved(nextWeek(g)); if (g.lodgers.gate[0]) g = must(sendOn(g, g.lodgers.gate[0].id)); }
    expect(g.lodgers.here.map((l) => l.id)).toEqual(['dragon', 'lady']);
    expect(nextWeek(saved(g))).toEqual(nextWeek(g));
  });
  it('refuses strangers it has never heard of', () => {
    for (const bad of [{ here: [{ id: 'unicorn', since: 1 }], gate: [], gone: {} }, { here: [{ id: 'key', since: 1 }, { id: 'key', since: 1 }], gate: [], gone: {} }, { here: [], gate: [], gone: { dragon: 'soon' } }]) expect(CHECKS.lodgers!(bad)).not.toBeNull();
    expect(CHECKS.village!({ ...start().village, shut: 3 })).not.toBeNull();
  });
});

describe('words and pictures', () => {
  it('has no two the same, and no dashes nobody would say', () => {
    const all = [...LODGER_IDS.flatMap((id) => Object.values(LODGER_TEXT[id]).filter((t) => t.includes(' ') )), ...FINDS, ...ADVICE];
    expect(new Set(all).size).toBe(all.length); expect(all.join()).not.toMatch(/—/);
  });
  it('draws all four, standing on the ground and inside the frame', () => {
    expect([...LODGER_ART]).toEqual([...LODGER_IDS]);
    for (const id of LODGER_ART) for (let f = 0; f < LODGER_FRAMES; f++) {
      const { buf } = lodgerArt(id, f); let n = 0;
      for (let y = 0; y < buf.h; y++) for (let x = 0; x < buf.w; x++) if (buf.get(x, y).alpha) { n++; expect(x > 0 && y >= 0 && x < buf.w - 1, `${id} ${f}`).toBe(true); }
      expect(n).toBeGreaterThan(150);
    }
  });
});
