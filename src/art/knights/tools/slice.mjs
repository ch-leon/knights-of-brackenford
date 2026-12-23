// Cuts the reference sheet into the sprites in ../assets/. Imported from the standalone prototype;
// see ../README.md for how to run it. It overwrites, never deletes, and takes an output folder:
//   node src/art/knights/tools/slice.mjs [folder]
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { loadSheet, cutout, isolate, shave, toRgba, pixelate, png } from './sheet.mjs';
import { drawScenery } from './scenery.mjs';

const SHEET = fileURLToPath(new URL('../../../../docs/knights/chibi-order-sheet.jpg', import.meta.url));
const assets = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL('../assets', import.meta.url));
const sheet = await loadSheet(SHEET);

// Boxes are generous; each figure is trimmed to its own outline. Found with discover.mjs.
const figures = {
  idle: [68, 165, 200, 379], 'run-1': [216, 167, 367, 376], 'run-2': [371, 166, 510, 378], 'run-3': [519, 166, 655, 377],
  block: [675, 184, 869, 378], slash: [885, 172, 1067, 377], lance: [1094, 175, 1330, 377], crossbow: [1331, 190, 1500, 377],
  camp: [1531, 192, 1763, 381], cheer: [1775, 155, 1933, 378],
  juggernaut: [880, 476, 1024, 653], 'juggernaut-back': [1024, 480, 1148, 652], skirmisher: [1174, 498, 1310, 652],
  'skirmisher-back': [1310, 499, 1416, 651], commander: [1422, 482, 1561, 651], 'commander-back': [1561, 477, 1697, 660],
  squire: [1711, 490, 1821, 652], page: [1833, 503, 1940, 652],
  lionheart: [897, 763, 986, 913], royal: [1032, 763, 1120, 913], templar: [1167, 769, 1255, 913], emerald: [1301, 763, 1390, 913],
  dragon: [1433, 762, 1527, 913], shadow: [1571, 763, 1659, 913], silverwing: [1706, 765, 1794, 913], hedge: [1841, 766, 1927, 913],
  'gear-sword': [59, 994, 150, 1086], 'gear-shield': [161, 993, 238, 1085], 'gear-lance': [249, 993, 341, 1086],
  'gear-crossbow': [346, 998, 433, 1086], 'gear-helm': [449, 994, 521, 1085], 'gear-gauntlet': [538, 995, 619, 1085],
  'gear-chalice': [638, 994, 708, 1085], 'gear-potion': [735, 994, 800, 1084], 'gear-key': [821, 995, 903, 1084],
  'gear-horn': [912, 1007, 1001, 1073], 'gear-horseshoe': [1013, 999, 1090, 1080],
  'stat-speed': [1166, 984, 1243, 1056], 'stat-defense': [1306, 981, 1375, 1056], 'stat-strength': [1445, 983, 1508, 1056],
  'stat-melee': [1574, 983, 1653, 1056], 'stat-archery': [1711, 983, 1788, 1056], 'stat-piety': [1854, 982, 1917, 1056],
};
// Framed portraits are plain rectangles: the parchment window above each name banner.
const cards = {
  paladin: [0, 0], squire: [1, 0], archer: [2, 0], templar: [3, 0],
  crusader: [0, 1], berserker: [1, 1], cleric: [2, 1], commander: [3, 1],
};

// The sheet draws its rows at different sizes. These bring the household to one scale: the elf tallest, the squire smallest.
const sizes = { juggernaut: 0.47, emerald: 0.63, silverwing: 0.63, page: 0.45, templar: 0.58, dragon: 0.58, royal: 0.58, lionheart: 0.58 };
const out = {};
for (const [name, box] of Object.entries(figures)) {
  out[name] = await pixelate(toRgba(shave(isolate(cutout(sheet, box)))), sizes[name] ?? 0.5);
}
for (const [name, [col, row]] of Object.entries(cards)) {
  const x = 76 + col * 193.6, y = 507 + row * 226;
  const w = 144, h = 144;
  const data = await sharp(SHEET)
    .extract({ left: Math.round(x), top: Math.round(y), width: w, height: h }).ensureAlpha().raw().toBuffer();
  out['card-' + name] = await pixelate({ data, w, h });
}


// Recolour the red livery (plume, tabard, lance stripes) to a house colour. Gold trim, skin and steel keep their hue.
function livery(sprite, hue, sat = 1, val = 1, keep = null) {
  const data = Buffer.from(sprite.data);
  for (let i = 0; i < data.length; i += 4) {
    const px = (i / 4) % sprite.w, py = Math.floor(i / 4 / sprite.w);
    if (keep && px >= keep[0] && py >= keep[1] && px < keep[2] && py < keep[3]) continue;
    const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (!data[i + 3] || d < 0.18 || max !== r) continue;
    const h = ((((g - b) / d) % 6) + 6) % 6 * 60;
    if (h > 14 && h < 342) continue;
    const s = Math.min(1, (d / max) * sat), v = Math.min(1, max * val);
    const c = v * s, x = c * (1 - Math.abs(((hue / 60) % 2) - 1)), m = v - c;
    const [R, G, B] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(hue / 60) % 6];
    data[i] = Math.round((R + m) * 255); data[i + 1] = Math.round((G + m) * 255); data[i + 2] = Math.round((B + m) * 255);
  }
  return { ...sprite, data };
}
const houses = { teal: [172, 1, 0.82], ruby: [346, 1, 0.92], azure: [216, 0.95, 0.95], silverwind: [284, 0.8, 0.85] };

