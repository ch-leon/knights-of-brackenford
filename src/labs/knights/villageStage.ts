// src/labs/knights/villageStage.ts — the working village on a canvas: pan, zoom, tap, place.
//
// Two canvases, one over the other: the town in art pixels, and words and faces at full sharpness.
// Buildings and knights are painted a few at a time between frames, so opening the tab or changing
// house never freezes the page; until a new colour is ready the old one stays up.
import {
  BARN, behind, BOUNDS, BRIDGE_UP, bridgeTile, isBridge, isRough, CROP_UP, cropTile, isHome, isTilled, isTrodden, plotAt, plotDecor, PLOT_IDS, PLOTS, tilledTile, TOWN, WATER_TILES, waterTile, building, BUILDING_IDS, buildingArt, BUNTING_PLACEMENTS, buntingArt, buntingOf, cornerOf, DECOR_PLACEMENTS, decorArt, dressed, drawOrder, figureOf, HOMESTEADS, duskAt, glowOf, groundTiles, LAMP_LIT, litColours, seasonOf, FLAG_FRAMES, flagArt, groundAt, groundEdges,
  lawnVariant, livery, SAIL_FRAMES, sailsArt, SIZES, SMOKE_FRAMES, smokeArt, frameCount, STAT_ICONS, STAT_IDS, VILLAGE_H, VILLAGE_W, worldToTile,
  type Arms, type BuildingId, type Drawn, type Figure, type Ground, type HouseId, type Livery, type Moving, type PlotId, type Season, type Someone, type StatId,
} from '../../art/knights';
import type { Side } from '../../art/grounds/tiles';
import { effectWords, footprint, gainWords, planOf, visitorsOf, type Cell, type Check, type Gains, type NewBonus, type Placed, type Village } from '../../knights/village';
import { noise2, type PixelBuffer } from '../../art/pixel';
import { gridToScreen } from '../../world/iso';
import { applyFit, loadImage, toCanvas, trimmed, type Fit } from './canvas';
import { personOf } from './folk';
import { Cast, outdoors, Sprites, type Actor } from './villageCast';
import { Critters, type Critter } from './villageCritters';
import { CROSSROADS, FEAR, Habits } from './villageHabits';
import { Homes, type Home } from './villageHomes';
import { workSize } from '../../art/knights/village/work';
import { drawWork, workAt, type Work } from './villageWork';
import { drawFalling, Dusk } from './villageYear';

/** Milliseconds of painting allowed per frame. */
const PAINT_BUDGET = 9;
/** How far a finger can wander and still count as a tap, in CSS pixels. */
const TAP_SLOP = 8;
const POP_MS = 1500;
/** How wide each strip of the view is, in art pixels. */
const STRIP = 48;
/** Between one line of a visit's results and the next. */
const POP_GAP = 260;
/** Words over cottages wait for each other, because they can all end up at one edge of the screen. */
const HOME_GAP = 1100;
/** What the notice on the right covers, in CSS pixels. */
const NOTICE = 225;
const INK = '#2a1d2b', GOLD = '#ffe07a', FONT = '"Jersey 10", "Inter", sans-serif';

interface Still extends Drawn {
  image: HTMLCanvasElement;
  /** For buildings: which one, its solid pixels for tapping, and what moves on it. */
  uid?: number; art?: PixelBuffer; moving?: Moving[];
  /** For a cottage or its yard: whose. */
  family?: string;
  /** What shines after dark, and for a lamp, the foot of it, where its light falls. */
  glow?: HTMLCanvasElement | null; lamp?: { x: number; y: number };
  /** Bunting flutters: its pictures, in turn. */
  flutter?: HTMLCanvasElement[];
}
interface Picture { image: HTMLCanvasElement; glow: HTMLCanvasElement | null; art: PixelBuffer; x: number; y: number; moving: Moving[] }
interface Pop { x: number; y: number; text: string; colour: string; stat?: StatId; age: number; /** Over a cottage, so it stays on the screen. */ home?: true }

export type Pick = { kind: 'building'; uid: number } | { kind: 'knight'; id: string } | { kind: 'guest'; id: string } | { kind: 'plot'; id: PlotId } | { kind: 'family'; id: string; /** Which of them, if it wasn't their cottage. */ soul?: number };
/** Plots somebody has cleared, and whose colours fly over each. The rest are wild. */
export type Cleared = Readonly<Partial<Record<PlotId, HouseId>>>;
/** Somebody who isn't a knight, standing about. */
type Response = { act: 'idle' | 'cheer' | 'wince'; frame: number; right: boolean };
export interface Guest extends Critter { id: string; react?(act: Response['act'], frame: number): HTMLCanvasElement | undefined; /** Wants to be noticed: an arrow hangs over them. */ calls?: boolean; /** One of a family, and which. */ soul?: { family: string; n: number }; /** Taps go through. */ mute?: boolean }
/** A building being placed or moved: where it would go and what that would mean. */
export interface Ghost { id: BuildingId; gx: number; gy: number; moving?: number; check: Check; bonuses: readonly NewBonus[]; open: readonly Cell[] }

/** Whoever is in the village for show: a procession, a goose. The rules don't know about them, and taps go through. */
export interface Company {
  critters: readonly Critter[];
  /** Residents to leave out, because they are in the procession just now. */
  away: ReadonlySet<string>;
  /** A visitor passing on the road. Turn only the picture, never the resident. */
  notice?(gx: number, gy: number): Response | null;
  /** Painted over the village, given the view's corner in world pixels. */
  over?(ctx: CanvasRenderingContext2D, corner: { x: number; y: number }): void;
}
/** The keep at the top and the crossroads in the middle. */
const HOME = gridToScreen(TOWN.gx, TOWN.gy);
const NOBODY: Company = { critters: [], away: new Set() };

/** Which building's painted pixels are under a world point, front first. */
export function pickBuilding(stills: readonly { left: number; top: number; art?: PixelBuffer; uid?: number }[], x: number, y: number): number | null {
  for (let i = stills.length - 1; i >= 0; i--) {
    const s = stills[i];
    if (s.art && s.uid !== undefined && s.art.get(Math.floor(x - s.left), Math.floor(y - s.top)).alpha > 0) return s.uid;
  }
  return null;
}

/** Keep the view over the village, or centred when the whole width fits. `covered` is how much of the right a panel hides. */
export function clampView(x: number, y: number, viewW: number, viewH: number, covered = 0): { x: number; y: number } {
  const clamp = (v: number, lo: number, hi: number): number => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
  const left = -BOUNDS.originX, m = 24;
  // The map is a diamond, so its corners are nothing but grass. What is in the middle of the clear part of the view stays on the land.
  if (viewW < BOUNDS.w && viewH < BOUNDS.h) {
    const t = worldToTile(x - covered / 2, y), on = gridToScreen(clamp(t.gx, 0, VILLAGE_W), clamp(t.gy, 0, VILLAGE_H));
    x = on.x + covered / 2; y = on.y;
  }
  return { x: clamp(x, left + viewW / 2 - m, left + BOUNDS.w - viewW / 2 + covered + m), y: clamp(y, viewH / 2 - 90, BOUNDS.h - viewH / 2 + 90) };
}

