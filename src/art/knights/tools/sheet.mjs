// Shared helpers for cutting sprites out of the reference sheet, docs/knights/chibi-order-sheet.jpg.
// The sheet is a flat JPEG: sprites sit on a slate-blue panel with a soft ground shadow.
import sharp from 'sharp';

const PANEL = [70, 98, 120];
const SHADOW = [55, 77, 98];
const near = (r, g, b, [R, G, B], tol) => (r - R) ** 2 + (g - G) ** 2 + (b - B) ** 2 <= tol * tol;

export async function loadSheet(file) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

// Returns { w, h, rgb, alpha } for a box, with the panel and ground shadow knocked out.
export function cutout(sheet, [x0, y0, x1, y1]) {
  const w = x1 - x0, h = y1 - y0;
  const rgb = new Uint8Array(w * h * 3);
  const panel = new Uint8Array(w * h); // 1 = looks like panel, 2 = very close to panel
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const s = ((y + y0) * sheet.width + x + x0) * 3, d = (y * w + x) * 3;
      const r = (rgb[d] = sheet.data[s]), g = (rgb[d + 1] = sheet.data[s + 1]), b = (rgb[d + 2] = sheet.data[s + 2]);
      if (near(r, g, b, PANEL, 40) || near(r, g, b, SHADOW, 30)) panel[y * w + x] = near(r, g, b, PANEL, 20) ? 2 : 1;
    }
  }
  // Flood the panel in from the box edge. Dark outlines stop it at each sprite.
  const alpha = new Uint8Array(w * h).fill(255);
  const stack = [];
  const push = (x, y) => {
    const i = y * w + x;
    if (x >= 0 && y >= 0 && x < w && y < h && alpha[i] && panel[i]) { alpha[i] = 0; stack.push(i); }
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (stack.length) {
    const i = stack.pop(), x = i % w, y = (i - x) / w;
    push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
  }
  // Panel seen through gaps (between an arm and the body) is enclosed, so the flood misses it.
  for (const part of components(w, h, i => alpha[i] && panel[i] === 2)) {
    if (part.pixels.length >= 12) for (const i of part.pixels) alpha[i] = 0;
  }
  return { w, h, rgb, alpha };
}

export function components(w, h, inside) {
  const seen = new Uint8Array(w * h), found = [];
  for (let start = 0; start < w * h; start++) {
    if (seen[start] || !inside(start)) continue;
    const pixels = [start];
    let box = [w, h, 0, 0];
    seen[start] = 1;
    for (let n = 0; n < pixels.length; n++) {
      const i = pixels[n], x = i % w, y = (i - x) / w;
      box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x + 1), Math.max(box[3], y + 1)];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy, j = Y * w + X;
        if (X >= 0 && Y >= 0 && X < w && Y < h && !seen[j] && inside(j)) { seen[j] = 1; pixels.push(j); }
      }
    }
    found.push({ pixels, box });
  }
  return found;
}

// Keep the main figure and anything touching it; drop dust, sparkles and stray specks.
export function isolate(cut, keep = 1) {
  const parts = components(cut.w, cut.h, i => cut.alpha[i]).sort((a, b) => b.pixels.length - a.pixels.length);
  const alpha = new Uint8Array(cut.w * cut.h);
  let box = [cut.w, cut.h, 0, 0];
  for (const part of parts.slice(0, keep)) {
    for (const i of part.pixels) alpha[i] = 255;
    box = [Math.min(box[0], part.box[0]), Math.min(box[1], part.box[1]), Math.max(box[2], part.box[2]), Math.max(box[3], part.box[3])];
  }
  return { ...cut, alpha, box };
}

// Edge pixels are a JPEG blend of outline and panel. Shave them so no blue fringe survives.
export function shave(cut, rounds = 1) {
  let alpha = cut.alpha;
  for (let n = 0; n < rounds; n++) {
    const next = Uint8Array.from(alpha);
    for (let y = 0; y < cut.h; y++) for (let x = 0; x < cut.w; x++) {
      const i = y * cut.w + x;
      if (!alpha[i]) continue;
      if (!x || !y || x === cut.w - 1 || y === cut.h - 1 || !alpha[i - 1] || !alpha[i + 1] || !alpha[i - cut.w] || !alpha[i + cut.w]) next[i] = 0;
    }
    alpha = next;
  }
  return { ...cut, alpha };
}

export function toRgba(cut, box = cut.box ?? [0, 0, cut.w, cut.h]) {
  const [x0, y0, x1, y1] = box, w = x1 - x0, h = y1 - y0;
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = (y + y0) * cut.w + x + x0, d = (y * w + x) * 4;
    out[d] = cut.rgb[s * 3]; out[d + 1] = cut.rgb[s * 3 + 1]; out[d + 2] = cut.rgb[s * 3 + 2]; out[d + 3] = cut.alpha[s];
  }
  return { data: out, w, h };
}

// Halve to the sheet's real pixel size, then snap alpha so edges stay hard.
export async function pixelate({ data, w, h }, scale = 0.5) {
  const W = Math.max(1, Math.round(w * scale)), H = Math.max(1, Math.round(h * scale));
  const { data: small } = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .resize(W, H, { kernel: 'lanczos3', fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  for (let i = 3; i < small.length; i += 4) small[i] = small[i] >= 128 ? 255 : 0;
  return { data: small, w: W, h: H };
}

export const png = ({ data, w, h }, colours = 48) =>
  sharp(data, { raw: { width: w, height: h, channels: 4 } }).png({ palette: true, colours, dither: 0, compressionLevel: 9 });
