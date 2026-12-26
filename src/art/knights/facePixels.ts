// The field face. Anchor the two eyes separately so a nod tilts the gaze without
// dropping a pupil or a glint between rotated pixels. The far eye is foreshortened.
import type { Brush } from './brush';
import type { Mood } from './heads';
import type { Ramp } from './palette';
import type { Expression, Temper } from './people/face';
import type { FaceShape } from './people/faceShape';

type Kind = Expression | Temper;
type Pixels = readonly string[];
type Pair = readonly [near: Pixels, far: Pixels];

// Brush.grid keeps letters upright. A face needs to lie on its side during
// a tumble. Turn the whole pattern at once to preserve single-pixel details.
export function faceGrid(b: Brush, rows: Pixels, palette: Record<string, number>, x: number, y: number): void {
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

const ROUND: Pair = [['..kkk.', '.kwkgk', 'kwwkkk', '.wwiik', '.swkk.'], ['.kk.', 'kgkw', 'kkkw', 'kikw', '.kk.']];
const SHARP: Pair = [['kkk...', '.kkkkk', '.wwkgk', '..wwi.'], ['...k', 'kkkk', 'kgkw', '.kiw']];
const GLANCE: Pair = [['kkkkkk', 'kwgkww', '.kiww.', '.ssss.'], ['kkkk', 'kgkw', '.iw.', '.ss.']];
const SMILE: Pair = [['.kkk.', 'kk.kk'], ['.kk.', 'k..k']];
const BLINK: Pair = [['kkkkk'], ['kkkk']];
const LIDS: Record<Kind, Pair> = {
  bright: ROUND, fierce: SHARP, furious: SHARP, sleepy: GLANCE, wry: SHARP,
  stern: [['kkkkk', 'wwkgk', 'wwkik', '.sss.'], ['kkkk', 'wkgk', '.wi.', '.ss.']],
  bruised: GLANCE,
  smug: [['kkkkk', 'wkgww', '.iiw.'], ['.kkk', 'kgww', 'kiw.']],
  nervous: [['.kkk.', 'kwwwk', 'wwkww', 'wwiww', '.www.'], ['.kk.', 'kwwk', 'wwkw', '.wi.']],
};

const WORRIED: Pair = [['...bb', 'bbb..'], ['bb..', '..bb']];
const ANGRY: Pair = [['bb....', '.bbbb.', '...bbb'], ['...b', '.bbb', 'bb..']];
const BROWS: Record<Kind, Pair> = {
  fierce: ANGRY, furious: ANGRY, nervous: WORRIED, bruised: WORRIED,
  bright: [['...bb', 'bbb..'], ['.bb.', '...b']],
  stern: [['bbbbb', '..bbb'], ['bbbb', 'bb..']],
  sleepy: [['.bbbb.', 'bb..bb'], ['.bbb', 'bb.b']],
  wry: [['bb....', '.bbbb.', '....bb'], ['...b', '.bb.', 'b...']],
  smug: [['.....', 'bbbbb'], ['bbbb', '....']],
};

function lids(kind: Kind, m: Mood): Pair {
  if (m.blink) return BLINK;
  if (m.reaction === 'victory') {
    if (kind === 'wry') return [GLANCE[0], ['...k', 'kkk.']];
    if (kind === 'bright' || kind === 'sleepy' || kind === 'fierce') return SMILE;
  }
  if (m.reaction === 'defeat') {
    if (kind === 'fierce' || kind === 'wry') return [['kk....', '.kkkkk', '.wwkgk', '.wwik.'], ['..kk', 'kkkk', 'kgkw', '.kiw']];
    if (kind === 'sleepy') return [['..kkk.', '.kwikw', 'kwwww.', '.ssss.'], ['kkk.', 'wikw', '.wwk', '.ss.']];
    if (kind === 'bright') return [['..kkk.', '.kwkgk', 'kwwkkk', '.wwiik', '.gttk.'], ['.kk.', 'kgkw', 'kkkw', 'kikw', '.ttg']];
  }
  return LIDS[kind];
}

/** Leave the eye whites warm so the glint catches the light. */
export function eyes(b: Brush, m: Mood, kind: Kind, skin: Ramp, brow: number, iris: number, bushy?: Ramp): void {
  const e = { k: 0x25121c, w: 0xffeedc, g: 0xffffff, i: iris, b: brow, s: skin[1], t: 0x98d6f3 };
  const worried = m.reaction === 'defeat' && kind !== 'fierce' && kind !== 'wry';
  const [near, far] = worried ? WORRIED : m.reaction === 'victory' && kind === 'bright' ? BROWS.sleepy : BROWS[kind];
  const [left, right] = lids(kind, m);
  if (bushy) {
    const grey = { d: bushy[0], h: bushy[3], s: bushy[1] };
    faceGrid(b, worried ? ['...ddd', '.dhhhd', 'dhhssd', 'dsd...'] : ['..dddd..', '.dhhhhd.', 'dhhssshd', 'dsd..dsd'], grey, 1, -2);
    faceGrid(b, worried ? ['dd..', 'hhd.', 'shhd', '..sd'] : ['..ddd', '.dhhh', 'dhssh', 'dsd.d'], grey, 10, -2);
  } else {
    faceGrid(b, near, e, 0.5, kind === 'bright' ? -2.25 : -1.5);
    faceGrid(b, far, e, 10, kind === 'bright' ? -2.25 : -1.5);
  }
  faceGrid(b, left, e, 0.5, 2.2);
  faceGrid(b, right, e, 10, 2.2);
  b.stamp(null);
}

const NOSES: Record<FaceShape, Pixels> = {
  round: ['.h.', '..s', '.sd'],
  angular: ['..h..', '..lh.', '...ls', '.sssd'],
  square: ['.hh.', 'hlls', '.ssd'],
  long: ['.h..', '.hl.', '.lls', '.ssd'],
};

export function nose(b: Brush, skin: Ramp, shape: FaceShape): void {
  faceGrid(b, NOSES[shape], { d: skin[0], s: skin[1], l: skin[2], h: skin[3] }, 6.5, 4.5);
  b.stamp(null);
}

const GRIN = ['kkkkkkk', 'kwwwwwk', '.kwkwk.', '..kkk..'];
const LAUGH = ['kkkkkkk', 'kwwkwwk', 'kkkkkkk', '.krrrk.', '..kkk..'];
const ROAR = ['.kkkkk.', 'kwwwwwk', 'kkkkkkk', 'krrrrrk', '.kkkkk.'];
const CLENCH = ['.kkk..', 'kwwwkk', 'kwwwwk', '.kkkkk'];
const SMIRK = ['k......', '.kk....', '...kkkk'];
const FROWN = ['..kkk..', '.k...k.', 'k.....k'];
const MOUTHS: Record<Kind, Pixels> = {
  bright: GRIN, wry: SMIRK, fierce: ['.kkkk.', 'k....k'], sleepy: ['..kkkk', '.k....'], stern: ['kkkkk'],
  furious: CLENCH, nervous: ['.kk.kk.', 'k..k..k'], bruised: ['.kkk..', 'k...kk'], smug: ['.....k', 'k..wwk', '.kkkk.'],
};
const WON: Record<Expression, Pixels> = {
  bright: LAUGH, wry: ['k......', '.kk...k', '...kkk.'], fierce: ROAR, sleepy: ['k....k', '.kkkk.'], stern: GRIN,
};
const LOST: Record<Expression, Pixels> = {
  bright: ['.kk.kk.', 'k..k..k', '......k'], wry: CLENCH, fierce: ['.kkkkk.', 'kwkwkwk', 'kkkkkkk'], sleepy: FROWN, stern: FROWN,
};

/** Draw last, through the whiskers. Results have their own mouths even in a cheer pose. */
export function mouth(b: Brush, m: Mood, kind: Expression, temper?: Temper): void {
  const pixels = m.reaction === 'victory' ? WON[kind] : m.reaction === 'defeat' ? LOST[kind]
    : m.shout ? ROAR : MOUTHS[temper ?? kind];
  faceGrid(b, pixels, { k: 0x34121f, w: 0xfff4da, r: 0xe96454 }, 5.5, 8);
  b.stamp(null);
}
