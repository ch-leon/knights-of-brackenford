// src/knights/ui/daily.ts — what the families do all day: out in the morning, to work, on errands to town, round to see a
// friend, and home when the light goes. New people come up the west road with everything they own, and wait below the keep.
// It is only for show. Nothing here touches the game, so it doesn't matter whether anybody watches.
import {
  BARN, building, cartloadArt, CART_FRAMES, cowArt, duckArt, duskAt, figureFrame, HOMESTEADS, horseFrame, isTilled, isHome, isTrodden, plotAt, PLOTS, seasonOf, sheepArt, VILLAGE_H, VILLAGE_ROADS, VILLAGE_W, villagerArt, VILLAGER_CLIPS,
  type BuildingId, type Coat, type HouseId, type PlotId, type VillagerAct,
} from '../../art/knights';
import { noise2, type PixelBuffer } from '../../art/pixel';
import { reduce } from '../../labs/art/chibi/scale';
import { toCanvas } from '../../labs/knights/canvas';
import { frameAt, standing } from '../../labs/knights/villageCast';
import { roam } from '../../labs/knights/villageCritters';
import type { Home } from '../../labs/knights/villageHomes';
import type { Guest } from '../../labs/knights/villageStage';
import { findPath, WalkGrid } from '../../world/path';
import { FAMILIES, FAMILY_IDS, isFamilyId, type FamilyId, type Soul } from '../families';
import { homeOf, oldHands, waitingAtCourt, type Game, type OldHand } from '../game';
import { turnOf } from '../house';
import { groundOf } from '../land';
import { planOf } from '../village';

type At = { gx: number; gy: number };
type Cell = { x: number; y: number };
/** Living here, waiting at court, or on the way out. */
type Part = 'home' | 'court' | 'leaving';
export interface Walker extends At {
  family: FamilyId; n: number; soul: Soul; part: Part;
  right: boolean; inside: boolean;
  /** Where they are going, and how they walk there. */
  way: At[]; gait: 'walk' | 'carry';
  /** What they do when they arrive, and for how long. */
  act: VillagerAct; left: number;
  /** Going in at their own door when they get there. */
  goingIn: boolean;
  /** How many things they have done, which is what the next one is picked by. */
  did: number;
}
interface Trailer extends At { right: boolean; moving: boolean }

/** Tiles a second. */
const PACE = { grown: 1.5, kid: 2.3, road: 2.1 } as const;
/** When it is dark enough to go home. */
const HOME_TIME = 0.15;
/** Milliseconds of painting a frame may spend on people. */
const PAINT_MS = 3;
/** The ends of the roads people come and go by, and where they wait to see you. */
const WEST: Cell = { x: 0, y: 16 }, SOUTH: Cell = { x: 18, y: 31 }, WAIT: Cell = { x: 16, y: 11 };
const ERRANDS: readonly BuildingId[] = ['market', 'tavern', 'chapel', 'smithy', 'messHall', 'garden', 'mill'], FUN: readonly BuildingId[] = ['sparringRing', 'pellYard', 'tiltyard', 'stables', 'archeryButts', 'smithy'];
/** For a town with nothing built in it yet. */
const SIGHTS: readonly Cell[] = [{ x: 18, y: 13 }, { x: 35, y: 16 }, { x: 14, y: 16 }];

const middle = ({ x, y }: Cell): At => ({ gx: x + 0.5, gy: y + 0.5 });
const cellOf = ({ gx, gy }: At): Cell => ({ x: Math.floor(gx), y: Math.floor(gy) });
const far = (a: At, b: At): number => Math.hypot(a.gx - b.gx, a.gy - b.gy);
const nearest = (all: readonly Cell[], to: At): Cell => all.reduce((best, c) => (far(middle(c), to) < far(middle(best), to) ? c : best));