// Four cells in row-major order, feet on a shared baseline. The lance pose bounces like a gallop.
async function strip(sprite, cellW, cellH, lifts) {
  const img = await sharp(sprite.data, { raw: { width: sprite.w, height: sprite.h, channels: 4 } }).png().toBuffer();
  const layers = lifts.map((lift, n) => ({
    input: img,
    left: (n % 2) * cellW + Math.round((cellW - sprite.w) / 2),
    top: Math.floor(n / 2) * cellH + cellH - sprite.h - 6 - lift,
  }));
  const { data } = await sharp({ create: { width: cellW * 2, height: cellH * 2, channels: 4, background: '#0000' } })
    .composite(layers).raw().toBuffer({ resolveWithObject: true });
  return { data, w: cellW * 2, h: cellH * 2 };
}

// name in the game -> sprite cut from the sheet
const cast = {
  torra: 'juggernaut', cael: 'emerald', pip: 'page', iri: 'silverwing',
  'card-torra': 'card-crusader', 'card-cael': 'card-archer', 'card-pip': 'card-squire', 'card-iri': 'card-paladin',
  camp: 'camp', cup: 'gear-chalice',
  hesper: 'templar', bram: 'dragon', osric: 'royal', aldous: 'lionheart',
  'card-hesper': 'card-templar', 'card-bram': 'card-berserker', 'card-osric': 'card-cleric', 'card-aldous': 'card-commander',
  'stat-strength': 'stat-strength', 'stat-speed': 'stat-speed', 'stat-defense': 'stat-defense',
  'stat-melee': 'stat-melee', 'stat-archery': 'stat-archery', 'stat-piety': 'stat-piety',
};
const standing = ['torra', 'cael', 'pip', 'iri', 'hesper', 'bram', 'osric', 'aldous'];
// Standing figures share one canvas height, feet on the bottom edge, so one CSS height gives them one pixel size.
async function stand(sprite, height = 92) {
  const img = await sharp(sprite.data, { raw: { width: sprite.w, height: sprite.h, channels: 4 } }).png().toBuffer();
  const { data } = await sharp({ create: { width: sprite.w, height, channels: 4, background: '#0000' } })
    .composite([{ input: img, left: 0, top: height - sprite.h }]).raw().toBuffer({ resolveWithObject: true });
  return { data, w: sprite.w, h: height };
}
const shipped = {};
for (const [name, from] of Object.entries(cast)) shipped[name] = standing.includes(name) ? await stand(out[from]) : out[from];
for (const [house, [hue, sat, val]] of Object.entries(houses)) {
  shipped['tilt-' + house] = await strip(livery(out.lance, hue, sat, val), 144, 128, [0, 3, 5, 2]);
  if (house !== 'silverwind') shipped['cheer-' + house] = livery(out.cheer, hue, sat, val, [24, 34, 54, 54]); // the laughing mouth stays red
}
const used = new Set(Object.values(cast).concat('lance', 'cheer'));

// Which folder a sprite belongs in, and the name it has there.
function dest(name) {
  const [group, file] = name.startsWith('card-') ? ['portraits', name.slice(5)]
    : name.startsWith('stat-') || name.startsWith('gear-') ? ['icons', name]
    : name === 'cup' ? ['icons', 'gear-chalice']
    : name.startsWith('estate-') ? ['estate', name]
    : standing.includes(name) ? ['standing', name]
    : ['grass', 'lane', 'fence', 'stands', 'wall', 'trees', 'tent-red', 'tent-blue', 'cloud'].includes(name) ? ['scenery', name]
    : ['actions', name];
  return `${assets}/${group}/${file}.png`;
}
for (const group of ['standing', 'portraits', 'actions', 'icons', 'estate', 'scenery']) await mkdir(`${assets}/${group}`, { recursive: true });
for (const [name, sprite] of Object.entries(shipped)) await png(sprite, name.startsWith('card-') ? 96 : 48).toFile(dest(name));
for (const [name, sprite] of Object.entries(out)) if (!used.has(name)) await png(sprite, name.startsWith('card-') ? 96 : 48).toFile(dest(name));
const tiles = await drawScenery(dest);
console.log(Object.keys(shipped).length, 'sprites,', Object.keys(out).length - used.size, 'spares and', tiles, 'scenery tiles written to', assets);