/** How far a pop-up has floated, in CSS pixels. */
const riseAt = (age: number): number => 34 * (1 - (1 - Math.max(0, age) / POP_MS) ** 3);

/** One tile's diamond as a stamp, so a tint lines up with the pixels of the ground. */
function diamond(colour: string, alpha: number, rim = 0): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 64; c.height = 32;
  const g = c.getContext('2d')!; g.fillStyle = colour;
  for (let y = 0; y < 32; y++) {
    const half = y < 16 ? 2 * (y + 1) : 2 * (32 - y);
    g.globalAlpha = alpha; g.fillRect(32 - half, y, half * 2, 1);
    if (rim) { g.globalAlpha = rim; g.fillRect(32 - half, y, 2, 1); g.fillRect(30 + half, y, 2, 1); }
  }
  return c;
}

export class VillageStage {
  selected: Pick | null = null;
  ghost: Ghost | null = null;
  onTap: (hit: { pick: Pick | null; tile: Cell }) => void = () => {};
  /** Who else is about, asked every frame with the village's time. */
  guests: (ms: number) => readonly Guest[] = () => [];
  onDragGhost: (gx: number, gy: number) => void = () => {};
  /** Asked once a frame, with the village's time. */
  company: (ms: number) => Company = () => NOBODY;
  readonly cast = new Cast();
  private away = NOBODY.away;
  private readonly motion = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  private readonly habits: Habits;
  private readonly critters = new Critters();
  private fit: Fit = { zoom: 2, w: 1, h: 1, cssW: 1, cssH: 1 };
  private box = { w: 1, h: 1, dpr: 1 };
  /** World pixel in the middle of the view, and where it is gliding to. */
  private at = { x: HOME.x, y: HOME.y + 200 };
  private glide: { x: number; y: number } | null = null;
  /** CSS pixels of the right-hand side under a panel. */
  private covered = 0;
  private zoomStep = 0;
  private ground: HTMLCanvasElement | null = null;
  private surround: HTMLCanvasElement | null = null;
  private tiles: { grass: HTMLCanvasElement[]; dirt: HTMLCanvasElement; path: HTMLCanvasElement; tilled: HTMLCanvasElement; crops: HTMLCanvasElement[]; water: HTMLCanvasElement[]; bridge: HTMLCanvasElement; curb: Map<Side, HTMLCanvasElement>; fringe: Map<Side, HTMLCanvasElement> } | null = null;
  private readonly pictures = new Map<string, Picture>();
  private readonly outlines = new Map<string, HTMLCanvasElement>();
  private readonly small = new Map<string, { image: HTMLCanvasElement; glow: HTMLCanvasElement | null; x: number; y: number }>();
  /** Which house and season each building was last painted for. */
  private readonly shown = new Map<BuildingId, string>();
  private readonly sprites: Sprites;
  private readonly homes = new Homes();
  private readonly icons = new Map<StatId, HTMLImageElement>();
  private readonly stamps = { open: diamond('#c8ff9a', 0.3, 0.2), good: diamond('#7dff6a', 0.2), bad: diamond('#ff4a3d', 0.42), friend: diamond('#ffd84f', 0.32) };
  private stills: Still[] = [];
  /** Which of them are in view this frame, back to front. */
  private near: number[] = [];
  /** The same, by which strip of the view they cross, so that nobody is compared with a house on the other side of town. */
  private strips: number[][] = [];
  private arranged: readonly Placed[] | null = null;
  /** Tiles with a building or a footpath on them. */
  private taken: ReadonlySet<string> = new Set();
  /** Tiles with a building on them. */
  private built: ReadonlySet<string> = new Set();
  private house: HouseId;
  private colours: Livery;
  /** The colours and the banner by name. */
  private worn = '';
  private cleared: Cleared = {};
  private week = 5;
  private season: Season = 'summer';
  private part = 0.4;
  private readonly dusk = new Dusk();
  private readonly strings = new Map<string, { frames: HTMLCanvasElement[]; x: number; y: number }>();
  private queue: BuildingId[] = [];
  private overlays: { flag: HTMLCanvasElement[]; smoke: HTMLCanvasElement[]; sails: HTMLCanvasElement[] } | null = null;
  private pops: Pop[] = [];
  private readonly pointers = new Map<number, { x: number; y: number }>();
  private moved = 0;
  private pinch = 0;
  /** Set while a finger that landed on the ghost is carrying it: tiles from the finger to its corner. */
  private carry: { gx: number; gy: number } | null = null;
  private lastMs = 0;
  private lastReal = 0;