/** In front of the id of an old knight, wherever the map would have a family's. */
export const OLD = 'old:';
/** What the stage should build on each plot. */
export function homesIn(game: Game): Home[] {
  const old = oldHands(game).map(({ id, plot, since }): Home => ({ plot, family: `${OLD}${id}`, look: { shape: 0, door: 0x7a3b3b, yard: 'drill' }, building: since === turnOf(game.house) }));
  return [...old, ...game.families.here.flatMap(({ id, settled }) => { const plot = homeOf(game, id); return plot ? [{ plot, family: id, look: FAMILIES[id].home, building: id !== 'hobb' && settled === turnOf(game.house) }] : []; })];
}

/** Everybody waiting at court who belongs to a family. */
const callers = (game: Game): FamilyId[] => waitingAtCourt(game).flatMap(({ who }) => (isFamilyId(who) ? [who] : []));

// ── Pictures ───────────────────────────────────────────────────────────────

const pictures = new Map<string, HTMLCanvasElement>();
const once = (key: string, paint: () => PixelBuffer): HTMLCanvasElement => { let c = pictures.get(key); if (!c) pictures.set(key, c = toCanvas(paint())); return c; };
const wanted = new Map<string, () => PixelBuffer>();
/** One frame of somebody, or their nearest look until it is painted. */
function pictureOf(w: Pick<Walker, 'family' | 'n' | 'soul'>, act: VillagerAct, frame: number): HTMLCanvasElement | undefined {
  const who = `${w.family}/${w.n}/`, key = `${who}${act}/${frame}`, c = pictures.get(key);
  if (c) return c;
  wanted.set(key, () => villagerArt(w.soul.look, act, frame));
  return pictures.get(`${who}${act}/0`) ?? pictures.get(`${who}idle/0`) ?? pictures.get(`${who}walk/0`);
}
function paintSome(): void {
  const until = performance.now() + PAINT_MS;
  for (const [key, paint] of wanted) { once(key, paint); wanted.delete(key); if (performance.now() >= until) return; }
}

// ── The day ────────────────────────────────────────────────────────────────

export class Daily {
  readonly walkers: Walker[] = [];
  /** The cart and the animals behind whoever is on the road, by family. */
  private readonly trailers = new Map<FamilyId, Trailer[]>();
  private homes: ReadonlyMap<FamilyId, PlotId | null> = new Map();
  private grid = new WalkGrid(VILLAGE_W, VILLAGE_H);
  private doors: ReadonlyMap<BuildingId, Cell> = new Map();
  private routes = new Map<string, Cell[]>();
  private town: unknown = null;
  private land = '';
  private old: readonly OldHand[] = [];
  private colours: HouseId = 'emerald';
  private foal: Coat | null = null;
  private turn = 0;
  private dark = false;
  private snow = false;
  private shown: { ms: number; guests: Guest[] } = { ms: NaN, guests: [] };

