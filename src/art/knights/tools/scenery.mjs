// Draws the scenery tiles the sheet does not include: grass, the sand lane, the tilt rail,
// the crowd stand, the castle wall, a treeline, pavilions and clouds, plus the isometric estate:
// its 6 x 6 ground slab, the keep, the field, stall, tiltyard, riding ring and pell yard, and a tree.
// Each is drawn small and doubled, so its pixels match the weight of the sprite outlines.
import sharp from 'sharp';

const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16), 255];
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Tile {
  constructor(w, h, wrap = false) {
    this.w = w; this.h = h; this.wrap = wrap;
    this.data = Buffer.alloc(w * h * 4);
  }
  set(x, y, colour) {
    if (this.wrap) x = ((x % this.w) + this.w) % this.w;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.data.set(hex(colour), (y * this.w + x) * 4);
  }
  rect(x, y, w, h, colour) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, colour);
  }
  disc(cx, cy, r, colour) {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * 0.6) this.set(cx + i, cy + j, colour);
  }
  get(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h && this.data[(y * this.w + x) * 4 + 3] > 0;
  }
  line(x0, y0, x1, y1, colour) {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    for (let err = dx + dy; ; ) {
      this.set(x0, y0, colour);
      if (x0 === x1 && y0 === y1) return;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  // Fills every pixel whose centre lies inside the polygon. Colour may be a function of (x, y).
  poly(pts, colour) {
    const ys = pts.map(p => p[1]), xs = pts.map(p => p[0]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
        const px = x + 0.5, py = y + 0.5;
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i], [xj, yj] = pts[j];
          if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) this.set(x, y, typeof colour === 'function' ? colour(x, y) : colour);
      }
    }
  }
  // A 2:1 diamond centred on (cx, cy), hw pixels from centre to its side vertices.
  diamond(cx, cy, hw, colour) {
    this.poly([[cx, cy - hw / 2], [cx + hw, cy], [cx, cy + hw / 2], [cx - hw, cy]], colour);
  }
  // An isometric box standing on the diamond centred on (cx, cy). Returns the two face mappers:
  // face(u, v) is the point u pixels along the wall from the front corner and v pixels up.
  box(cx, cy, hw, h, { top, left, right }) {
    const hh = hw / 2;
    const L = (u, v) => [cx - u, cy + hh - u / 2 - v], R = (u, v) => [cx + u, cy + hh - u / 2 - v];
    if (left) this.poly([L(0, 0), L(hw, 0), L(hw, h), L(0, h)], left);
    if (right) this.poly([R(0, 0), R(hw, 0), R(hw, h), R(0, h)], right);
    if (top) this.diamond(cx, cy - h, hw, top);
    return { L, R };
  }
  // A quad drawn on a wall face, from (u0, v0) to (u1, v1) in that face's own coordinates.
  onFace(face, u0, v0, u1, v1, colour) {
    this.poly([face(u0, v0), face(u1, v0), face(u1, v1), face(u0, v1)], colour);
  }
  // Rings everything drawn so far with a one-pixel outline, outside it (or on its edge when inner).
  outline(colour, inner = false) {
    const solid = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) solid.push(this.get(x, y));
    const at = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && solid[y * this.w + x];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const edge = !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1);
      const near = at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1);
      if (inner ? at(x, y) && edge : !at(x, y) && near) this.set(x, y, colour);
    }
    return this;
  }
  // Copies another tile's drawn pixels on top of this one.
  stamp(layer) {
    for (let i = 0; i < this.data.length; i += 4) if (layer.data[i + 3]) layer.data.copy(this.data, i, i, i + 4);
  }
  async save(file) {
    await sharp(this.data, { raw: { width: this.w, height: this.h, channels: 4 } })
      .resize(this.w * 2, this.h * 2, { kernel: 'nearest' }).png({ palette: true, colours: 32, dither: 0, compressionLevel: 9 }).toFile(file);
  }
}

const ink = '#3b2416';