  /** `who` says what each resident looks like. */
  constructor(readonly canvas: HTMLCanvasElement, readonly words: HTMLCanvasElement, house: HouseId, private village: Village, private readonly who: (id: string) => Someone | undefined = personOf) {
    this.house = house; this.colours = livery(house); this.sprites = new Sprites(house, who); this.habits = new Habits((id) => this.figure(id)?.traits ?? []);
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    for (const end of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(end, (e) => this.up(e, end === 'pointerup'));
    for (const s of STAT_IDS) void loadImage(STAT_ICONS[s]).then((img) => { if (img) this.icons.set(s, img); });
    // A canvas doesn't wait for a font, so ask for it before the first pop-up.
    void document.fonts?.load(`20px ${FONT}`);
  }

  private figure(id: string): Figure | undefined { const w = this.who(id); return w && figureOf(w); }

  /** The same village a moment later. */
  follow(v: Village): void { this.village = v; }
  setVillage(v: Village): void { this.village = v; this.arranged = null; this.pops = []; this.habits.forget(); this.selected = null; this.ghost = null; }

  /** A house's colours, and its banner if it has one. */
  setHouse(house: HouseId, arms: Arms | null = null): void {
    const { pattern, badge } = arms ?? {}, worn = `${house}/${pattern}/${badge}`;
    if (worn === this.worn && this.shown.size) return;
    this.house = house; this.worn = worn; this.colours = badge ? { ...dressed(house, pattern), badge } : livery(house); this.overlays = null; this.small.clear(); this.strings.clear(); this.outlines.clear(); this.sprites.setHouse(house);
    this.repaint();
  }

  /** The week of the season, 1 to 12: it picks blossom, summer, harvest or snow, and how much bunting is up. */
  setWeek(week: number): void {
    if (week === this.week) return;
    const season = seasonOf(week), turned = season !== this.season;
    this.week = week; this.season = season; this.arranged = null;
    if (turned) { this.homes.set(this.homeList, season); this.tiles = null; this.small.clear(); this.repaint(); }
  }
  /** Clear these plots, and let the others grow over. */
  setLand(cleared: Cleared): void {
    if (PLOT_IDS.every((id) => cleared[id] === this.cleared[id])) return;
    this.cleared = cleared; this.arranged = null;
  }
  /** Who lives on the plots, or null for nobody and no barn. */
  setHomes(list: readonly Home[] | null): void { this.homeList = list; if (this.homes.set(list, this.season)) this.arranged = null; }
  private homeList: readonly Home[] | null = null;
  /** How much of the day has gone, 0 to 1. Dusk falls near the end of it, sooner in winter. */
  setTime(part: number): void { this.part = part; }

  private get look(): string { return `${this.worn}/${this.season}`; }
  private repaint(): void {
    // What is on screen first: the keep, then the rest in order.
    this.queue = BUILDING_IDS.filter((id) => this.shown.get(id) !== this.look);
  }

  /** A building's picture for a button, or null until it is painted. */
  portrait(id: BuildingId): HTMLCanvasElement | null { return this.pictures.get(`${id}/${this.shown.get(id)}`)?.image ?? null; }

  // ── The camera ───────────────────────────────────────────────────────────
  resize(boxW: number, boxH: number, dpr: number): void { this.box = { w: boxW, h: boxH, dpr }; this.refit(); }
  /** Zoom steps are whole device pixels per art pixel. Returns whether it changed. */
  zoom(by: 1 | -1): boolean {
    const before = this.fit.zoom; this.zoomStep += by; this.refit();
    // Don't bank steps past either end.
    if (this.fit.zoom === before) this.zoomStep -= by;
    return this.fit.zoom !== before;
  }
  /** Back to the start: the keep at the top, the crossroads in the middle. */
  home(): void { this.zoomStep = 0; this.refit(); this.at = this.clamped({ x: HOME.x + 100, y: HOME.y + 215 }); this.glide = null; }
  /** How much of the right-hand side a panel covers, in CSS pixels. */
  cover(css: number): void { if (css !== this.covered) { this.covered = css; this.glide = this.clamped(this.glide ?? this.at); } }
  /** Bring a tile into the clear part of the view if it is outside it. */
  reveal(gx: number, gy: number): void {
    const p = gridToScreen(gx, gy), { w, h } = this.fit, k = this.box.dpr / this.fit.zoom, side = 90, right = w / 2 - this.covered * k - side;
    const x = Math.min(Math.max(this.at.x, p.x - right), p.x + w / 2 - side), y = Math.min(Math.max(this.at.y, p.y - h / 2 + 100), p.y + h / 2 - 110);
    if (x !== this.at.x || y !== this.at.y) this.glide = this.clamped({ x, y });
  }
  /** Whether a spot is in the view, or will be when it stops gliding. */
  sees(gx: number, gy: number): boolean { const p = gridToScreen(gx, gy), at = this.glide ?? this.at; return Math.abs(p.x - at.x) < this.fit.w / 2 + 20 && Math.abs(p.y - at.y) < this.fit.h / 2 + 40; }
  /** Paint these soon, so nobody has to wait for them. */
  expect(id: string, mode: Actor['mode'], states: readonly Actor['state'][]): void { for (const state of states) for (let frame = 0; frame < frameCount(state); frame++) this.sprites.get({ id, mode, state, frame }); }
  /** The tile in the middle of the clear part of the view. */
  centreTile(): Cell { const t = worldToTile(this.at.x - (this.covered * this.box.dpr) / this.fit.zoom / 2, this.at.y); return { x: t.gx, y: t.gy }; }

  private middleOf(p: { id: BuildingId; gx: number; gy: number }): { x: number; y: number } { const { w, h } = building(p.id); return gridToScreen(p.gx + w / 2, p.gy + h / 2); }
  private refit(): void {
    // One art pixel to a CSS pixel: the knights are big enough to watch, and a step out shows the whole town.
    const { w, h, dpr } = this.box, usual = Math.max(1, Math.round(dpr));
    const zoom = Math.max(1, Math.min(Math.ceil(dpr * 2), usual + this.zoomStep));
    const pw = Math.max(1, Math.floor((w * dpr) / zoom)), ph = Math.max(1, Math.floor((h * dpr) / zoom));
    this.fit = { zoom, w: pw, h: ph, cssW: (pw * zoom) / dpr, cssH: (ph * zoom) / dpr };
    applyFit(this.canvas, this.fit); applyFit(this.words, { ...this.fit, w: pw * zoom, h: ph * zoom });
    this.at = this.clamped(this.at); this.glide = null;
  }
  private clamped(at: { x: number; y: number }): { x: number; y: number } { return clampView(at.x, at.y, this.fit.w, this.fit.h, (this.covered * this.box.dpr) / this.fit.zoom); }
  private corner(): { x: number; y: number } { return { x: Math.round(this.at.x - this.fit.w / 2), y: Math.round(this.at.y - this.fit.h / 2) }; }
  private worldAt(e: PointerEvent): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect(), k = this.box.dpr / this.fit.zoom, o = this.corner();
    return { x: o.x + (e.clientX - r.left) * k, y: o.y + (e.clientY - r.top) * k };
  }