  /** Catch up with the game. `still` is when nothing on the map moves, so that everybody has to be somewhere already. */
  follow(game: Game, still = false): void {
    const turn = turnOf(game.house), first = !this.turn, morning = turn !== this.turn, court = callers(game);
    this.homes = new Map(game.families.here.map(({ id }) => [id, homeOf(game, id)]));
    this.old = oldHands(game); this.colours = game.house.colours; this.foal = game.brings.foal?.horse.coat ?? null;
    this.snow = seasonOf(game.house.week) === 'snow';
    this.survey(game);
    if (morning) { this.turn = turn; this.dark = false; }
    const parts = new Map<FamilyId, Part>(game.families.here.map(({ id }) => [id, 'home']));
    for (const id of court) parts.set(id, 'court');
    // Somebody you have just turned away walks out. Whoever went while you weren't looking has gone.
    if (!morning) for (const { id, left } of game.families.gone) if (left === turn && this.walkers.some((w) => w.family === id)) parts.set(id, 'leaving');
    for (let i = this.walkers.length - 1; i >= 0; i--) if (!parts.has(this.walkers[i]!.family)) this.walkers.splice(i, 1);
    for (const id of this.trailers.keys()) if (!parts.has(id) || (morning && parts.get(id) === 'home')) this.trailers.delete(id);
    for (const id of FAMILY_IDS) {
      const part = parts.get(id);
      if (!part) continue;
      FAMILIES[id].souls.forEach((soul, n) => {
        let w = this.walkers.find((o) => o.family === id && o.n === n);
        const fresh = !w, was = w?.part;
        if (!w) this.walkers.push(w = { family: id, n, soul, part, gx: 0, gy: 0, right: true, inside: false, way: [], gait: 'walk', act: 'idle', left: 0, goingIn: false, did: turn * 7 + n * 3 });
        w.part = part;
        if (part === 'home') {
          if (fresh || morning) { this.wake(w); if (first || still) this.settleIn(w); } else if (was !== 'home') { w.way = []; w.left = 300 * n; }
        } else if (part === 'court') {
          const lives = this.homes.has(id);
          if (fresh) Object.assign(w, lives ? this.doorOf(id) : middle(WEST));
          if (fresh || was !== 'court') { w.inside = false; this.walkTo(w, this.waitingSpot(court.indexOf(id), n), WAIT); w.act = 'idle'; w.left = Infinity; w.goingIn = false; if (fresh && !lives) w.gx -= n * 0.55; if (first || still) this.arrive(w); }
        } else if (was !== 'leaving') { w.inside = false; w.goingIn = false; this.walkTo(w, middle(SOUTH), SOUTH); w.left = Infinity; if (still) w.way = []; }
      });
      if (part !== 'home' && !this.trailers.has(id) && !this.homes.has(id)) { const head = this.walkers.find((w) => w.family === id && w.n === 0)!; this.trailers.set(id, [1, 2].map((k) => ({ gx: head.gx - k * 1.1, gy: head.gy, right: true, moving: false }))); }
    }
    this.shown.ms = NaN;
  }

  /** `ms` of the village's time, and how much of its day has gone. */
  step(ms: number, week: number, part: number): void {
    const dark = duskAt(week, part) > HOME_TIME;
    if (dark && !this.dark) for (const w of this.walkers) if (w.part === 'home' && !w.inside) this.goHome(w);
    this.dark = dark;
    for (let i = this.walkers.length - 1; i >= 0; i--) {
      const w = this.walkers[i]!;
      let time = ms;
      if (w.way.length) time = this.walk(w, ms);
      if (w.way.length || time <= 0) continue;
      if (w.goingIn) { w.inside = true; w.goingIn = false; w.left = 1500 + this.dice(w, 1) * 4000; }
      if (w.part === 'leaving') { this.walkers.splice(i, 1); if (!this.walkers.some((o) => o.family === w.family)) this.trailers.delete(w.family); continue; }
      if ((w.left -= time) > 0 || w.part === 'court') continue;
      if (w.inside && dark) { w.left = 1000; continue; }
      if (dark) this.goHome(w); else this.next(w);
    }
    for (const [id, all] of this.trailers) {
      const them = this.walkers.filter((w) => w.family === id); let before: At | undefined = them[them.length - 1];
      for (const t of all) { if (before) this.trail(t, before, ms); before = t; }
    }
  }