function grass() {
  const t = new Tile(24, 24, true), r = rng(11);
  t.rect(0, 0, 24, 24, '#6ec24b');
  for (let n = 0; n < 26; n++) {
    const x = Math.floor(r() * 24), y = Math.floor(r() * 23);
    t.set(x, y, '#58ad40'); t.set(x, y + 1, '#58ad40');
    if (r() < 0.5) t.set(x + 1, y + 1, '#58ad40');
  }
  for (let n = 0; n < 16; n++) t.set(Math.floor(r() * 24), Math.floor(r() * 24), '#8fd964');
  for (const [x, y, c] of [[5, 6, '#fff6d8'], [17, 15, '#ffd84a'], [11, 20, '#fff6d8']]) t.set(x, y, c);
  return t;
}

function lane() {
  const t = new Tile(24, 12, true), r = rng(5);
  t.rect(0, 0, 24, 12, '#e3c987');
  for (let n = 0; n < 12; n++) t.rect(Math.floor(r() * 24), Math.floor(r() * 12), 2, 1, '#cfb06c');
  for (let n = 0; n < 8; n++) t.set(Math.floor(r() * 24), Math.floor(r() * 12), '#f2dfa8');
  return t;
}

function fence() {
  const t = new Tile(24, 14, true);
  for (const y of [2, 8]) {
    t.rect(0, y, 24, 1, ink);
    t.rect(0, y + 1, 24, 1, '#d49a5c');
    t.rect(0, y + 2, 24, 1, '#a8693a');
    t.rect(0, y + 3, 24, 1, '#7d4826');
    t.rect(0, y + 4, 24, 1, ink);
  }
  t.rect(10, 0, 5, 14, ink);
  t.rect(11, 1, 3, 13, '#a8693a');
  t.rect(11, 1, 1, 13, '#d49a5c');
  t.rect(13, 1, 1, 13, '#7d4826');
  return t;
}

function stands() {
  const t = new Tile(48, 32, true), r = rng(29);
  // Bunting
  t.rect(0, 2, 48, 1, ink);
  const flags = ['#d8433f', '#fff1c9', '#3f6fd0', '#f2bf3f'];
  for (let n = 0; n < 8; n++) {
    const x = n * 6 + 1;
    t.rect(x, 3, 5, 1, flags[n % 4]); t.rect(x + 1, 4, 3, 1, flags[n % 4]); t.rect(x + 2, 5, 1, 1, flags[n % 4]);
  }
  // Three benches of spectators
  const hair = ['#5a3a22', '#2c2330', '#e0b34c', '#b5512e', '#d9d4c8'];
  const skin = ['#f2c9a0', '#e0ab7c', '#9a6644'];
  const cloth = ['#d8433f', '#3f6fd0', '#f2bf3f', '#58ad40', '#fff1c9', '#8d5bb0', '#e58a3c'];
  const pick = list => list[Math.floor(r() * list.length)];
  for (let row = 0; row < 3; row++) {
    const y = 8 + row * 5;
    t.rect(0, y, 48, 5, row % 2 ? '#7a4d2b' : '#8c5a34');
    for (let n = 0; n < 12; n++) {
      const x = n * 4 + (row % 2 ? 2 : 0);
      const h = pick(hair), s = pick(skin), c = pick(cloth);
      t.rect(x, y, 3, 1, h);
      t.rect(x, y + 1, 3, 2, s);
      t.set(x, y + 1, h);
      t.rect(x, y + 3, 3, 2, c);
    }
  }
  // Front boards with hanging cloths
  t.rect(0, 23, 48, 1, ink);
  t.rect(0, 24, 48, 1, '#d7a066');
  t.rect(0, 25, 48, 6, '#b07a47');
  for (let x = 5; x < 48; x += 6) t.rect(x, 25, 1, 6, '#8c5a34');
  t.rect(0, 31, 48, 1, ink);
  for (const [x, c] of [[8, '#d8433f'], [32, '#3f6fd0']]) {
    t.rect(x, 24, 8, 6, ink); t.rect(x + 1, 24, 6, 5, c); t.rect(x + 3, 25, 2, 3, '#f2bf3f');
  }
  return t;
}