  // ── Touch ────────────────────────────────────────────────────────────────
  private down(e: PointerEvent): void {
    if (this.pointers.size === 0) this.moved = 0;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.canvas.setPointerCapture?.(e.pointerId);
    this.glide = null;
    if (this.pointers.size === 2) { this.pinch = this.spread(); this.moved = Infinity; this.carry = null; return; }
    if (this.ghost) {
      const w = this.worldAt(e), t = worldToTile(w.x, w.y), g = this.ghost, b = building(g.id);
      if (t.gx >= g.gx && t.gy >= g.gy && t.gx < g.gx + b.w && t.gy < g.gy + b.h) this.carry = { gx: g.gx - t.gx, gy: g.gy - t.gy };
    }
  }
  private spread(): number { const [a, b] = [...this.pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }
  private move(e: PointerEvent): void {
    const from = this.pointers.get(e.pointerId);
    if (!from) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    from.x = e.clientX; from.y = e.clientY;
    if (this.pointers.size === 2) {
      const now = this.spread();
      if (now > this.pinch * 1.25) { this.zoom(1); this.pinch = now; } else if (now < this.pinch * 0.8) { this.zoom(-1); this.pinch = now; }
      return;
    }
    this.moved += Math.hypot(dx, dy);
    if (this.moved < TAP_SLOP) return;
    if (this.carry && this.ghost) {
      const w = this.worldAt(e), t = worldToTile(w.x, w.y), gx = Math.round(t.gx + this.carry.gx), gy = Math.round(t.gy + this.carry.gy);
      if (gx !== this.ghost.gx || gy !== this.ghost.gy) this.onDragGhost(gx, gy);
      return;
    }
    // The ground stays under the finger.
    const k = this.box.dpr / this.fit.zoom;
    this.at = this.clamped({ x: this.at.x - dx * k, y: this.at.y - dy * k });
  }
  private up(e: PointerEvent, tap: boolean): void {
    if (!this.pointers.delete(e.pointerId) || this.pointers.size) return;
    this.carry = null;
    if (!tap || this.moved >= TAP_SLOP) return;
    const w = this.worldAt(e), t = worldToTile(w.x, w.y);
    this.onTap({ pick: this.pickAt(w.x, w.y), tile: { x: t.gx, y: t.gy } });
  }
  /** A knight if the finger is on or close to one, or the building there. */
  private pickAt(x: number, y: number): Pick | null {
    const reach = (16 * this.box.dpr) / this.fit.zoom;
    let best: Actor | null = null, least = reach;
    for (const a of this.cast.actors) {
      if (a.indoors || this.away.has(a.id)) continue;
      const p = gridToScreen(a.gx, a.gy), d = Math.hypot(p.x - x, p.y - 12 - y);
      if (d < least) { best = a; least = d; }
    }
    if (best) return { kind: 'knight', id: best.id };
    let guest: Guest | null = null; least = reach;
    for (const a of this.guests(this.lastMs)) {
      if (a.mute) continue;
      const p = gridToScreen(a.gx, a.gy), d = Math.hypot(p.x - x, p.y - Math.min(14, a.image.height / 2) - y);
      if (d < least) { guest = a; least = d; }
    }
    if (guest) return guest.soul && !guest.calls ? { kind: 'family', id: guest.soul.family, soul: guest.soul.n } : { kind: 'guest', id: guest.id };
    const uid = pickBuilding(this.stills, x, y);
    if (uid !== null) return { kind: 'building', uid };
    for (const s of this.stills) if (s.family && s.art!.get(Math.floor(x - s.left), Math.floor(y - s.top)).alpha > 0) return { kind: 'family', id: s.family };
    const t = worldToTile(x, y), plot = plotAt(Math.floor(t.gx), Math.floor(t.gy));
    return plot && { kind: 'plot', id: plot };
  }

  // ── Painting ─────────────────────────────────────────────────────────────
  private paintGround(): void {
    if (!this.tiles) {
      const t = groundTiles(this.season), edges = (all: Map<Side, PixelBuffer>): Map<Side, HTMLCanvasElement> => new Map([...all].map(([s, b]) => [s, toCanvas(b)]));
      this.tiles = { grass: t.grass.map(toCanvas), dirt: toCanvas(t.dirt), path: toCanvas(t.path), tilled: toCanvas(tilledTile(this.season)), crops: [0, 1].map((v) => toCanvas(cropTile(this.season, v))), water: Array.from({ length: WATER_TILES }, (_, n) => toCanvas(waterTile(n, this.season))), bridge: toCanvas(bridgeTile(this.season)), curb: edges(t.curb), fringe: edges(t.fringe) };
      this.surround = toCanvas(t.surround);
    }
    const { grass, dirt, path, tilled, crops, water, bridge, curb, fringe } = this.tiles, c = this.ground ?? document.createElement('canvas');
    c.width = BOUNDS.w; c.height = BOUNDS.h;
    const ctx = c.getContext('2d')!, trodden = new Set([...planOf(this.village).footpaths, ...(this.homes.any ? BARN.path : [])].map((f) => `${f.x},${f.y}`));
    for (const id of PLOT_IDS) if (this.cleared[id] && this.homes.isLived(id)) for (const { x, y } of HOMESTEADS[id].path) trodden.add(`${x},${y}`);
    const kindAt = (gx: number, gy: number): Ground => (trodden.has(`${gx},${gy}`) ? 'dirt' : groundAt(gx, gy));
    for (let gy = 0; gy < VILLAGE_H; gy++) for (let gx = 0; gx < VILLAGE_W; gx++) {
      const p = cornerOf({ gx, gy }), x = p.x + BOUNDS.originX - 32, kind = kindAt(gx, gy);
      const plot = plotAt(gx, gy), mine = plot !== null && this.cleared[plot] !== undefined;
      const lived = plot !== null && mine && this.homes.isLived(plot);
      // Barley stands up out of its tile, over the back of the one behind.
      if (mine && isTilled(gx, gy) && !(lived && (isHome(plot, gx, gy) || isTrodden(plot, gx, gy)))) { if (lived) ctx.drawImage(crops[noise2(gx, gy, 463) < 0.45 ? 1 : 0]!, x, p.y - CROP_UP); else ctx.drawImage(tilled, x, p.y); continue; }
      if (!mine && isRough(gx, gy)) continue;
      if (isBridge(gx, gy)) { ctx.drawImage(water[gx % WATER_TILES]!, x, p.y); ctx.drawImage(bridge, x, p.y - BRIDGE_UP / 2); continue; }
      ctx.drawImage(kind === 'water' ? water[Math.floor(noise2(gx, gy, 412) * WATER_TILES)]! : kind === 'dirt' ? dirt : kind === 'cobble' ? path : grass[lawnVariant(gx, gy)], x, p.y);
      for (const s of groundEdges(gx, gy, kindAt)) ctx.drawImage((kind === 'cobble' ? curb : fringe).get(s)!, x, p.y);
    }
    this.ground = c;
  }

  /** Do a slice of whatever painting is waiting. Returns true if the picture changed. */
  prepare(): boolean {
    const until = performance.now() + PAINT_BUDGET;
    if (!this.ground) { this.paintGround(); if (!this.shown.size) this.queue = [...BUILDING_IDS]; return true; }
    if (!this.queue.length) {
      if (this.arranged !== this.village.buildings) { this.paintGround(); this.arrange(); return true; }
      if (this.homes.paint(until)) { this.arrange(); return true; }
      return this.sprites.paint(until);
    }
    do {
      const id = this.queue.shift()!, key = `${id}/${this.look}`;
      if (!this.pictures.has(key)) {
        const { buf, x, y, moving } = buildingArt(id, this.colours, this.season), glow = glowOf(buf, litColours(id, this.colours));
        this.pictures.set(key, { image: toCanvas(buf), glow: glow && toCanvas(glow), art: buf, x, y, moving });
      }
      this.shown.set(id, this.look);
    } while (this.queue.length && performance.now() < until);
    // Keep only what is on screen.
    if (!this.queue.length) for (const k of this.pictures.keys()) if (!k.endsWith(`/${this.look}`)) this.pictures.delete(k);
    if (this.arranged !== this.village.buildings) this.paintGround();
    this.arrange();
    return true;
  }

  private arrange(): void {
    const c = this.colours, stills: Still[] = [], v = this.village, busy = new Set<string>();
    for (const p of v.buildings) {
      for (const t of footprint(p)) busy.add(`${t.x},${t.y}`);
      const pic = this.pictureOf(p.id), { w, h } = building(p.id);
      if (!pic) continue;
      const o = cornerOf(p), left = o.x - pic.x, top = o.y - pic.y;
      stills.push({ gx: p.gx, gy: p.gy, w, h, left, top, right: left + pic.art.w, bottom: top + pic.art.h, image: pic.image, glow: pic.glow, art: pic.art, moving: pic.moving, uid: p.uid });
    }
    this.built = new Set(busy);
    for (const s of this.homes.stills) stills.push(s);
    if (this.homes.any) { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) busy.add(`${BARN.gx + x},${BARN.gy + y}`); for (const f of BARN.path) busy.add(`${f.x},${f.y}`); }
    for (const f of planOf(v).footpaths) busy.add(`${f.x},${f.y}`);
    const { cleared } = this, isCleared = (gx: number, gy: number): boolean => { const id = plotAt(Math.floor(gx), Math.floor(gy)); return id !== null && cleared[id] !== undefined; };
    // Building over a tree clears it; take the building away and it is back. The same goes for land.
    const wild = DECOR_PLACEMENTS.filter((d) => !busy.has(`${Math.floor(d.gx)},${Math.floor(d.gy)}`) && !isCleared(d.gx, d.gy)).map((d) => ({ ...d, of: this.house }));
    for (const d of [...wild, ...PLOT_IDS.flatMap((id) => { const of = cleared[id]; return of ? plotDecor(id, this.homes.isLived(id)).map((p) => ({ ...p, of })) : []; })]) {
      const key = `${d.id}/${d.variant}/${d.of}`;
      let pic = this.small.get(key);
      if (!pic) {
        const { buf, x, y } = trimmed(decorArt(d.id, d.of === this.house ? c : livery(d.of), d.variant, this.season).buf), glow = d.id === 'lamp' ? glowOf(buf, LAMP_LIT) : null;
        this.small.set(key, pic = { image: toCanvas(buf), glow: glow && toCanvas(glow), x, y });
      }
      const o = gridToScreen(d.gx, d.gy), left = o.x - 32 + pic.x, top = o.y - 64 + pic.y, { image, glow } = pic;
      stills.push({ gx: d.gx, gy: d.gy, w: 0, h: 0, left, top, right: left + image.width, bottom: top + image.height, image, glow, ...(d.id === 'lamp' ? { lamp: { x: 32 - pic.x, y: 64 - pic.y } } : {}) });
    }
    for (const b of BUNTING_PLACEMENTS) {
      if (b.stage > buntingOf(this.week)) continue;
      const key = `${b.along}/${b.tiles}`;
      let art = this.strings.get(key);
      if (!art) {
        const all = Array.from({ length: FLAG_FRAMES }, (_, f) => buntingArt(c, b.along, b.tiles, f));
        this.strings.set(key, art = { frames: all.map((a) => toCanvas(a.buf)), x: all[0].x, y: all[0].y });
      }
      const o = gridToScreen(b.gx, b.gy), left = Math.round(o.x) - art.x, top = Math.round(o.y) - art.y, [image] = art.frames;
      stills.push({ gx: b.gx, gy: b.gy, w: b.along === 'x' ? b.tiles : 0, h: b.along === 'y' ? b.tiles : 0, left, top, right: left + image.width, bottom: top + image.height, image, flutter: art.frames });
    }
    this.stills = drawOrder(stills); this.arranged = v.buildings; this.taken = busy; this.outlines.clear();
  }
  private pictureOf(id: BuildingId): Picture | undefined { return this.pictures.get(`${id}/${this.shown.get(id)}`); }