  /** Everybody and every animal, as they are at this moment. */
  guests(ms: number): readonly Guest[] {
    if (ms === this.shown.ms) return this.shown.guests;
    paintSome();
    const out: Guest[] = [];
    this.walkers.forEach((w, i) => {
      if (w.inside) return;
      const act = w.way.length ? w.gait : w.act, { frames, ms: each } = VILLAGER_CLIPS[act], image = pictureOf(w, act, Math.floor((ms + i * 271) / each) % frames);
      if (image) out.push({ id: `${w.family}/${w.n}`, gx: w.gx, gy: w.gy, right: w.right, image, react: (act, frame) => pictureOf(w, act, frame), shadow: w.soul.look.kid ? 4 : 6, soul: { family: w.family, n: w.n }, ...(w.part === 'court' && !w.n && !w.way.length ? { calls: true } : {}) });
    });
    for (const [id, [cart, pet]] of this.trailers) {
      out.push({ id: `${id}/cart`, ...cart!, image: once(`cart/${cart!.moving ? Math.floor(ms / 110) % CART_FRAMES : 0}`, () => cartloadArt(cart!.moving ? Math.floor(ms / 110) % CART_FRAMES : 0)), shadow: 14, mute: true });
      const image = beast(FAMILIES[id].home.yard, 0, ms, pet!.moving);
      if (image) out.push({ id: `${id}/pet`, ...pet!, image, mute: true });
    }
    for (const [id, plot] of this.homes) if (plot) out.push(...this.beasts(id, plot, ms));
    const { foal } = this, bess = this.homes.get('harrow');
    if (foal && bess) { const r = roam(ms + 900, 77, 0.9, 2600), f = r.dashing ? Math.floor(ms / 70) % 8 : frameAt('idle', ms); out.push({ id: 'harrow/foal', gx: PLOTS[bess].gx + 2.6 + r.dx * 0.6, gy: PLOTS[bess].gy + 2.9 + r.dy * 0.4, right: r.right, image: once(`foal/${foal}/${r.dashing}/${f}`, () => reduce(standing(horseFrame(foal, r.dashing ? 'walk' : 'idle', f), 'mounted'), 2)), shadow: 6, mute: true }); }
    this.old.forEach((o, i) => out.push(this.teacher(o, i, ms)));
    this.shown = { ms, guests: out };
    return out;
  }

  // ── What next ────────────────────────────────────────────────────────────

  private dice(w: Walker, k: number): number { return noise2(w.did * 5 + k, FAMILY_IDS.indexOf(w.family) * 11 + w.n, 521); }
  private doorOf(id: FamilyId): At { const plot = this.homes.get(id); return plot ? { gx: PLOTS[plot].gx + 0.8, gy: PLOTS[plot].gy + 2.3 } : { gx: BARN.gx + 1.1, gy: BARN.gy + 2.35 }; }
  private wake(w: Walker): void { Object.assign(w, this.doorOf(w.family), { inside: true, way: [], goingIn: false, left: 300 + this.dice(w, 9) * 5000 }); }
  /** Skip the walk: they were already there when you looked. */
  private arrive(w: Walker): void { const end = w.way[w.way.length - 1]; if (end) { w.gx = end.gx; w.gy = end.gy; } w.way = []; }
  private settleIn(w: Walker): void { w.inside = false; this.next(w); this.arrive(w); w.left *= this.dice(w, 8); }
  private waitingSpot(place: number, n: number): At { return { gx: WAIT.x + 0.7 - n * 0.52 - place * 2.4, gy: WAIT.y + 0.62 + (n % 2) * 0.2 }; }

  private goHome(w: Walker): void { const door = this.doorOf(w.family); this.walkTo(w, door, cellOf(door)); w.goingIn = true; w.gait = 'walk'; w.act = 'idle'; w.left = 0; }

