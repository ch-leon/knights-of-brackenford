// From the repository root with sharp available, as for tools/slice.mjs:
// npx vite-node docs/knights/characters/render.mjs
// Export the game's pixels directly. These plates are reference material only.
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { KNIGHTS, KNIGHT_IDS } from '../../../src/art/knights/roster';
import { figureFrame } from '../../../src/art/knights/sprite';
import { gestureFrame, GESTURE_CROP } from '../../../src/art/knights/gesture';
import { portraitArt } from '../../../src/art/knights/people/portrait';
import { makeRecruit } from '../../../src/knights/people/recruit';

const output = fileURLToPath(new URL('.', import.meta.url));
const portraits = fileURLToPath(new URL('../../../src/art/knights/assets/expressions/', import.meta.url));
const image = ({ data, w, h }) => sharp(data, { raw: { width: w, height: h, channels: 4 } });
const plate = (width, height) => sharp({ create: { width, height, channels: 3, background: '#0b1030' } });
const crop = ({ x, y, w, h }) => ({ left: x, top: y, width: w, height: h });
async function save(sheet, layers, name) {
  const png = await sheet.composite(layers).png().toBuffer();
  await sharp(png).resize({ width: (await sharp(png).metadata()).width * 2, kernel: 'nearest' })
    .png({ compressionLevel: 9 }).toFile(output + name + '.png');
}

async function study(k, name) {
  const { id, look, traits, house } = k;
  const layers = [];
  for (const [i, mood] of ['ready', 'victory', 'defeat'].entries()) {
    const input = look.face
      ? await image(portraitArt(mood === 'ready' ? look : { ...look, reaction: mood }, house, traits)).png().toBuffer()
      : portraits + mood + '-' + id + '.png';
    layers.push({ input, left: 8 + i * 78, top: 20 });
  }
  const standing = figureFrame(k, { mode: 'foot', house, state: 'idle', frame: 0 });
  const seated = gestureFrame(id, k, house, 'mounted', 'prepare', 0);
  layers.push({ input: await image(standing).extract({ left: 8, top: 0, width: 90, height: 104 }).png().toBuffer(), left: 232, top: 1 });
  layers.push({ input: await image(seated).extract(crop(GESTURE_CROP.mounted)).png().toBuffer(), left: 322, top: 1 });
  await save(plate(440, 112), layers, name);
}
for (const id of KNIGHT_IDS) await study(KNIGHTS[id], id);
for (const seed of [181, 179, 174, 183, 188]) await study(makeRecruit(seed), 'seed-' + seed);

const frames = [];
for (let i = 0; i < 8; i++) {
  const pose = gestureFrame('pip', KNIGHTS.pip, KNIGHTS.pip.house, 'foot', 'victory', i);
  const input = await image(pose).extract(crop(GESTURE_CROP.foot)).png().toBuffer();
  frames.push({ input, left: i * 75, top: 0 });
}
await save(plate(600, 80), frames, 'pip-victory');