function wall() {
  const t = new Tile(32, 26, true);
  t.rect(0, 5, 32, 21, '#bdb6a6');
  for (let x = 0; x < 32; x += 8) {
    t.rect(x, 0, 6, 6, '#4a4440');
    t.rect(x + 1, 1, 4, 5, '#bdb6a6');
    t.rect(x + 1, 1, 4, 1, '#ddd7c8');
  }
  t.rect(0, 5, 32, 1, '#4a4440');
  for (let x = 0; x < 32; x += 8) t.rect(x + 1, 5, 4, 1, '#bdb6a6');
  t.rect(0, 6, 32, 1, '#ddd7c8');
  for (let row = 0; row < 4; row++) {
    const y = 10 + row * 5;
    t.rect(0, y, 32, 1, '#9a9385');
    for (let x = row % 2 ? 4 : 0; x < 32; x += 8) t.rect(x, y - 4, 1, 4, '#9a9385');
  }
  t.rect(0, 24, 32, 2, '#8a8376');
  return t;
}

function trees() {
  const t = new Tile(32, 14, true);
  for (const [x, y, r] of [[3, 8, 6], [12, 7, 6], [20, 9, 5], [27, 7, 6]]) t.disc(x, y, r, '#2f7d3f');
  for (const [x, y, r] of [[3, 7, 5], [12, 6, 5], [20, 8, 4], [27, 6, 5]]) t.disc(x, y, r, '#3f9a4a');
  for (const [x, y] of [[2, 4], [11, 3], [13, 5], [19, 6], [26, 3], [29, 5], [5, 6]]) t.rect(x, y, 2, 1, '#63bd5a');
  t.rect(0, 12, 32, 2, '#2f7d3f');
  return t;
}

function tent(a, b) {
  const t = new Tile(34, 38);
  // Pole and pennant
  t.rect(16, 0, 1, 9, ink);
  t.rect(17, 1, 5, 3, ink); t.rect(17, 1, 4, 2, b === '#fff1c9' ? a : b);
  // Roof
  for (let y = 8; y <= 19; y++) {
    const half = Math.round(((y - 8) / 11) * 14) + 1;
    for (let x = 17 - half; x <= 16 + half; x++) {
      const edge = x === 17 - half || x === 16 + half || y === 8;
      t.set(x, y, edge ? ink : Math.floor((x + 40) / 4) % 2 ? a : b);
    }
  }
  t.rect(2, 20, 30, 1, ink);
  // Walls and door
  t.rect(5, 21, 24, 16, ink);
  for (let x = 6; x < 28; x++) t.rect(x, 21, 1, 15, Math.floor((x + 2) / 4) % 2 ? b : a);
  t.rect(6, 21, 22, 1, '#00000000');
  for (let x = 6; x < 28; x++) t.set(x, 21, Math.floor((x + 2) / 4) % 2 ? '#d9cba6' : shade(a));
  t.rect(14, 27, 6, 10, ink); t.rect(15, 28, 4, 8, '#5b3a2a');
  return t;
}
const shade = c => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.78).toString(16).padStart(2, '0')).join('');

function cloud() {
  const t = new Tile(30, 10);
  for (const [x, y, r] of [[7, 6, 3], [14, 4, 4], [21, 6, 3], [11, 7, 2], [18, 7, 2]]) t.disc(x, y, r, '#ffffff');
  t.rect(5, 8, 19, 1, '#d6efff');
  return t;
}

// The estate screen. Its ground is a 6 x 6 grid of 2:1 diamond tiles, 32 x 16 here and 64 x 32 once
// doubled. Each building stands on the diamond at the foot of its canvas and rises up from it.
const wood = { light: '#d49a5c', mid: '#a8693a', dark: '#7d4826' };
const sand = { light: '#f2dfa8', mid: '#e3c987', dark: '#cfb06c', side: '#b39256' };
const leaf = { dark: '#2f7d3f', mid: '#3f9a4a', light: '#63bd5a' };
const stone = { top: '#ddd7c8', lit: '#bdb6a6', litJoint: '#a59e8f', shade: '#9a9385', shadeJoint: '#857f72', floor: '#6f695f' };

// Draws onto a fresh layer, rings it with ink and lays it over the tile, so each object keeps its own outline.
function inked(t, draw) {
  const layer = new Tile(t.w, t.h);
  draw(layer);
  t.stamp(layer.outline(ink));
}

