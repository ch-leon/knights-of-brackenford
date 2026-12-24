// src/knights/ui/homecoming.ts — knights riding out and coming home through the village, and the prizes that stay.
// A win is a ride up the south road with the prize on a cart; a beating is a muddy walk with the horse in tow. It
// looks for new rides itself each time the village comes back into view, so every quest and competition gets them.
import { dressed, flagArt, FLAG_FRAMES, horseFrame, keepsakeArt, knightFrame, muddied, paradeBannerArt, prizeCartArt, SIZES, type KeepsakePose } from '../../art/knights';
import { noise2, PixelBuffer } from '../../art/pixel';
import { el } from '../../ui/dom';
import { gridToScreen } from '../../world/iso';
import { reduce } from '../../labs/art/chibi/scale';
import { toCanvas } from '../../labs/knights/canvas';
import { frameAt, type Actor } from '../../labs/knights/villageCast';
import { Critters, type Critter } from '../../labs/knights/villageCritters';
import type { Company, VillageStage } from '../../labs/knights/villageStage';
import { asSeen, CHEESE_BITES, cheeseBites, keepsakesIn, ridesIn, type Desk, type Game, type Ride } from '../game';
import { processionAt, type Cargo, type Homecoming, type KeepsakeId, type Marcher, type Procession } from '../homecoming';
import { knightIn, turnOf } from '../house';
import { isCalm } from './motion';
import { button } from './parts';
import { houseAudio } from './settings';
import { list } from './words';

/** Where each prize lives. All of it is road, where nothing can be built. The middle of a goose's or a pig's rounds. */
export const HOMES: Readonly<Record<KeepsakeId, { gx: number; gy: number; roams?: number }>> = {
  cup: { gx: 10.1, gy: 4.38 }, mask: { gx: 7.35, gy: 4.4 }, cheese: { gx: 7.5, gy: 5.6 }, goose: { gx: 9.9, gy: 5.3, roams: 0.55 }, pig: { gx: 5.6, gy: 9.5, roams: 0.4 }, goat: { gx: 10.7, gy: 9.35 },
  // Along the back of the north road, out of the way of whoever is walking down the middle.
  bust: { gx: 1.9, gy: 4.25 }, roses: { gx: 3.3, gy: 4.25 }, plaque: { gx: 4.6, gy: 4.25 }, bigcup: { gx: 5.9, gy: 4.3 }, colours: { gx: 11.6, gy: 4.2 }, boots: { gx: 12.9, gy: 4.25 }, fort: { gx: 14.2, gy: 4.3 }, plank: { gx: 15.7, gy: 4.3 },
  // And of the main street.
  scarecrow: { gx: 1.5, gy: 9.25 }, chair: { gx: 2.9, gy: 9.25 }, hedge: { gx: 4.2, gy: 9.25 }, pie: { gx: 6.8, gy: 9.25 }, egg: { gx: 11.6, gy: 9.3 }, mudflag: { gx: 13.3, gy: 9.3 }, parrot: { gx: 15.9, gy: 9.25 },
};

const pictures = new Map<string, HTMLCanvasElement>();
/** Painted once and kept: there are only a couple of dozen. */
function picture(key: string, paint: () => PixelBuffer): HTMLCanvasElement {
  let c = pictures.get(key);
  if (!c) pictures.set(key, c = toCanvas(paint()));
  return c;
}
const prize = (pose: KeepsakePose): HTMLCanvasElement => picture(JSON.stringify(pose), () => keepsakeArt(pose));

/** Somewhere to be for a while, then a dash to somewhere else, all from the clock. */
function roam(ms: number, seed: number, reach: number, beatMs: number): { dx: number; dy: number; right: boolean; dashing: boolean } {
  const beat = ms / beatMs, n = Math.floor(beat), part = Math.min(1, (beat - n) * 4), at = (k: number, axis: number): number => (noise2(k, seed + axis, 311) - 0.5) * 2 * reach;
  const [ax, ay, bx, by] = [at(n, 0), at(n, 1), at(n + 1, 0), at(n + 1, 1)];
  return { dx: ax + (bx - ax) * part, dy: ay + (by - ay) * part, right: bx - ax > by - ay, dashing: part < 1 };
}