  // ── Drawing ──────────────────────────────────────────────────────────────
  /** `ms` is the village's own time, which stops when it is paused; `real` is the clock on the wall. */
  draw(ms: number, real: number): void {
    const ctx = this.canvas.getContext('2d');
    if (!ctx || !this.ground || !this.surround) return;
    const past = Math.min(100, Math.max(0, real - this.lastReal)); this.lastReal = real;
    if (this.glide) {
      const k = 1 - Math.exp(-past / 80), dx = this.glide.x - this.at.x, dy = this.glide.y - this.at.y;
      if (Math.hypot(dx, dy) < 1) { this.at = this.glide; this.glide = null; } else this.at = { x: this.at.x + dx * k, y: this.at.y + dy * k };
    }
    const gone = Math.max(0, ms - this.lastMs); this.lastMs = ms;
    const shown = this.company(ms), { habits, cast: { actors } } = this, loose = [...shown.critters];
    this.away = shown.away;
    if (!loose.some((k) => k.goose) && habits.wantsGoose(actors)) {
      const at = CROSSROADS, near = actors.some((a) => !a.indoors && habits.has(a.id, 'geese') && Math.hypot(a.gx - at.gx, a.gy - at.gy) < FEAR);
      loose.push(this.critters.goose(at, ms, near));
    }
    habits.begin({ ms, dt: gone, geese: loose.filter((k) => k.goose), clear: (gx, gy) => gx > TOWN.gx && gy > TOWN.gy && gx < TOWN.gx + TOWN.w && gy < TOWN.gy + TOWN.h && !this.built.has(`${Math.floor(gx)},${Math.floor(gy)}`) });
    this.cast.follow(this.village, ms, gone, habits);
    for (const f of habits.followers(actors, shown.away)) loose.push(this.critters.follower(f, this.figure(f.of)?.mount.coat ?? 'bay', ms));
    const c = this.colours;
    this.overlays ??= {
      flag: Array.from({ length: FLAG_FRAMES }, (_, f) => toCanvas(flagArt(c, f).buf)),
      smoke: Array.from({ length: SMOKE_FRAMES }, (_, f) => toCanvas(smokeArt(f).buf)),
      sails: Array.from({ length: SAIL_FRAMES }, (_, f) => toCanvas(sailsArt(c, f).buf)),
    };
    const o = this.corner(), { w, h } = this.fit, g = this.ghost;
    this.left = o.x;
    ctx.imageSmoothingEnabled = false;
    const n = this.surround.width, wrap = (v: number): number => ((v % n) + n) % n;
    for (let y = -wrap(o.y); y < h; y += n) for (let x = -wrap(o.x); x < w; x += n) ctx.drawImage(this.surround, x, y);
    ctx.drawImage(this.ground, -BOUNDS.originX - o.x, -o.y);
    if (this.selected?.kind === 'plot') this.rim(ctx, PLOTS[this.selected.id], GOLD, o);
    if (g) for (const t of g.open) this.stamp(ctx, this.stamps.open, t.x, t.y, o);

    const pip = this.cast.actors.find((a) => a.id === 'pip' && !shown.away.has(a.id));
    const guests = this.guests(ms).map((a) => {
      if (!a.react) return a;
      const notice = shown.notice?.(a.gx, a.gy);
      return notice ? { ...a, right: notice.right, image: a.react(notice.act, notice.frame) ?? a.image } : a;
    });
    const about = [...this.critters.flock(ms, (x, y) => !this.taken.has(`${x},${y}`)), ...(pip ? [this.critters.heel(pip, ms, gone)] : []), ...guests];
    this.near = this.stills.flatMap((s, i) => (s.left < o.x + w && s.right > o.x && s.top < o.y + h && s.bottom > o.y ? [i] : []));
    this.strips = Array.from({ length: Math.ceil(w / STRIP) + 1 }, () => []);
    for (const i of this.near) { const s = this.stills[i]!; for (let k = Math.max(0, Math.floor((s.left - o.x) / STRIP)), to = Math.min(this.strips.length - 1, Math.floor((s.right - o.x) / STRIP)); k <= to; k++) this.strips[k]!.push(i); }
    const inView = (a: { gx: number; gy: number }): boolean => { const p = gridToScreen(a.gx, a.gy); return Math.abs(p.x - o.x - w / 2) < w / 2 + 60 && p.y > o.y - 20 && p.y < o.y + h + 90; };
    const work = workAt(actors, this.village.buildings, ms, !!this.motion?.matches, shown.away, g?.moving);
    const residents = actors.filter((a) => !a.indoors && !shown.away.has(a.id)).map((a): Actor => {
      const seen = a.at === null && shown.notice?.(a.gx, a.gy);
      if (!seen) return a;
      return { ...a, right: seen.right, state: seen.act === 'cheer' ? 'cheer' : 'idle', frame: seen.frame };
    });
    const people = new Map<number, ReturnType<typeof this.person>[]>();
    for (const a of [...residents, ...about, ...loose].filter(inView).sort((a, b) => a.gx + a.gy - b.gx - b.gy)) {
      const p = 'image' in a ? this.critter(a, o) : this.person(a, o, work.get(a)), same = people.get(p.after);
      if (same) same.push(p); else people.set(p.after, [p]);
    }
    const dusk = this.dusk, dark = dusk.begin(duskAt(this.week, this.part), w, h);
    this.stills.forEach((s, i) => {
      const x = s.left - o.x, y = s.top - o.y;
      const lifted = s.uid !== undefined && s.uid === g?.moving;
      if (x < w && y < h && s.right > o.x && s.bottom > o.y) {
        if (s.uid !== undefined && this.selected?.kind === 'building' && s.uid === this.selected.uid) ctx.drawImage(this.outlineOf(s), x - 1, y - 1);
        // The one being moved stays as a ghost of itself until it is put down.
        const image = s.flutter ? s.flutter[(Math.floor(ms / 190) + i) % s.flutter.length] : s.image;
        ctx.globalAlpha = lifted ? 0.3 : 1; ctx.drawImage(image, x, y); ctx.globalAlpha = 1;
        if (dark && !lifted) dusk.add(image, s.glow, x, y);
      }
      if (!lifted && s.moving?.length && x < w + 40 && s.right > o.x - 40 && y < h + 60 && s.bottom > o.y - 60) for (const m of s.moving) this.drawMoving(ctx, m, x + m.x, y + m.y, ms, i);
      // A lamp just out of sight still throws its light in.
      if (dark && s.lamp) dusk.lamp(x + s.lamp.x, y + s.lamp.y);
      for (const p of people.get(i) ?? []) { p.draw(ctx); if (dark) dusk.hide(p.draw); }
    });
    this.drawMarks(ctx, o, shown.away);
    for (const b of this.critters.birds(ms, w, h)) ctx.drawImage(b.image, b.x, b.y);
    drawFalling(ctx, this.week, ms, w, h, o);
    shown.over?.(ctx, o);
    dusk.end(ctx);
    if (g) this.drawGhost(ctx, g, o);
    this.drawWords(o, past);
  }

