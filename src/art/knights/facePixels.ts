// Turn small details on loose equipment with the rest of the hat.
import type { Brush } from './brush';

// Brush.grid keeps letters upright. A face needs to lie on its side during
// a tumble. Turn the whole pattern at once to preserve single-pixel details.
export function faceGrid(b: Brush, rows: readonly string[], palette: Record<string, number>, x: number, y: number): void {
  const [x0, y0] = b.p(0, 0), [x1, y1] = b.p(1, 0);
  const dx = x1 - x0, dy = y1 - y0;
  if (dx >= Math.abs(dy)) return b.grid(rows, palette, x, y);
  const w = rows[0].length, h = rows.length;
  const side = Math.abs(dy) > Math.abs(dx);
  const turned: string[] = [];
  for (let j = 0; j < (side ? w : h); j++) {
    let row = '';
    for (let i = 0; i < (side ? h : w); i++) {
      row += !side ? rows[h - 1 - j][w - 1 - i] : dy < 0 ? rows[i][w - 1 - j] : rows[h - 1 - i][j];
    }
    turned.push(row);
  }
  b.grid(turned, palette, x, y);
}