// Stone courses on a wall face: side -1 for the lower-left face, +1 for the lower-right one.
const masonry = (cx, cy, hw, side, face, joint) => (x, y) => {
  const u = side * (x + 0.5 - cx), v = cy + hw / 2 - u / 2 - (y + 0.5);
  const row = Math.floor(v / 4);
  return Math.floor(v) % 4 === 0 || Math.floor(u + (row % 2) * 3) % 6 === 0 ? joint : face;
};

function estateGround() {
  const t = new Tile(192, 108), r = rng(41);
  const cell = (x, y) => [Math.floor((y + 0.5) / 16 + (x + 0.5 - 96) / 32), Math.floor((y + 0.5) / 16 - (x + 0.5 - 96) / 32)];
  t.diamond(96, 48, 96, (x, y) => { const [gx, gy] = cell(x, y); return (gx + gy) % 2 ? '#62b543' : '#6ec24b'; });
  const lawn = (x, y) => t.get(x, y) && t.get(x - 2, y) && t.get(x + 2, y) && t.get(x, y - 2) && t.get(x, y + 2);
  for (let n = 0; n < 420; n++) {
    const x = Math.floor(r() * 192), y = Math.floor(r() * 96);
    if (!lawn(x, y)) continue;
    t.set(x, y, '#58ad40'); t.set(x, y + 1, '#58ad40');
    if (r() < 0.5) t.set(x + 1, y + 1, '#58ad40');
  }
  for (let n = 0; n < 160; n++) {
    const x = Math.floor(r() * 192), y = Math.floor(r() * 96);
    if (lawn(x, y)) t.set(x, y, '#8fd964');
  }
  for (let n = 0; n < 44; n++) {
    const x = Math.floor(r() * 192), y = Math.floor(r() * 96);
    if (!lawn(x, y)) continue;
    const kind = r();
    if (kind < 0.4) t.set(x, y, '#fff6d8');
    else if (kind < 0.7) t.set(x, y, '#ffd84a');
    else { t.rect(x, y, 2, 1, '#d9d4c8'); t.set(x + 1, y, '#a59e8f'); }
  }
  // The raised edge: a grass lip, then earth with a band of stones, lit on the left face.
  for (let x = 0; x < 192; x++) {
    let top = -1;
    for (let y = 0; y < 108; y++) if (t.get(x, y)) top = y;
    if (top < 0) continue;
    const left = x < 96;
    for (let k = 1; k <= 12; k++) {
      let c = left ? '#b07a47' : '#8c5a34';
      if (k === 1 || (k === 2 && (x * 7) % 5 < 2)) c = left ? '#4f9e3a' : '#3f8a35';
      else if (k >= 6 && k <= 8) c = left ? '#9a6239' : '#7a4d2b';
      t.set(x, top + k, c);
    }
  }
  for (let n = 0; n < 70; n++) {
    const x = Math.floor(r() * 190) + 1, left = x < 96;
    let top = -1;
    for (let y = 0; y < 108; y++) if (t.get(x, y) && t.get(x + 1, y)) top = y;
    const y = top - 12 + 4 + Math.floor(r() * 6);
    if (x === 95 || x === 96) continue;
    t.rect(x, y, 2, 1, left ? '#cfc6b0' : '#9a9385');
    t.set(x + (left ? 1 : 0), y + 1, left ? '#9a9385' : '#6f695f');
  }
  for (let y = 97; y < 107; y++) t.set(96, y, '#6b4226');
  return t.outline(ink, true);
}

function estateField() {
  const t = new Tile(32, 48), r = rng(53);
  inked(t, l => l.box(16, 40, 14, 2, {
    top: (x, y) => (((2 * y - x) % 4) + 4) % 4 === 0 ? '#6b4226' : '#8c5a34',
    left: '#7a4d2b', right: '#5e3a20',
  }));
  const at = (p, q) => [Math.round(16 + 14 * p - 14 * q), Math.round(31 + 7 * p + 7 * q)];
  for (const q of [0.2, 0.52, 0.84]) {
    inked(t, l => {
      for (let p = 0.14; p <= 0.88; p += 4 / 14) {
        const [bx, by] = at(p, q), h = 8 + (r() < 0.4 ? 1 : 0);
        const cols = [[-2, -3, '#f2cf5a'], [-1, -1, '#f2cf5a'], [0, 0, '#e0b03a'], [1, -1, '#d19f32'], [2, -3, '#c3912c']];
        for (const [dx, dh, body] of cols) {
          l.rect(bx + dx, by - h - dh, 1, h + dh, body);
          l.rect(bx + dx, by - 2, 1, 2, '#a87a26');
        }
        for (const [dx, dy] of [[-1, 0], [1, 1], [-2, 3], [0, 3], [2, 4], [-1, 5], [1, 6]]) l.set(bx + dx, by - h + dy, dx > 0 ? '#e0b03a' : '#fbe9a0');
      }
    });
  }
  return t;
}

