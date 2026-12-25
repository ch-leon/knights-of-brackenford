// Visible work on the village lots. Use the village clock only, including for
// the instant when a visitor is replaced, goes to sleep or loses a partner.
import type { Task } from '../../art/knights/village/work';
import type { Placed } from '../../knights/village';
import { gridToScreen } from '../../world/iso';
import type { Actor } from './villageCast';

export interface Work { task: Task; frame: number; phase: number; lot: Placed; still: boolean }
const period: Record<Task, number> = { bow: 2100, hammer: 1450, feed: 2250, strike: 1500, block: 1500, drill: 1860 };
const frameAt = (p: number): number => p < 0.16 ? 0 : p < 0.28 ? 1 : p < 0.41 ? 2 : p < 0.52 ? 3 : p < 0.61 ? 4 : p < 0.76 ? 5 : 6;

export function workAt(actors: readonly Actor[], buildings: readonly Placed[], ms: number, still: boolean, away: ReadonlySet<string>, moving?: number): Map<Actor, Work> {
  const active = actors.filter((a) => a.at !== null && a.at !== moving && !a.indoors && !a.asleep && a.state !== 'walk' && !away.has(a.id));
  const work = new Map<Actor, Work>();
  for (const a of active) {
    const lot = buildings.find((b) => b.uid === a.at);
    if (!lot) continue;
    let task: Task;
    switch (lot.id) {
      case 'archeryButts': task = 'bow'; break;
      case 'stables': task = 'feed'; break;
      case 'smithy': task = 'hammer'; break;
      case 'sparringRing': {
        // The extra banner place is behind the fighting line. It always
        // practises the guard rather than striking at the other two.
        const pair = a.spot < 2 && active.some((b) => b.at === a.at && b.spot === 1 - a.spot);
        const leading = still ? 0 : Math.floor(ms / period.strike) % 2;
        task = !pair ? 'drill' : a.spot === leading ? 'strike' : 'block';
        break;
      }
      default: continue;
    }
    // Each station has its own turn. A new pair of smiths never bring both
    // hammers down together. The partners share one beat and trade places.
    const paired = task === 'strike' || task === 'block';
    const offset = ((a.id.charCodeAt(1) || 0) + a.id.charCodeAt(0)) % 10 / 100;
    const stagger = paired ? 0 : offset + a.spot / (task === 'hammer' ? 2 : task === 'bow' ? 4 : 3);
    const phase = still ? (task === 'bow' ? 0.46 : 0.55) : (ms / period[task] + stagger) % 1;
    work.set(a, { task, phase, frame: frameAt(phase), lot, still });
  }
  return work;
}

/** Centre of the painted target in buildings.ts. The banner archer shares
 * the middle lane, standing back from the line. */
export function targetAt(lot: Placed, spot: number) {
  const lane = [0, 1, 2, 1][spot]!;
  const p = gridToScreen(lot.gx + (lane === 1 ? 15 : 17) / 32, lot.gy + (12 + lane * 20) / 32);
  return { x: p.x, y: p.y - 10 };
}

type Ctx = CanvasRenderingContext2D;
function contact(ctx: Ctx, x: number, y: number, p: number, warm: boolean): void {
  if (p < 0 || p >= 1) return;
  ctx.fillStyle = warm ? '#ffab32' : '#ffdc64';
  for (const [i, dx] of [-1, -0.45, 0.6, 1].entries()) {
    const left = x + Math.round(dx * (4 + p * 8)), top = y - Math.round((1.4 - Math.abs(dx)) * (4 + 11 * p));
    ctx.fillRect(left, top, 2, 2);
    ctx.fillStyle = i % 2 ? '#fffde0' : '#ffd05b';
  }
}

/** The animal is part of its stall, with room for a third head when the
 * centre door is in use. At the bite it leans out over the half-door. */
function horse(ctx: Ctx, slot: number, bite: number): void {
  const grey = slot === 2, bay = slot === 0;
  const colours: Record<string, string> = {
    m: grey ? '#72657c' : '#35212b', h: grey ? '#dce2ee' : bay ? '#a65b33' : '#d18e53',
    k: '#201822', n: grey ? '#a7a3b6' : '#663627', w: '#fff2d9',
  };
  // The static heads look out over the doors. Turn towards the food,
  // with the neck covering the original head as the nose dips.
  const rows = ['.mk..mk.....', '.mhmhhh.....', 'mmhhhhwhh...', 'mmhhkhhwwh..', 'mmhhhhhhhwnk', '.mhhhhhhhnnn', '..hhhhhhkkk.', '..hhhhhh....', '..hhhhhh....'];
  ctx.save();
  ctx.translate(22 - bite, -17 + bite); ctx.scale(-1, 1);
  for (let y = 0; y < rows.length; y++) for (const [x, c] of [...rows[y]!].entries()) {
    if (c === '.') continue;
    ctx.fillStyle = colours[c]!; ctx.fillRect(x, y, 1, 1);
  }
  ctx.restore();
}

/** Draw in the visitor's facing, local to their boots, at the same depth
 * as the person. A nearer roof hides the whole action, even after dusk. */
export function drawWork(ctx: Ctx, a: Actor, w: Work): void {
  const { task, phase, still } = w;
  if (task === 'feed') {
    horse(ctx, a.spot, w.frame === 4 ? 2 : w.frame === 3 || w.frame === 5 ? 1 : 0);
  } else if (!still && task === 'bow' && phase >= 0.52 && phase < 0.9) {
    const from = gridToScreen(a.gx, a.gy), to = targetAt(w.lot, a.spot);
    const p = Math.min(1, (phase - 0.52) / 0.18), dx = (a.right ? 1 : -1) * (to.x - Math.round(from.x)), dy = to.y - Math.round(from.y);
    const x = Math.round(12 + (dx - 12) * p), y = Math.round(-19 + (dy + 19) * p - 4 * p * (1 - p) * 4);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(dy + 19 - 16 * (1 - 2 * p), dx - 12));
    ctx.fillStyle = '#4a241a'; ctx.fillRect(-12, -1, 13, 2);
    ctx.fillStyle = '#ffdc83'; ctx.fillRect(-11, -1, 10, 1);
    ctx.fillStyle = '#fffef2'; ctx.fillRect(-13, -2, 3, 3); ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
    contact(ctx, x, y, (phase - 0.70) / 0.13, false);
  } else if (task === 'hammer') {
    ctx.fillStyle = '#ee5924'; ctx.fillRect(14, -9, 8, 2);
    ctx.fillStyle = '#ffe379'; ctx.fillRect(16, -9, 4, 1);
    if (!still) contact(ctx, 18, -8, (phase - 0.52) / 0.14, true);
  } else if (!still && task === 'strike') {
    contact(ctx, 20, -18, (phase - 0.52) / 0.14, false);
  }
}