/** The prizes at home, as they are at this moment. `leave` is the one still on its cart. */
export function keepsakesAbout(game: Game, ms: number, hens: Critters['hens'], leave: Cargo | null): Critter[] {
  const out: Critter[] = [], turn = turnOf(game.house);
  for (const [id, won] of Object.entries(keepsakesIn(game)) as [KeepsakeId, number][]) {
    const home = HOMES[id];
    if (!home || id === leave) continue;
    const { gx, gy, roams } = home, put = (image: HTMLCanvasElement, dx = 0, dy = 0, right = true): void => { out.push({ gx: gx + dx, gy: gy + dy, right, image }); };
    if (id === 'goose') { const r = roam(ms, 7, roams!, 2600); put(prize({ id, honk: r.dashing || Math.floor(ms / 260) % 9 === 0 }), r.dx, r.dy, r.right); }
    else if (id === 'pig') { const r = roam(ms, 19, roams!, 5200); put(prize({ id, step: r.dashing ? Math.floor(ms / 120) % 4 : 0 }), r.dx, r.dy, r.right); }
    else if (id === 'goat') put(prize({ id, chew: Math.floor(ms / 340) % 5 < 2 }));
    else if (id === 'cheese') {
      const bites = cheeseBites(won, turn);
      if (bites >= CHEESE_BITES) continue;
      put(prize({ id, bites }));
      put(Math.floor(ms / 230) % 4 ? hens[0]!.down : hens[0]!.up, 0.42, -0.05, false);
      put(Math.floor(ms / 270) % 3 ? hens[1]!.down : hens[1]!.up, -0.05, 0.34, true);
    } else if (id === 'egg') put(prize({ id, rock: [0, 1, 0, -1, 0, 1, 0, 0][Math.floor(ms / 150) % 32] ?? 0 }));
    else put(prize({ id }));
  }
  return out;
}

/** Cut a half-size sprite off at the ground and centre it on the feet, which is how the village stands small things. */
function standing(full: PixelBuffer, mode: 'foot' | 'mounted'): PixelBuffer {
  const half = reduce(full, 2), { x, y } = SIZES[mode], cx = x / 2, out = new PixelBuffer(cx * 2, y / 2 + 1);
  out.blit(half);
  return out;
}

/** This far down the south road, a rider is off the bottom of a phone. */
const OUT_OF_SIGHT = 12;

interface Playing { party: Homecoming; ms: number; still: boolean; lead: string; next?: Ride['next']; now: Procession; hoof: number; cheered: boolean }

export interface Homecomings { node: HTMLElement; /** Start one if there is a new result. */ look(): void; frame(passed: number): void; stop(): void }