function estateStall() {
  const t = new Tile(32, 48);
  const post = (l, x, y) => { l.rect(x, y - 21, 1, 21, wood.mid); };
  inked(t, l => post(l, 16, 35));
  inked(t, l => {
    const { L, R } = l.box(17, 40, 10, 7, { top: wood.light, left: wood.mid, right: wood.dark });
    for (let v = 2; v < 7; v += 3) { l.line(...L(1, v).map(Math.round), ...L(9, v).map(Math.round), wood.dark); }
    for (let u = 3; u < 10; u += 3) l.line(...R(u, 1).map(Math.round), ...R(u, 6).map(Math.round), '#6b3d20');
  });
  // Goods on the counter: apples, a cheese and a loaf.
  inked(t, l => {
    l.rect(10, 30, 5, 3, '#c98a4f'); l.rect(10, 30, 5, 1, wood.dark);
    for (const [x, y] of [[10, 29], [12, 28], [14, 29], [11, 27]]) { l.rect(x, y, 2, 2, '#d8433f'); l.set(x, y, '#ff8a7a'); }
  });
  inked(t, l => { l.rect(17, 30, 4, 3, '#f2bf3f'); l.rect(17, 30, 4, 1, '#ffe08a'); l.set(19, 31, '#e0a12a'); });
  inked(t, l => { l.rect(22, 33, 5, 2, wood.light); l.rect(22, 33, 5, 1, '#f2cf8a'); l.set(24, 34, wood.mid); });
  inked(t, l => { post(l, 7, 41); post(l, 17, 46); post(l, 27, 41); });
  // Sacks by the front corner.
  inked(t, l => {
    l.disc(11, 42, 2, sand.mid); l.rect(10, 39, 3, 2, sand.mid); l.set(11, 38, sand.dark);
    l.set(10, 41, sand.light); l.rect(12, 42, 1, 2, sand.dark);
  });
  // A striped awning with a scalloped valance along its two front edges.
  inked(t, l => {
    const stripe = (x, y) => (Math.floor((x - 2 * y + 200) / 4) % 2 ? '#d8433f' : '#fff1c9');
    l.poly([[16, 8], [30, 18], [16, 25], [2, 18]], stripe);
    for (let x = 2; x < 30; x++) {
      const y = x < 16 ? 18 + Math.floor((x - 2) / 2) : 25 - Math.ceil((x - 16) / 2);
      const drop = 2 + ((x + 1) % 4 < 2 ? 1 : 0);
      for (let k = 1; k <= drop; k++) l.set(x, y + k, Math.floor(x / 4) % 2 ? '#b5362f' : '#e8dcb5');
    }
  });
  return t;
}

function estateTiltyard() {
  const t = new Tile(32, 48);
  inked(t, l => l.box(16, 40, 13, 1, { top: (x, y) => ((x * 5 + y * 3) % 11 === 0 ? sand.dark : sand.mid), left: sand.dark, right: sand.side }));
  // The quintain: post, pivoting arm, shield target on one end, sandbag on the other.
  inked(t, l => {
    l.rect(15, 21, 2, 20, wood.mid); l.rect(15, 21, 1, 20, wood.light);
    l.rect(13, 39, 6, 2, wood.dark);
    l.line(5, 25, 27, 15, wood.dark); l.line(5, 24, 27, 14, wood.light);
    l.rect(14, 18, 4, 3, wood.dark); l.rect(15, 18, 2, 1, '#f2bf3f');
    l.line(26, 15, 26, 20, '#e3c987');
    l.rect(24, 21, 5, 7, '#a8693a'); l.rect(24, 21, 2, 6, '#c98a4f'); l.rect(25, 20, 3, 1, '#7d4826');
  });
  inked(t, l => {
    l.disc(6, 26, 4, '#fff1c9'); l.disc(6, 26, 3, '#d8433f'); l.disc(6, 26, 1, '#f2bf3f'); l.set(5, 24, '#ff8a7a');
  });
  // A short bit of rail fence across the front-right corner.
  inked(t, l => {
    for (const [x, y] of [[18, 45], [23, 43], [28, 40]]) l.rect(x, y - 5, 1, 5, wood.mid);
    l.line(18, 41, 28, 36, wood.light);
  });
  return t;
}