  private stamp(ctx: CanvasRenderingContext2D, image: HTMLCanvasElement, gx: number, gy: number, o: { x: number; y: number }): void {
    const p = gridToScreen(gx, gy); ctx.drawImage(image, p.x - 32 - o.x, p.y - o.y);
  }

  /** A bright line round a footprint, in the ground's own two-to-one steps. */
  private rim(ctx: CanvasRenderingContext2D, p: { gx: number; gy: number; w: number; h: number }, colour: string, o: { x: number; y: number }): void {
    const { w, h } = p, t = gridToScreen(p.gx, p.gy), x = t.x - o.x, y = t.y - o.y, wide = w * 32, deep = h * 32;
    ctx.fillStyle = colour;
    for (let i = 0; i < wide; i += 2) { ctx.fillRect(x + i, y + i / 2, 2, 2); ctx.fillRect(x - deep + i, y + deep / 2 + i / 2 - 1, 2, 2); }
    for (let i = 0; i < deep; i += 2) { ctx.fillRect(x - i - 2, y + i / 2, 2, 2); ctx.fillRect(x + wide - i - 2, y + wide / 2 + i / 2 - 1, 2, 2); }
  }

  private drawGhost(ctx: CanvasRenderingContext2D, g: Ghost, o: { x: number; y: number }): void {
    const friends = new Set(g.bonuses.flatMap((b) => [b.to, b.from]));
    for (const p of this.village.buildings) if (friends.has(p.uid) && p.uid !== g.moving) { for (const t of footprint(p)) this.stamp(ctx, this.stamps.friend, t.x, t.y, o); this.rim(ctx, { gx: p.gx, gy: p.gy, w: building(p.id).w, h: building(p.id).h }, '#ffd84f', o); }
    const pic = this.pictureOf(g.id), at = cornerOf(g), ok = g.check.ok;
    if (pic) { ctx.globalAlpha = ok ? 1 : 0.65; ctx.drawImage(pic.image, at.x - pic.x - o.x, at.y - pic.y - o.y); ctx.globalAlpha = 1; }
    for (const t of footprint(g)) this.stamp(ctx, ok ? this.stamps.good : this.stamps.bad, t.x, t.y, o);
    this.rim(ctx, { gx: g.gx, gy: g.gy, w: building(g.id).w, h: building(g.id).h }, ok ? '#b6ff8f' : '#ff6a5a', o);
  }

  private left = 0;
  /** Which still something small standing on the map goes straight after. */
  private depthOf(gx: number, gy: number, halfW: number, tall: number): number {
    const g = gridToScreen(gx, gy), me: Drawn = { gx, gy, w: 0, h: 0, left: g.x - halfW, top: g.y - tall, right: g.x + halfW, bottom: g.y + 4 };
    let after = 0;
    const from = Math.max(0, Math.floor((me.left - this.left) / STRIP)), to = Math.min(this.strips.length - 1, Math.floor((me.right - this.left) / STRIP));
    // Each strip is back to front, so the last that fits is the only one that counts.
    for (let k = from; k <= to; k++) { const strip = this.strips[k]!; for (let n = strip.length - 1; n >= 0 && strip[n]! > after; n--) { const s = this.stills[strip[n]!]!; if (s.right > me.left && s.left < me.right && s.bottom > me.top && s.top < me.bottom && behind(s, me)) { after = strip[n]!; break; } } }
    return after;
  }

