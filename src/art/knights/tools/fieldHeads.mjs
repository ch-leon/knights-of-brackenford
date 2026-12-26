// Run with sharp installed like tools/slice.mjs. Pack the roster portraits for
// synchronous sprite drawing in the game, lab and workers (no DOM image loads).
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const ids = ['pip', 'cael', 'osric', 'torra', 'iri', 'hesper', 'bram', 'aldous'];
const atlas = {};
for (const id of ids) {
  atlas[id] = {};
  for (const mood of ['ready', 'victory', 'defeat']) {
    const png = await readFile(new URL('../assets/expressions/' + mood + '-' + id + '.png', import.meta.url));
    const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    if (info.width !== 72 || info.height !== 72 || info.channels !== 3) throw Error('Unexpected portrait format');
    // Remove the navy matte, including gaps between feathers. Retain the warm
    // dark outlines and the dark holes in visors. Index zero is transparent.
    const palette = [0], indices = Buffer.alloc(72 * 72);
    for (let i = 0; i < indices.length; i++) {
      const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
      if ((r - 10) ** 2 + (g - 15) ** 2 + (b - 49) ** 2 <= 10 ** 2) continue;
      const pixel = r << 16 | g << 8 | b;
      let index = palette.indexOf(pixel, 1);
      if (index < 0) index = palette.push(pixel) - 1;
      if (index > 255) throw Error('Expected a palette PNG');
      indices[i] = index;
    }
    atlas[id][mood] = {
      sha256: createHash('sha256').update(png).digest('hex'),
      palette, pixels: indices.toString('base64'),
    };
  }
}
await writeFile(new URL('../fieldHeads.json', import.meta.url), JSON.stringify(atlas, null, 2) + '\n');
