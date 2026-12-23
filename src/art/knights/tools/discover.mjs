// Prints the bounding box of every sprite found in a region of the sheet. Used to fill in the manifest.
import { loadSheet, cutout, components } from './sheet.mjs';
const sheet = await loadSheet(new URL('../../../../docs/knights/chibi-order-sheet.jpg', import.meta.url).pathname);
const regions = {
  actions: [45, 160, 1955, 380], bodies: [870, 478, 1955, 655], heraldry: [870, 765, 1955, 908],
  gear: [45, 985, 1115, 1090], stats: [1130, 985, 1955, 1052],
};
for (const [name, box] of Object.entries(regions)) {
  const cut = cutout(sheet, box);
  const parts = components(cut.w, cut.h, i => cut.alpha[i]).filter(p => p.pixels.length > 600).sort((a, b) => a.box[0] - b.box[0]);
  console.log(name, parts.map(p => `[${p.box[0] + box[0]},${p.box[1] + box[1]},${p.box[2] + box[0]},${p.box[3] + box[1]}]:${p.pixels.length}`).join(' '));
}
