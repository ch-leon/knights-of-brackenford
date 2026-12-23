// src/knights/postcard/card.ts — draws the card itself: the picture, the Crier's headline over it, and your arms
// on the stamp. Only what is in the game goes on it: nothing about the player, the phone or the date.
import { crestArt, HOUSES, type HouseId } from '../../art/knights';
import { momentArt } from '../../art/knights/moments';
import { postcardArt } from '../../art/knights/quests';
import type { Edition, Story } from '../crier';
import { asSeen, type Game } from '../game';
import { knightIn } from '../house';
import { css } from '../joust/backdrop';
import { toCanvas } from '../joust/canvas';
import { likeness } from '../joust/hud';
import type { Art, Moment } from './moments';
import { fit, wrap, type Measure } from './text';
import { GAME_NAME, PAPER_NAME, POST_TOWN, PRICE, weekLine } from './words';

type Ctx = CanvasRenderingContext2D;
/** The picture is 256 by 160 at four times the size, so every pixel in it stays square. */
const ZOOM = 4, PICTURE = { w: 256 * ZOOM, h: 160 * ZOOM }, EDGE = 40;
export const CARD_W = PICTURE.w + EDGE * 2;
const PAPER = '#f4ead2', SHEET = '#ead9b8', INK = '#3a2418', SOFT = '#6a4c36', RULE = '#b99c74';
const FACE = '"Jersey 10", sans-serif';

/** Whoever's arms go on the stamp: the house's banner, or for a house without one its colours and the badge of the knight the card is about. */
interface Arms { colours: HouseId; badge: HTMLCanvasElement; name: string }
/** The one place a card asks what the house's arms are. */
function armsOf({ house, banner: { raised } }: Game, knightId?: string | null): Arms {
  const k = (knightId ? knightIn(house, knightId) : undefined) ?? house.knights[0];
  return { colours: house.colours, badge: toCanvas(raised ? crestArt(house.colours, raised.badge, raised.pattern) : crestArt(house.colours, k?.look.emblem ?? 'cross')), name: house.name };
}

const measureOn = (ctx: Ctx): Measure => (text, size) => { ctx.font = `${size}px ${FACE}`; return ctx.measureText(text).width; };
function write(ctx: Ctx, lines: readonly string[], x: number, y: number, size: number, colour: string, align: CanvasTextAlign = 'left', lead = 1): number {
  ctx.font = `${size}px ${FACE}`; ctx.fillStyle = colour; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  lines.forEach((line, i) => ctx.fillText(line, x, y + size * 0.78 + i * size * lead));
  return y + lines.length * size * lead;
}
const pixels = (ctx: Ctx, art: CanvasImageSource, x: number, y: number, w: number, h: number): void => { ctx.imageSmoothingEnabled = false; ctx.drawImage(art, x, y, w, h); };