  private critter(a: Critter, o: { x: number; y: number }): { after: number; draw: (ctx: CanvasRenderingContext2D) => void } {
    const g = gridToScreen(a.gx, a.gy), { image } = a, half = Math.floor(image.width / 2);
    return { after: this.depthOf(a.gx, a.gy, half, image.height), draw: (ctx) => {
      ctx.save(); ctx.translate(Math.round(g.x) - o.x, Math.round(g.y) - o.y); if (!a.right) ctx.scale(-1, 1);
      ctx.fillStyle = 'rgba(30, 40, 24, 0.3)'; const shade = a.shadow ?? half - 1; ctx.fillRect(-shade, -1, shade * 2, 2); ctx.drawImage(image, -half, -image.height); ctx.restore();
    } };
  }

  private person(a: Actor, o: { x: number; y: number }, work?: Work): { after: number; draw: (ctx: CanvasRenderingContext2D) => void } {
    const image = work ? this.sprites.work(a.id, work.task, work.frame) : this.sprites.get(a);
    const size = work ? workSize(work.task) : SIZES[a.mode], mounted = a.mode === 'mounted';
    const g = gridToScreen(a.gx, a.gy), x = Math.round(g.x), y = Math.round(g.y);
    // On a building's own lot they stand in front of it.
    const lot = a.at === null ? -1 : this.stills.findIndex((s) => s.uid === a.at), after = lot >= 0 ? lot : this.depthOf(a.gx, a.gy, size.x / 2, size.y / 2);
    return { after, draw: (ctx) => {
      if (!image) return;
      ctx.save(); ctx.translate(x - o.x, y - o.y); if (!a.right) ctx.scale(-1, 1);
      ctx.fillStyle = 'rgba(30, 40, 24, 0.3)'; const half = mounted ? 16 : 7; ctx.fillRect(-half, -1, half * 2, 3);
      if (this.selected?.kind === 'knight' && this.selected.id === a.id) { ctx.fillStyle = GOLD; ctx.fillRect(-half - 1, 2, half * 2 + 2, 1); }
      ctx.drawImage(image, -Math.floor(size.x / 2), -Math.floor(size.y / 2));
      if (work) drawWork(ctx, a, work);
      ctx.restore();
    } };
  }

  /** Whistling, snoring, and second thoughts about a goose. */
  private drawMarks(ctx: CanvasRenderingContext2D, o: { x: number; y: number }, away: ReadonlySet<string>): void {
    for (const m of this.habits.marks(this.cast.actors, away)) {
      const p = gridToScreen(m.gx, m.gy), image = this.critters.mark(m.kind, m.n);
      ctx.globalAlpha = Math.max(0, m.alpha); ctx.drawImage(image, Math.round(p.x + m.dx - image.width / 2) - o.x, Math.round(p.y - m.up - image.height) - o.y);
    }
    ctx.globalAlpha = 1;
  }

  private drawMoving(ctx: CanvasRenderingContext2D, m: Moving, x: number, y: number, ms: number, i: number): void {
    const set = this.overlays![m.kind];
    const f = m.kind === 'flag' ? Math.floor(ms / 160) + i : m.kind === 'smoke' ? Math.floor(ms / 170) + i : Math.floor(ms / 130);
    const [ax, ay] = m.kind === 'flag' ? [23, 4] : m.kind === 'smoke' ? [8, 32] : [42, 42];
    ctx.drawImage(set[f % set.length], x - ax, y - ay);
  }

  private outlineOf(s: Still): HTMLCanvasElement {
    const key = `${s.uid}`;
    let c = this.outlines.get(key);
    if (!c) {
      const src = s.image; c = document.createElement('canvas'); c.width = src.width + 2; c.height = src.height + 2;
      const g = c.getContext('2d')!;
      for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(src, dx, dy);
      g.globalCompositeOperation = 'source-in'; g.fillStyle = GOLD; g.fillRect(0, 0, c.width, c.height);
      this.outlines.set(key, c);
    }
    return c;
  }

  // ── Words and faces, drawn sharp ─────────────────────────────────────────
  /** Float what a visit gave over the knight who got it. */
  pop(id: string, gains: Gains): void {
    const a = this.cast.actors.find((k) => k.id === id), r = this.village.residents.find((k) => k.id === id);
    if (!a || !r) return;
    // Someone coming out of a door is still drawn inside, so start at the door.
    const p = a.indoors ? gridToScreen(r.x + 0.5, r.y + 0.5) : gridToScreen(a.gx, a.gy);
    const stats = STAT_IDS.filter((s) => gains.stats?.[s] || gains.lessons?.[s]);
    gainWords(gains).forEach((text, i) => {
      const stat = stats[i], colour = stat ? '#ffffff' : text.endsWith('coins') ? '#ffd84f' : '#9df28a';
      const y = p.y - 34;
      // A new one pushes any still hanging there up out of its way.
      if (!i) for (const o of this.pops) if (Math.abs(o.x - p.x) < 90 && Math.abs(o.y - y) < 60) o.y = Math.min(o.y, y - 18 + riseAt(o.age));
      this.pops.push({ x: p.x, y, text, colour, age: -i * POP_GAP, ...(stat ? { stat } : {}) });
    });
  }

  /** Words over somebody's cottage. `after` is how many others are going up over it first. Returns whether they have one. */
  popHome(family: string, text: string, after = 0): boolean {
    const s = this.stills.find((k) => k.family === family);
    if (s) this.pops.push({ x: (s.left + s.right) / 2, y: s.top + 4, text, colour: GOLD, age: -after * HOME_GAP, home: true });
    return s !== undefined;
  }

  private drawWords(o: { x: number; y: number }, past: number): void {
    const g = this.words.getContext('2d')!, z = this.fit.zoom, d = this.box.dpr;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.words.width, this.words.height);
    g.imageSmoothingEnabled = false; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const on = (x: number, y: number): [number, number] => [Math.round((x - o.x) * z), Math.round((y - o.y) * z)];