export function homecomings(desk: Desk<Game>, stage: VillageStage): Homecomings {
  const { hens } = new Critters(), seen = new Set(ridesIn(desk.game()).map((r) => r.key));
  const words = el('p', { attrs: { role: 'status' } }), node = el('div', { class: 'kn-card kn-paper kh-homecoming' }, words, button('Skip', () => over()).node);
  let on: Playing | null = null;
  node.hidden = true;

  function stop(): void { on = null; node.hidden = true; }
  /** It has been seen, or skipped: on to whatever they were riding out for. */
  function over(): void { const next = on?.next; stop(); if (next) desk.go(next); }

  function look(): void {
    const fresh = ridesIn(desk.game()).filter((r) => !seen.has(r.key));
    for (const r of fresh) seen.add(r.key);
    // One is a treat and three is a queue: a competition that is waiting, then the last win, the last beating, or the last to leave.
    const last = (ok: (r: Ride) => boolean): Ride | undefined => [...fresh].reverse().find(ok), ride = last((r) => !!r.next) ?? last((r) => r.party.mood === 'won') ?? last((r) => r.party.mood === 'lost') ?? last(() => true);
    if (ride) begin(ride);
  }

  function begin({ party, next }: Ride): void {
    const { house } = desk.game(), knights = party.knights.filter((id) => knightIn(house, id));
    if (!knights.length) return;
    const names = list(knights.map((id) => knightIn(house, id)!.name)), still = isCalm(), one = { ...party, knights };
    // Standing still is no way to leave.
    if (still && party.mood === 'out') return;
    // The first of them is painted before the door opens.
    on = { party: one, next, ms: party.mood === 'out' ? -350 : 0, still, lead: knights[0]!, now: processionAt(one, 0, still), hoof: 0, cheered: false };
    if (party.mood !== 'lost') for (const id of knights) stage.expect(id, 'mounted', still ? ['idle'] : party.mood === 'out' ? ['walk'] : ['walk', 'cheer']);
    words.textContent = `${names} ${party.words}`;
    // On the way to a tourney, a hurried tap on Next week would leave it behind.
    node.classList.toggle('is-off', !!next); node.hidden = false;
    stage.reveal(8.7, 6);
  }

  function frame(passed: number): void {
    if (!on) return;
    const p = on; p.ms += passed; p.now = processionAt(p.party, p.ms, p.still);
    // Nobody waits for the last tail to leave the map when there is a tourney to get to.
    if (p.now.done || (p.next && p.now.marchers.length > 0 && p.now.marchers.every((m) => m.gy > OUT_OF_SIGHT))) { over(); return; }
    if (p.still) return;
    const won = p.party.mood !== 'lost', audio = houseAudio();
    if (p.now.marchers.some((m) => m.moving) && p.ms - p.hoof > (won ? 170 : 420)) { p.hoof = p.ms; audio.playSfx('hoof', { gain: won ? 0.22 : 0.14, vary: true, gap: 0 }); }
    if (p.now.gathered && !p.cheered) {
      p.cheered = true; audio.playSfx('cheer', { gain: 0.7 });
      if (p.party.cargo === 'chest') audio.playSfx('coins', { delay: 0.5, gain: 0.6 });
    }
  }

  // ── Drawing them ─────────────────────────────────────────────────────────
  function sad(m: Marcher, ms: number): HTMLCanvasElement {
    const { house } = desk.game(), knight = asSeen(desk.game(), knightIn(house, on!.party.knights[m.n]!)!), f = m.moving ? Math.floor(ms / 95) % 8 : 0, state = m.moving ? 'walk' : 'idle';
    return picture(`${m.kind}/${JSON.stringify(knight.look)}/${knight.mount.coat}/${house.colours}/${state}/${f}`, () => muddied(m.kind === 'walker'
      ? standing(knightFrame({ knight, house: house.colours, state, frame: f, mode: 'foot' }), 'foot') : standing(horseFrame(knight.mount.coat, state, f, house.colours, knight.look.emblem, knight.look.pattern), 'mounted')));
  }

  function company(ms: number): Company {
    const game = desk.game(), p = on, { cargo = null } = p?.party ?? {};
    const critters = keepsakesAbout(game, ms, hens, cargo), actors: Actor[] = [];
    if (!p) return { actors, critters, away: new Set() };
    for (const m of p.now.marchers) {
      const at = { gx: m.gx, gy: m.gy, right: m.right };
      if (m.kind === 'rider') {
        const state = m.moving ? 'walk' : m.cheering === null ? 'idle' : 'cheer';
        actors.push({ ...at, id: p.party.knights[m.n]!, at: null, spot: 0, indoors: false, mode: 'mounted', cheered: 0, state, frame: m.moving ? Math.floor(p.ms / 60 + m.n * 3) % 8 : p.still ? 0 : frameAt(state, (m.cheering ?? 0) + m.n * 120) });
      } else if (m.kind === 'cart') {
        const pose: KeepsakePose = cargo === 'goose' ? { id: 'goose', honk: !p.still && Math.floor(p.ms / 300) % 3 === 0 } : cargo === 'pig' ? { id: 'pig', step: 0 } : cargo === 'goat' ? { id: 'goat', chew: false } : cargo === 'cheese' ? { id: 'cheese', bites: 0 } : cargo === 'egg' ? { id: 'egg', rock: 0 } : { id: cargo ?? 'chest' };
        critters.push({ ...at, image: picture(`cart/${JSON.stringify(pose)}`, () => prizeCartArt(keepsakeArt(pose))), shadow: 13 });
      } else if (m.kind === 'hen') critters.push({ ...at, image: Math.floor(p.ms / 140) % 2 && m.moving ? hens[0]!.down : hens[0]!.up });
      else critters.push({ ...at, image: sad(m, p.ms), shadow: m.kind === 'horse' ? 16 : 7 });
    }
    return { actors, critters, away: new Set(p.party.knights), ...(p.party.mood !== 'lost' ? { over: (ctx, corner) => festive(ctx, corner, p) } : {}) };
  }

  /** The house's banner over whoever leads, and confetti once they are all in. */
  function festive(ctx: CanvasRenderingContext2D, corner: { x: number; y: number }, p: Playing): void {
    const { house: { colours }, banner: { raised } } = desk.game(), c = dressed(colours, raised?.pattern), lead = p.now.marchers.find((m) => m.kind === 'rider' && m.n === 0);
    if (lead) {
      const g = gridToScreen(lead.gx, lead.gy), x = Math.round(g.x) - corner.x - (lead.right ? 12 : -12), y = Math.round(g.y) - corner.y;
      const f = p.still ? 0 : Math.floor(p.ms / 130) % FLAG_FRAMES;
      ctx.fillStyle = '#3a2219'; ctx.fillRect(x - 1, y - 68, 3, 46); ctx.fillStyle = '#bb8850'; ctx.fillRect(x, y - 67, 1, 44);
      // A house from before there were banners still has its plain flag.
      if (raised) ctx.drawImage(picture(`banner/${colours}/${raised.pattern}/${raised.badge}/${f}`, () => paradeBannerArt(c, raised.badge, f).buf), x - 13, y - 71);
      else { ctx.save(); ctx.translate(x, y - 66); if (!lead.right) ctx.scale(-1, 1); ctx.drawImage(picture(`flag/${colours}/${f}`, () => flagArt(c, f).buf), -23, -4); ctx.restore(); }
    }
    if (!p.now.gathered) return;
    const mid = gridToScreen(8.9, 5.1), since = Math.max(...p.now.marchers.map((m) => m.cheering ?? 0)), paint = [c.cloth[3], c.trim[3], 0xfff6c8, c.cloth[4]].map((n) => `#${n.toString(16).padStart(6, '0')}`);
    for (let i = 0; i < 70; i++) {
      const born = noise2(i, 1, 321) * 1100, age = since - born;
      if (age < 0 || age > 1500) continue;
      const x = mid.x + (noise2(i, 2, 321) - 0.5) * 210 + Math.sin(age / 170 + i) * 4, y = mid.y - 120 + noise2(i, 3, 321) * 50 + age * 0.06;
      ctx.fillStyle = paint[i % 4]!; ctx.fillRect(Math.round(x) - corner.x, Math.round(y) - corner.y, Math.floor(age / 160 + i) % 2 ? 3 : 2, 2);
    }
  }

  stage.company = company;
  return { node, look, frame, stop };
}