/** A stamp with your arms on it, already franked. */
function stamp(ctx: Ctx, { colours, badge }: Arms, x: number, y: number, week: string): void {
  const w = 144, h = 176, { cloth, trim } = HOUSES[colours];
  ctx.fillStyle = 'rgba(58, 36, 24, .25)'; ctx.fillRect(x + 4, y + 5, w, h);
  ctx.fillStyle = '#fffaf0'; ctx.fillRect(x, y, w, h);
  // The holes along each edge.
  ctx.fillStyle = PAPER;
  const hole = (hx: number, hy: number): void => { ctx.beginPath(); ctx.arc(hx, hy, 5, 0, Math.PI * 2); ctx.fill(); };
  for (let i = 0; i <= 9; i++) { hole(x + (w * i) / 9, y); hole(x + (w * i) / 9, y + h); }
  for (let i = 1; i < 11; i++) { hole(x, y + (h * i) / 11); hole(x + w, y + (h * i) / 11); }
  ctx.fillStyle = css(cloth); ctx.fillRect(x + 13, y + 13, w - 26, h - 26);
  ctx.strokeStyle = css(trim); ctx.lineWidth = 4; ctx.strokeRect(x + 19, y + 19, w - 38, h - 38);
  // A pale ground, so a shield in the same colours still shows.
  ctx.fillStyle = '#f7efdc'; ctx.fillRect(x + 21, y + 21, w - 42, h - 42);
  pixels(ctx, badge, x + w / 2 - 50, y + h / 2 - 60, 100, 120);
  // The postmark, put on by somebody in a hurry.
  ctx.save(); ctx.translate(x - 34, y + h - 30); ctx.rotate(-0.16); ctx.globalAlpha = 0.72; ctx.strokeStyle = SOFT; ctx.lineWidth = 3;
  for (const r of [54, 46]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
  write(ctx, [POST_TOWN], 0, -20, 19, SOFT, 'center'); write(ctx, week.split(', '), 0, -2, 19, SOFT, 'center');
  for (let i = 0; i < 4; i++) { ctx.beginPath(); for (let k = 0; k <= 60; k += 3) ctx.lineTo(57 + k, -24 + i * 15 + Math.sin(k / 9) * 4); ctx.stroke(); }
  ctx.restore();
}

/** The bottom of either card: whose it is, and which game it came from. */
function foot(ctx: Ctx, arms: Arms, y: number): number {
  const { cloth, trim } = HOUSES[arms.colours], measure = measureOn(ctx), { size, lines } = fit(arms.name, 560, 1, [40, 34, 28, 24], measure);
  ctx.fillStyle = css(cloth); ctx.fillRect(0, y, CARD_W, 60); ctx.fillStyle = css(trim); ctx.fillRect(0, y, CARD_W, 5);
  // On a dark plate, because some houses are very pale and some are not.
  ctx.fillStyle = 'rgba(20, 26, 44, .82)'; ctx.fillRect(EDGE - 14, y + 11, measure(lines[0]!, size) + 28, 44);
  const game = measure(GAME_NAME, 30); ctx.fillRect(CARD_W - EDGE - game - 14, y + 11, game + 28, 44);
  write(ctx, lines, EDGE, y + 33 - size / 2 + 2, size, PAPER); write(ctx, [GAME_NAME], CARD_W - EDGE, y + 20, 30, PAPER, 'right');
  return y + 60;
}

/** Paint a card as tall as it turns out to need. The first go, on nothing, is only to find out. */
function paintCard(paint: (ctx: Ctx) => number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = CARD_W; c.height = 1;
  c.height = Math.ceil(paint(c.getContext('2d')!));
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, c.width, c.height);
  paint(ctx);
  return c;
}

/** The letters have to be here before anything is written with them. */
const letters = async (): Promise<void> => { await document.fonts.load(`40px ${FACE}`).catch(() => []); };

const painted = (art: Art, house: HouseId): HTMLCanvasElement =>
  toCanvas(art.kind === 'moment' ? momentArt(art.picture) : postcardArt({ scene: art.scene, ending: art.ending, house, who: art.who }));

export async function momentCard(game: Game, m: Moment): Promise<HTMLCanvasElement> {
  await letters();
  const arms = armsOf(game, m.about), picture = painted(m.art, game.house.colours), when = weekLine(m.season, m.week);
  return paintCard((ctx) => {
    const measure = measureOn(ctx), room = PICTURE.w - 252;
    // One big line if it goes, or two smaller ones that take up the same height.
    const one = fit(m.headline, room, 1, [92, 84, 76], measure), head = wrap(m.headline, room, one.size, measure).length === 1 ? one : fit(m.headline, room, 2, [72, 64, 56, 48], measure);
    write(ctx, [PAPER_NAME], EDGE, 26, 32, SOFT);
    write(ctx, head.lines, EDGE, 56 + (146 - head.lines.length * head.size * 0.86) / 2, head.size, INK, 'left', 0.86);
    const top = 220;
    ctx.fillStyle = INK; ctx.fillRect(EDGE - 5, top - 5, PICTURE.w + 10, PICTURE.h + 10);
    pixels(ctx, picture, EDGE, top, PICTURE.w, PICTURE.h);
    stamp(ctx, arms, CARD_W - EDGE - 152, 22, when);
    const under = fit(m.under, PICTURE.w, 3, [42, 38, 34], measure);
    const y = write(ctx, under.lines, EDGE, top + PICTURE.h + 24, under.size, INK, 'left', 1.02);
    return foot(ctx, arms, write(ctx, [m.occasion], EDGE, y + 6, 30, SOFT) + 18);
  });
}