function estateRing() {
  const t = new Tile(32, 48);
  // A rounded diamond: an oval squared off enough to fill the tile without crossing its edges.
  const shape = (x, y, rx, ry) => Math.abs((x + 0.5 - 16) / rx) ** 1.4 + Math.abs((y + 0.5 - 40) / ry) ** 1.4;
  const along = (a, rx, ry) => {
    const c = Math.cos(a), s = Math.sin(a);
    return [16 + rx * Math.sign(c) * Math.abs(c) ** (2 / 1.4), 40 + ry * Math.sign(s) * Math.abs(s) ** (2 / 1.4)];
  };
  inked(t, l => {
    for (let y = 0; y < 48; y++) for (let x = 0; x < 32; x++) {
      const d = shape(x, y, 12.5, 6.25);
      if (d <= 1) l.set(x, y, d > 0.86 ? sand.side : d > 0.45 && d < 0.7 ? sand.dark : (x * 3 + y * 7) % 13 === 0 ? sand.dark : sand.mid);
    }
  });
  const rail = (l, front) => {
    for (let a = Math.PI / 6; a < 2 * Math.PI; a += Math.PI / 3) {
      const [x, y] = along(a, 12, 6);
      if (y >= 40 === front) l.rect(Math.round(x), Math.round(y) - 5, 1, 5, wood.mid);
    }
    for (let a = 0; a < 2 * Math.PI; a += 0.02) {
      const [x, y] = along(a, 12, 6);
      if (y >= 40 === front) l.set(Math.round(x), Math.round(y) - 4, '#fff1c9');
    }
  };
  inked(t, l => rail(l, false));
  // One striped jump pole across the middle.
  inked(t, l => {
    l.rect(10, 36, 1, 6, wood.mid); l.rect(22, 31, 1, 6, wood.mid);
    for (let x = 10; x <= 22; x++) {
      const y = 37 - Math.round((x - 10) / 2.4), c = Math.floor((x - 10) / 2) % 2 ? '#fff1c9' : '#d8433f';
      l.set(x, y, c); l.set(x, y + 1, c === '#d8433f' ? '#a8322f' : '#d9cba6');
    }
  });
  inked(t, l => rail(l, true));
  return t;
}

function estatePell() {
  const t = new Tile(32, 48);
  inked(t, l => l.box(16, 40, 13, 1, { top: (x, y) => ((x * 7 + y * 5) % 9 === 0 ? sand.side : sand.dark), left: sand.side, right: '#9a7a45' }));
  // The weapon rack, behind and to the right.
  inked(t, l => {
    l.rect(19, 30, 1, 9, wood.mid); l.rect(27, 34, 1, 7, wood.mid);
    l.line(19, 32, 27, 36, wood.light);
    l.rect(22, 25, 1, 12, '#d9d4c8'); l.set(22, 25, '#ffffff'); l.rect(21, 30, 3, 1, '#f2bf3f'); l.rect(22, 31, 1, 2, wood.dark);
  });
  inked(t, l => {
    l.rect(24, 32, 5, 5, '#3f6fd0'); l.rect(25, 37, 3, 1, '#3f6fd0'); l.set(26, 38, '#3f6fd0');
    l.rect(24, 32, 5, 1, '#7aa2ec'); l.rect(26, 33, 1, 4, '#f2bf3f'); l.rect(25, 34, 3, 1, '#f2bf3f');
  });
  // The pell: a post, a straw-stuffed body with a painted target, sack head and stick arms.
  inked(t, l => {
    l.rect(11, 30, 2, 12, wood.mid); l.rect(11, 30, 1, 12, wood.light); l.rect(9, 40, 6, 2, wood.dark);
    l.rect(4, 24, 16, 2, wood.mid); l.rect(4, 24, 16, 1, wood.light);
    for (let y = 21; y <= 33; y++) {
      const half = y < 23 ? 3 : y > 30 ? 3 : 4;
      for (let x = 12 - half; x < 12 + half; x++) l.set(x, y, x < 11 ? '#f2cf5a' : x > 13 ? '#c3912c' : '#e0b03a');
    }
    l.rect(8, 26, 8, 1, '#a8693a');
    l.disc(12, 29, 2, '#fff1c9'); l.disc(12, 29, 1, '#d8433f'); l.set(12, 29, '#fff1c9');
    l.disc(12, 17, 3, sand.mid); l.rect(10, 15, 2, 2, sand.light); l.rect(14, 17, 1, 2, sand.dark);
    l.rect(10, 20, 5, 1, '#a8693a');
    l.set(11, 13, '#f2cf5a'); l.set(13, 13, '#f2cf5a'); l.set(12, 12, '#e0b03a');
  });
  return t;
}