  private next(w: Walker): void {
    w.did++; w.inside = false; w.goingIn = false; w.gait = 'walk';
    const roll = this.dice(w, 0), { works, look } = w.soul, plot = this.homes.get(w.family) ?? null, { friend } = FAMILIES[w.family], away = works === 'sell' ? 0.45 : 0.24;
    const visits = friend && this.homes.get(friend);
    if (visits && roll < 0.1) { const { path } = HOMESTEADS[visits], c = path[path.length - 1 - (w.n % Math.min(3, path.length))]!; this.walkTo(w, this.beside(c, w), c); w.act = w.n % 2 ? 'idle' : 'sit'; w.left = 5000; return; }
    if (roll < away) {
      const places = (works === 'play' || works === 'drill' ? FUN : ERRANDS).flatMap((id) => this.doors.get(id) ?? []), all = places.length ? places : SIGHTS, c = all[Math.floor(this.dice(w, 2) * all.length)]!;
      this.walkTo(w, this.beside(c, w), c); w.act = works === 'play' ? 'cheer' : 'idle'; w.left = 2500 + this.dice(w, 3) * 3500;
      if (!look.kid && !look.spear && !look.pack && this.dice(w, 4) < 0.6) w.gait = 'carry';
      return;
    }
    if (plot) this.workAt(w, plot);
    else if (this.homes.get('hobb') && this.dice(w, 6) < 0.75) this.workAt(w, 'hobb', true);
    // Round the barn door.
    else { const [, , c] = BARN.path; this.walkTo(w, { gx: c.x - this.dice(w, 1) * 1.6, gy: c.y + 0.2 + this.dice(w, 2) * 0.7 }, c); w.act = look.kid ? 'cheer' : roll > 0.7 ? 'sit' : 'idle'; w.left = 3500; }
  }

  /** Something useful to do on a plot. `helping` is on somebody else's. */
  private workAt(w: Walker, plot: PlotId, helping = false): void {
    const { gx, gy, w: wide, h } = PLOTS[plot], { works, look } = w.soul, at = (k: number): number => this.dice(w, k), trade = helping && works !== 'play' ? 'farm' : works;
    /** In front of the cottage, which is the back corner. */
    const open: At = { gx: gx + 0.6 + at(1) * (wide - 1.2), gy: gy + 2.45 + at(2) * (h - 3) }, yard: At = { gx: gx + 3.2 + (w.n % 2) * 0.55, gy: gy + 1.3 + (w.n % 3) * 0.12 };
    let to = open; w.act = 'idle'; w.left = 4000 + at(3) * 4500;
    if (!helping && this.building.has(w.family) && !look.kid) { to = [{ gx: gx + 1.6, gy: gy + 2.25 }, { gx: gx + 2.3, gy: gy + 1.1 }, { gx: gx + 0.5, gy: gy + 2.3 }][(w.n + w.did) % 3]!; w.act = 'hammer'; }
    else if (trade === 'farm') {
      const rows: At[] = [];
      for (let y = gy; y < gy + h; y++) for (let x = gx; x < gx + wide; x++) if (isTilled(x, y) && !isHome(plot, x, y) && !isTrodden(plot, x, y)) rows.push({ gx: x + 0.25 + at(4) * 0.5, gy: y + 0.25 + at(5) * 0.5 });
      if (rows.length) to = rows[Math.floor(at(1) * rows.length)]!;
      w.act = this.snow && at(6) < 0.6 ? 'idle' : 'hoe';
    } else if (trade === 'chop') w.act = 'hammer';
    else if (trade === 'smith') { to = yard; w.act = at(4) < 0.75 ? 'hammer' : 'idle'; }
    else if (trade === 'drill') w.act = look.spear ? 'spear' : 'cheer';
    else if (trade === 'sell') to = yard;
    else if (trade === 'potter') { const which = Math.floor(at(4) * 4); to = which === 0 ? yard : which === 1 ? { gx: gx + 1.65, gy: gy + 2.2 } : open; w.act = which === 1 ? 'hoe' : which === 2 ? 'sit' : 'idle'; if (which === 0) w.gait = 'carry'; }
    else if (trade === 'play') { w.act = at(4) < 0.4 ? 'cheer' : 'idle'; w.left = 500 + at(3) * 1400; }
    this.walkTo(w, to, nearest(HOMESTEADS[plot].path, to), plot);
    // Nobody hammers with their back to it.
    if (to === yard) w.right = false;
  }
  /** Beside the middle of a tile, so two people at one door don't stand in one place. */
  private beside(c: Cell, w: Walker): At { return { gx: c.x + 0.3 + this.dice(w, 5) * 0.45, gy: c.y + 0.3 + this.dice(w, 6) * 0.45 }; }

