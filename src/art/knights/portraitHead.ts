// The same paintings as the roster. Each pose has its own neck registration:
// the feathers, horns and celebratory tilt change the centre of the picture.
import { PixelBuffer } from '../pixel';
import type { Brush } from './brush';
import art from './fieldHeads.json';
import type { Mood } from './heads';
import type { Head, KnightId } from './roster';

interface Rig {
  id: KnightId;
  scale: number;
  ready: [number, number];
  victory: [number, number];
  defeat: [number, number];
}

const rigs: Record<Head, Rig> = {
  cap:       { id: 'pip',    scale: 0.59, ready: [36, 41], victory: [36, 40], defeat: [36, 39] },
  hood:      { id: 'cael',   scale: 0.59, ready: [36, 39], victory: [36, 39], defeat: [36, 39] },
  tonsure:   { id: 'osric',  scale: 0.59, ready: [35, 37], victory: [35, 37], defeat: [35, 36] },
  bascinet:  { id: 'torra',  scale: 0.63, ready: [39, 41], victory: [39, 41], defeat: [39, 41] },
  winged:    { id: 'iri',    scale: 0.61, ready: [38, 40], victory: [38, 40], defeat: [38, 40] },
  greatHelm: { id: 'hesper', scale: 0.64, ready: [35, 37], victory: [35, 37], defeat: [35, 37] },
  horned:    { id: 'bram',   scale: 0.61, ready: [36, 37], victory: [36, 37], defeat: [36, 37] },
  crowned:   { id: 'aldous', scale: 0.61, ready: [36, 36], victory: [36, 36], defeat: [36, 36] },
};

type Tile = typeof art.pip.ready;
const cache = new Map<Tile, PixelBuffer>();
function unpack(tile: Tile): PixelBuffer {
  const existing = cache.get(tile);
  if (existing) return existing;
  const picture = new PixelBuffer(72, 72), indices = atob(tile.pixels);
  for (let i = 0; i < indices.length; i++) {
    const index = indices.charCodeAt(i);
    if (index) picture.set(i % 72, Math.floor(i / 72), tile.palette[index]);
  }
  cache.set(tile, picture);
  return picture;
}

// The small eyelid and mouth accents are registered on the ready painting in
// portrait pixels. They travel with the head. Never cover a result expression.
type Eye = [x: number, y: number, rx: number, ry: number];
interface Features { eyes: [Eye, Eye]; skin: number; mouth: Eye }
const features: Partial<Record<Head, Features>> = {
  cap: { eyes: [[38, 42, 5.8, 4.5], [52, 42, 3.5, 4.5]], skin: 0xffba84, mouth: [45, 53, 5.4, 4] },
  hood: { eyes: [[38, 39.5, 5, 2.5], [52, 39.5, 3.3, 2.4]], skin: 0xe78c54, mouth: [44, 50, 4.6, 3] },
  tonsure: { eyes: [[38, 34.5, 5, 2.6], [54, 34, 3.8, 2.3]], skin: 0xf5aa76, mouth: [42, 50, 4.2, 3.4] },
  horned: { eyes: [[44, 38, 4.3, 2.6], [56, 38, 2.8, 2.2]], skin: 0xe68654, mouth: [50, 51, 5.6, 4.1] },
  crowned: { eyes: [[34, 34, 4.8, 3.2], [47, 33, 3, 2.2]], skin: 0xfab27b, mouth: [42, 48, 4.5, 2.9] },
};

function accent(head: Head, picture: PixelBuffer, blink: boolean, shout: boolean): PixelBuffer {
  const detail = features[head];
  if (!detail || (!blink && !shout)) return picture;
  const frame = new PixelBuffer(72, 72, picture.data.slice());
  const oval = ([cx, cy, rx, ry]: Eye, paint: (x: number, y: number) => number): void => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
      if (u * u + v * v <= 1 && picture.data[(y * 72 + x) * 4 + 3]) frame.set(x, y, paint(u, v));
    }
  };
  if (blink) for (const eye of detail.eyes) oval(eye, (x, y) => Math.abs(y - 0.2 + 0.4 * x * x) < 0.32 ? 0x380f18 : detail.skin);
  if (shout) oval(detail.mouth, (x, y) => y > 0.25 && x * x + y * y < 0.64 ? 0xd95e49 : 0x340e1c);
  return frame;
}

export function portraitHead(b: Brush, head: Head, mood: Mood): void {
  const rig = rigs[head], moment = mood.reaction ?? 'ready';
  const [x, y] = rig[moment];
  const image = unpack(art[rig.id][moment]);
  b.picture(mood.reaction ? image : accent(head, image, mood.blink, mood.shout), x, y, rig.scale);
}