function estateTree() {
  const t = new Tile(32, 48);
  inked(t, l => {
    l.rect(14, 30, 4, 11, wood.mid); l.rect(14, 30, 1, 11, wood.light); l.rect(17, 30, 1, 11, wood.dark);
    l.rect(12, 40, 2, 1, wood.dark); l.rect(18, 40, 2, 1, wood.dark);
    for (const [x, y, rr] of [[9, 23, 5], [23, 23, 5], [16, 14, 6], [16, 25, 6], [11, 16, 4], [21, 16, 4]]) l.disc(x, y, rr, leaf.dark);
    for (const [x, y, rr] of [[9, 22, 4], [22, 22, 3], [15, 14, 5], [16, 22, 5], [11, 16, 3], [20, 16, 3]]) l.disc(x, y, rr, leaf.mid);
    for (const [x, y, rr] of [[13, 11, 2], [8, 19, 1], [17, 18, 1], [10, 14, 1]]) l.disc(x, y, rr, leaf.light);
    for (const [x, y] of [[19, 11], [7, 22], [14, 21], [22, 19]]) l.rect(x, y, 2, 1, leaf.light);
    for (const [x, y] of [[12, 25], [20, 26], [17, 13]]) l.set(x, y, '#d8433f');
  });
  return t;
}