  // ── Getting there ────────────────────────────────────────────────────────

  private building: ReadonlySet<FamilyId> = new Set();
  /** Where anybody can walk: the lanes, the town's own streets and footpaths, and the way up to every door. */
  private survey(game: Game): void {
    const homes = homesIn(game), land = homes.map((h) => h.plot).join();
    this.building = new Set(homes.flatMap((h) => (h.building ? [h.family as FamilyId] : [])));
    if (this.town === game.village.buildings && this.land === land) return;
    this.town = game.village.buildings; this.land = land; this.routes = new Map();
    const plan = planOf(game.village), grid = new WalkGrid(VILLAGE_W, VILLAGE_H), taken = new Set<string>();
    for (const p of game.village.buildings) { const { w, h } = building(p.id); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) taken.add(`${p.gx + x},${p.gy + y}`); }
    VILLAGE_ROADS.forEach((row, y) => [...row].forEach((c, x) => grid.setBlocked(x, y, !plan.grid.isWalkable(x, y) && (!'-=#+'.includes(c) || taken.has(`${x},${y}`)))));
    for (const { x, y } of [...BARN.path, ...homes.flatMap((h) => HOMESTEADS[h.plot].path)]) grid.setBlocked(x, y, false);
    this.grid = grid;
    this.doors = new Map(game.village.buildings.flatMap((p): [BuildingId, Cell][] => { const d = plan.doors.get(p.uid); return d ? [[p.id, d]] : []; }));
  }
  private route(a: Cell, b: Cell): Cell[] {
    const key = `${a.x},${a.y}/${b.x},${b.y}`;
    let r = this.routes.get(key);
    if (!r) this.routes.set(key, r = findPath(this.grid, a, b));
    return r;
  }
  /** Send somebody to a point, by way of a tile people can walk on. `within` is the plot they may cut across, if they are on it already. */
  private walkTo(w: Walker, to: At, by: Cell, within?: PlotId): void {
    const here = cellOf(w), mine = plotAt(here.x, here.y), theirs = plotAt(Math.floor(to.gx), Math.floor(to.gy));
    /** Past the corner of the cottage, for whoever is behind it by the yard. */
    const corner = (id: PlotId | null, p: At): At[] => (id && p.gx > PLOTS[id].gx + 2 && p.gy < PLOTS[id].gy + 2.1 ? [{ gx: PLOTS[id].gx + 2.45, gy: PLOTS[id].gy + 2.45 }] : []);
    // In front of the cottage there is nothing to walk into.
    if (within && within === mine && w.gy >= PLOTS[within].gy + 2.1 && to.gy >= PLOTS[within].gy + 2.1) { w.way = [to]; return; }
    const from = this.grid.isWalkable(here.x, here.y) ? here : nearest(mine ? HOMESTEADS[mine].path : BARN.path, w);
    const tiles = [...(from === here ? [] : [from]), ...this.route(from, by)], dx = ((w.n % 3) - 1) * 0.16, dy = (((w.n + FAMILY_IDS.indexOf(w.family)) % 3) - 1) * 0.16;
    // Everybody keeps to their own side of the road. The last tile is only on the way to where they stand.
    w.way = [...corner(mine, w), ...tiles.slice(0, by.x === cellOf(to).x && by.y === cellOf(to).y ? -1 : undefined).map((c) => ({ gx: c.x + 0.5 + dx, gy: c.y + 0.5 + dy })), ...corner(theirs, to), to];
  }
  /** Returns the time left over once they are there. */
  private walk(w: Walker, ms: number): number {
    let left = ((w.part !== 'home' || (this.dark && !w.soul.look.kid) ? PACE.road : w.soul.look.kid ? PACE.kid : PACE.grown) * ms) / 1000;
    const pace = left / ms;
    while (w.way.length && left > 0) {
      const to = w.way[0]!, d = far(w, to), dx = to.gx - w.gx, dy = to.gy - w.gy;
      if (Math.abs(dx - dy) > 0.05) w.right = dx > dy;
      if (d <= left) { w.gx = to.gx; w.gy = to.gy; left -= d; w.way.shift(); } else { w.gx += (dx / d) * left; w.gy += (dy / d) * left; left = 0; }
    }
    return left / pace;
  }
  private trail(t: Trailer, after: At, ms: number): void {
    const d = far(t, after), pull = d - 0.95;
    t.moving = pull > 0.02;
    if (!t.moving) return;
    const k = Math.min(pull, (PACE.road * 1.4 * ms) / 1000) / d, dx = after.gx - t.gx, dy = after.gy - t.gy;
    t.gx += dx * k; t.gy += dy * k; if (Math.abs(dx - dy) > 0.1) t.right = dx > dy;
  }

  /** An old knight, by the pell in their own yard. */
  private teacher(o: OldHand, i: number, ms: number): Guest {
    const { gx, gy } = PLOTS[o.plot], f = frameAt('idle', ms + i * 700), house = o.from ?? this.colours;
    return { id: `${OLD}${o.id}`, gx: gx + 2.7, gy: gy + 1.9, right: true, image: once(`old/${o.id}/${house}/${f}`, () => standing(figureFrame(o.figure, { house, state: 'idle', frame: f, mode: 'foot' }), 'foot')), shadow: 6, soul: { family: `${OLD}${o.id}`, n: 0 } };
  }

  // ── Animals ──────────────────────────────────────────────────────────────

  private beasts(id: FamilyId, plot: PlotId, ms: number): Guest[] {
    const { yard } = FAMILIES[id].home, { gx, gy, w, h } = PLOTS[plot], many = yard === 'sheep' ? 5 : yard === 'ducks' ? 3 : yard === 'horses' ? 2 : groundOf(plot) === 'grazing' ? 2 : 0, seed = FAMILY_IDS.indexOf(id) * 7;
    return Array.from({ length: many }, (_, i): Guest => {
      const small = yard === 'ducks', r = roam(ms + i * 1700, seed + i, small ? 0.4 : 0.55, small ? 2300 : 5200 + i * 400), slot = (i + 0.5) / many;
      // Ducks keep to their pond. The rest spread out over the grass in front.
      const home = small ? { gx: gx + 3.5, gy: gy + 1.5 } : { gx: gx + 0.9 + slot * (w - 1.8), gy: gy + 3 + (i % 2) * Math.max(0, h - 4) };
      return { id: `${id}/beast${i}`, gx: Math.max(gx + 0.5, Math.min(gx + w - 0.5, home.gx + r.dx)), gy: Math.max(gy + (small ? 1.15 : 2.5), Math.min(gy + h - 0.45, home.gy + r.dy)), right: r.right, image: beast(yard, i, ms, r.dashing) ?? once('cow', cowArt), mute: true };
    });
  }
}

/** Whatever animal goes with that yard, or nothing. */
function beast(yard: string, i: number, ms: number, moving: boolean): HTMLCanvasElement | undefined {
  if (yard === 'sheep') { const down = !moving && Math.floor(ms / 900 + i * 1.3) % 4 !== 0; return once(`sheep/${down}`, () => sheepArt(down)); }
  if (yard === 'ducks') return once(`duck/${i % 2}`, () => duckArt(i % 2 === 0));
  if (yard === 'horses') { const coat = i ? 'grey' : 'bay', state = moving ? 'walk' : 'idle', f = moving ? Math.floor(ms / 85) % 8 : frameAt('idle', ms + i * 900); return once(`horse/${coat}/${state}/${f}`, () => standing(horseFrame(coat, state, f), 'mounted')); }
  return undefined;
}