    for (const p of this.village.buildings) {
      if (p.uid === this.ghost?.moving) continue;
      const inside = visitorsOf(this.village, p.uid).inside.filter((r) => !this.away.has(r.id)), s = this.stills.find((k) => k.uid === p.uid);
      if (!inside.length || !s) continue;
      if (!outdoors(p.id)) {
        const [x, y] = on((s.left + s.right) / 2, s.top + (p.id === 'chapel' ? 26 : 2)); this.drawFaces(g, inside, x, Math.max(16 * d, y));
      } else for (const r of inside) {
        const a = this.cast.actors.find((k) => k.id === r.id);
        if (a && r.doing.kind === 'use') { const [x, y] = on(gridToScreen(a.gx, a.gy).x, gridToScreen(a.gx, a.gy).y - (a.mode === 'mounted' ? 48 : 33)); this.bar(g, x, y, 20 * d, 1 - r.doing.left / r.doing.total); }
      }
    }
    const chosen = this.selected;
    if (chosen && !this.ghost) {
      const s = chosen.kind === 'building' ? this.stills.find((k) => k.uid === chosen.uid) : undefined, a = chosen.kind === 'knight' ? this.cast.actors.find((k) => k.id === chosen.id && !k.indoors) : undefined;
      const them = chosen.kind === 'family' ? this.guests(this.lastMs).find((k) => k.soul?.family === chosen.id && k.soul.n === (chosen.soul ?? -1)) : undefined, home = chosen.kind === 'family' && !them ? this.stills.find((k) => k.family === chosen.id) : undefined;
      const at = them ? on(gridToScreen(them.gx, them.gy).x, gridToScreen(them.gx, them.gy).y - 40) : home ? on((home.left + home.right) / 2, home.top + 6) : s ? on((s.left + s.right) / 2, s.top - 12) : a ? on(gridToScreen(a.gx, a.gy).x, gridToScreen(a.gx, a.gy).y - 40) : null;
      if (at) this.arrow(g, at[0], Math.max(12 * d, at[1]));
    }
    if (!this.ghost) for (const a of this.guests(this.lastMs)) if (a.calls) { const p = gridToScreen(a.gx, a.gy), [x, y] = on(p.x, p.y - a.image.height - 4); this.arrow(g, x, Math.max(12 * d, y)); }
    if (this.ghost?.check.ok) this.drawBonuses(g, this.ghost, on);
    this.drawPops(g, on, past);
  }

  private bar(g: CanvasRenderingContext2D, x: number, y: number, w: number, part: number): void {
    const d = this.box.dpr, left = Math.round(x - w / 2);
    g.fillStyle = INK; g.fillRect(left - d, y - d, w + 2 * d, 5 * d); g.fillStyle = '#5d6b8f'; g.fillRect(left, y, w, 3 * d); g.fillStyle = '#9df28a'; g.fillRect(left, y, Math.round(w * part), 3 * d);
  }

  /** Who is indoors: their heads in a sign over the roof, each filling up as they finish. */
  private drawFaces(g: CanvasRenderingContext2D, inside: Village['residents'], x: number, y: number): void {
    const d = this.box.dpr, each = 22 * d, w = inside.length * each + 6 * d, h = 28 * d, left = Math.round(x - w / 2), top = Math.round(y - h / 2);
    g.fillStyle = INK; g.beginPath(); g.roundRect(left - 1.5 * d, top - 1.5 * d, w + 3 * d, h + 3 * d, 6 * d); g.moveTo(x - 5 * d, top + h); g.lineTo(x, top + h + 6 * d); g.lineTo(x + 5 * d, top + h); g.fill();
    g.fillStyle = '#f5ecd7'; g.beginPath(); g.roundRect(left, top, w, h, 5 * d); g.fill();
    inside.forEach((r, i) => {
      const a = this.cast.actors.find((k) => k.id === r.id), face = a && this.sprites.get({ id: a.id, mode: 'foot', state: 'idle', frame: 0 }), fx = left + 3 * d + i * each;
      if (face) g.drawImage(face, 16, 18, 20, 18, fx + d, top + 2 * d, 20 * d, 18 * d);
      if (r.doing.kind === 'use') this.bar(g, fx + each / 2, top + 22 * d, 16 * d, 1 - r.doing.left / r.doing.total);
    });
  }

  private arrow(g: CanvasRenderingContext2D, x: number, y: number): void {
    const d = this.box.dpr, tri = (r: number, dy: number, c: string): void => { g.fillStyle = c; g.beginPath(); g.moveTo(x - r * d, y + (dy - r) * d); g.lineTo(x + r * d, y + (dy - r) * d); g.lineTo(x, y + dy * d); g.fill(); };
    tri(9, 9, INK); tri(6, 6, GOLD);
  }

  private label(g: CanvasRenderingContext2D, text: string, x: number, y: number, colour: string, size: number, icon?: CanvasImageSource): void {
    const d = this.box.dpr; g.font = `${size * d}px ${FONT}`;
    const gap = icon ? size * d + 3 * d : 0, w = g.measureText(text).width + gap, left = Math.round(Math.max(4 * d, Math.min(this.words.width - w - 4 * d, x - w / 2)));
    if (icon) g.drawImage(icon, left, Math.round(y - (size * d) / 2), size * d, size * d);
    g.lineWidth = 4 * d; g.strokeStyle = INK; g.strokeText(text, left + gap, y); g.fillStyle = colour; g.fillText(text, left + gap, y);
  }

  /** What each building would gain, written over it. */
  private drawBonuses(g: CanvasRenderingContext2D, ghost: Ghost, on: (x: number, y: number) => [number, number]): void {
    const lines = new Map<number, string[]>(), mine = ghost.moving ?? this.village.nextUid;
    for (const b of ghost.bonuses) lines.set(b.to, [...(lines.get(b.to) ?? []), effectWords(b.effect)]);
    for (const [uid, texts] of lines) {
      const p = uid === mine ? ghost : this.village.buildings.find((k) => k.uid === uid);
      if (!p) continue;
      const c = this.middleOf(p), [x, y] = on(c.x, c.y);
      texts.forEach((t, i) => this.label(g, t, x, y + (i - (texts.length - 1) / 2) * 18 * this.box.dpr, GOLD, 18));
    }
  }

  private drawPops(g: CanvasRenderingContext2D, on: (x: number, y: number) => [number, number], past: number): void {
    const d = this.box.dpr;
    for (const p of this.pops) {
      p.age += past;
      if (p.age < 0) continue;
      const t = p.age / POP_MS, up = riseAt(p.age), at = on(p.x, p.y);
      // A cottage is often out of sight, so its words come as near as they can.
      const { width, height } = this.words, half = p.home ? 130 * d : 0, x = p.home ? Math.max(half, Math.min(width - half - NOTICE * d, at[0])) : at[0], y = p.home ? Math.max(110 * d, Math.min(height - 120 * d, at[1])) : at[1];
      g.globalAlpha = Math.max(0, Math.min(1, (1 - t) * 4));
      this.label(g, p.text, x, y - up * d, p.colour, 20, p.stat && this.icons.get(p.stat));
    }
    g.globalAlpha = 1; this.pops = this.pops.filter((p) => p.age < POP_MS);
  }
}