/** The front page, portrait and all. */
export async function crierCard(game: Game, paper: Edition): Promise<HTMLCanvasElement> {
  const { lead, others, ads, season, week } = paper, { house } = game;
  const who = (s: Story) => (s.knightId ? knightIn(house, s.knightId) : undefined);
  const portraits = new Map<Story, CanvasImageSource>();
  await Promise.all([letters(), ...[lead, ...others].map(async (s) => {
    const k = who(s);
    if (!k) return;
    const face = likeness(asSeen(game, k), house.colours);
    // The eight named knights are picture files. Without one the story still stands.
    if (face instanceof HTMLImageElement) { try { await face.decode(); } catch { return; } }
    portraits.set(s, face as HTMLImageElement | HTMLCanvasElement);
  })]);
  const arms = armsOf(game, lead.knightId), W = PICTURE.w;
  return paintCard((ctx) => {
    const measure = measureOn(ctx), rule = (y: number, thick = 3): void => { ctx.fillStyle = RULE; ctx.fillRect(EDGE, y, W, thick); };
    const portrait = (s: Story, x: number, y: number, size: number): boolean => {
      const face = portraits.get(s);
      if (!face) return false;
      ctx.fillStyle = INK; ctx.fillRect(x, y, size, size); ctx.fillStyle = SHEET; ctx.fillRect(x + 4, y + 4, size - 8, size - 8);
      pixels(ctx, face, x + 4, y + 4, size - 8, size - 8);
      return true;
    };
    for (const x of [EDGE, CARD_W - EDGE - 80]) pixels(ctx, arms.badge, x, 24, 80, 96);
    write(ctx, [PAPER_NAME], CARD_W / 2, 26, 98, INK, 'center');
    rule(126); write(ctx, [weekLine(season, week)], EDGE, 134, 32, SOFT); write(ctx, [PRICE], CARD_W - EDGE, 134, 32, SOFT, 'right'); rule(172);

    let y = 196;
    const beside = portrait(lead, EDGE, y, 260) ? 288 : 0, head = fit(lead.headline, W - beside, 3, [104, 92, 80, 68, 56], measure);
    const under = fit(lead.under, W - beside, 4, [44, 40, 36], measure);
    let at = write(ctx, head.lines, EDGE + beside, y, head.size, INK, 'left', 0.88);
    at = write(ctx, under.lines, EDGE + beside, at + 12, under.size, INK, 'left', 1.02);
    y = Math.max(at, beside ? y + 260 : 0) + 24;

    if (others.length) {
      rule(y); y += 20;
      const gap = 40, wide = (W - gap * (others.length - 1)) / others.length;
      y = Math.max(...others.map((s, i) => {
        const x = EDGE + i * (wide + gap), by = portrait(s, x, y, 104) ? 122 : 0;
        const h = fit(s.headline, wide - by, 3, [52, 46, 40], measure);
        const end = write(ctx, h.lines, x + by, y, h.size, INK, 'left', 0.9);
        return Math.max(write(ctx, wrap(s.under, wide - by, 32, measure), x + by, end + 6, 32, INK, 'left', 1.02), by ? y + 104 : 0);
      })) + 20;
    }
    if (ads.length) {
      rule(y); y += 18;
      const gap = 28, wide = (W - gap * (ads.length - 1)) / ads.length, set = ads.map((a) => wrap(a.text, wide - 28, 28, measure)), tall = Math.max(...set.map((l) => l.length)) * 29 + 22;
      set.forEach((lines, i) => {
        const x = EDGE + i * (wide + gap);
        ctx.strokeStyle = RULE; ctx.lineWidth = 2; ctx.strokeRect(x, y, wide, tall); write(ctx, lines, x + 14, y + 10, 28, SOFT, 'left', 1.02);
      });
      y += tall + 22;
    }
    return foot(ctx, arms, y);
  });
}