function estateKeep() {
  const t = new Tile(64, 96);
  // The tower at the back, with battlements and a flag.
  const tower = { cx: 32, cy: 64, hw: 11, h: 44 };
  inked(t, l => {
    const { cx, cy, hw, h } = tower;
    const { L, R } = l.box(cx, cy, hw, h + 4, {
      left: masonry(cx, cy, hw, -1, stone.lit, stone.litJoint), right: masonry(cx, cy, hw, 1, stone.shade, stone.shadeJoint), top: stone.top,
    });
    // A parapet: the walk inside, its back walls, and merlons standing up round the rim.
    l.diamond(cx, cy - h - 4, hw - 2, stone.floor);
    l.poly([[cx - hw + 2, cy - h - 4], [cx, cy - h - 4 - (hw - 2) / 2], [cx, cy - h - (hw - 2) / 2], [cx - hw + 2, cy - h]], stone.shade);
    l.poly([[cx, cy - h - 4 - (hw - 2) / 2], [cx + hw - 2, cy - h - 4], [cx + hw - 2, cy - h], [cx, cy - h - (hw - 2) / 2]], stone.lit);
    const back = (f, side) => [cx + side * hw * (1 - f), cy - h - 4 - (hw / 2) * f];
    for (const [f0, f1] of [[0, 0.2], [0.4, 0.6], [0.8, 1]]) for (const side of [-1, 1]) {
      const a = back(f0, side), b = back(f1, side);
      l.poly([a, b, [b[0], b[1] - 3], [a[0], a[1] - 3]], side < 0 ? stone.shade : stone.lit);
    }
    for (const [u0, u1] of [[0, 2.5], [4.5, 6.5], [8.5, 11]]) {
      l.onFace(L, u0, h + 4, u1, h + 7, stone.lit); l.onFace(R, u0, h + 4, u1, h + 7, stone.shade);
      l.onFace(L, u0, h + 6, u1, h + 7, stone.top); l.onFace(R, u0, h + 6, u1, h + 7, stone.top);
      if (u1 < hw) { l.onFace(L, u1 - 1, h + 4, u1, h + 6, stone.litJoint); l.onFace(R, u1 - 1, h + 4, u1, h + 6, stone.shadeJoint); }
    }
    l.onFace(L, 4, 28, 6, 33, ink); l.onFace(R, 4, 28, 6, 33, ink); l.onFace(L, 4, 14, 6, 19, ink);
    l.rect(cx, cy - h - 18, 1, 16, wood.dark);
    l.rect(cx + 1, cy - h - 18, 7, 4, '#3f6fd0'); l.rect(cx + 1, cy - h - 14, 5, 1, '#3f6fd0');
    l.rect(cx + 3, cy - h - 17, 2, 2, '#f2bf3f');
  });
  // The hall: stone walls under a red gable roof, door in the gable end, windows down the long side.
  inked(t, l => {
    const c = { cx: 32, cy: 82, hw: 24, h: 18 };
    const { L, R } = l.box(c.cx, c.cy, c.hw, c.h, {
      left: masonry(c.cx, c.cy, c.hw, -1, stone.lit, stone.litJoint), right: masonry(c.cx, c.cy, c.hw, 1, stone.shade, stone.shadeJoint),
    });
    const eaveY = c.cy - c.h; // 64
    l.poly([[20, 44], [44, 56], [56, eaveY], [32, eaveY - 12]], '#9e302c');
    l.poly([[32, eaveY + 12], [56, eaveY], [44, 56]], masonry(c.cx, c.cy, c.hw, 1, stone.shade, stone.shadeJoint));
    l.poly([[6, eaveY + 2], [32, eaveY + 15], [44, 56], [19, 43]], (x, y) => {
      const s = Math.floor(y + 0.5 - (x + 0.5) / 2);
      return s < 37 ? '#f07a5a' : s % 3 === 0 ? '#b53a35' : '#d8433f';
    });
    l.line(32, eaveY + 15, 44, 56, '#8e2a27'); l.line(19, 43, 44, 56, '#f7a383');
    // Door with a step, and a round window in the gable.
    l.onFace(R, 8, 0, 15, 11, ink); l.onFace(R, 9, 0, 14, 10, wood.dark); l.onFace(R, 9, 0, 11, 10, wood.mid);
    l.onFace(R, 13, 4, 14, 6, '#f2bf3f');
    l.onFace(R, 9, 19, 13, 23, ink); l.onFace(R, 10, 20, 12, 22, '#ffe08a');
    // Windows with lit glass and a sill.
    for (const u of [5, 13]) {
      l.onFace(L, u, 6, u + 5, 13, ink); l.onFace(L, u + 1, 7, u + 4, 12, '#5b8fd0');
      l.onFace(L, u + 1, 10, u + 2, 12, '#a6d0f2'); l.onFace(L, u, 5, u + 5, 6, stone.top);
    }
    l.onFace(R, 18, 7, 21, 12, ink); l.onFace(R, 19, 8, 20, 11, '#5b8fd0');
  });
  return t;
}

export async function drawScenery(dest) {
  await grass().save(dest('grass'));
  await lane().save(dest('lane'));
  await fence().save(dest('fence'));
  await stands().save(dest('stands'));
  await wall().save(dest('wall'));
  await trees().save(dest('trees'));
  await tent('#d8433f', '#fff1c9').save(dest('tent-red'));
  await tent('#3f6fd0', '#fff1c9').save(dest('tent-blue'));
  await cloud().save(dest('cloud'));
  await estateGround().save(dest('estate-ground'));
  await estateKeep().save(dest('estate-keep'));
  await estateField().save(dest('estate-field'));
  await estateStall().save(dest('estate-stall'));
  await estateTiltyard().save(dest('estate-tiltyard'));
  await estateRing().save(dest('estate-ring'));
  await estatePell().save(dest('estate-pell'));
  await estateTree().save(dest('estate-tree'));
  return 17;
}
