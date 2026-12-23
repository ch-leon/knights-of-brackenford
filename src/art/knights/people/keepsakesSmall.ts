// src/art/knights/people/keepsakesSmall.ts — keepsakes at sprite size. Plain pixels, always upright, a dozen
// across at most, in strong colours: in the village they are drawn at half this.
import type { Brush, Vec } from '../brush';
import type { Keepsake } from './keepsakes';

const INK = 0x2a1c2c, WHITE = 0xffffff, SHADE = 0xc9d3e4, GOLD = 0xffcf4a, DULL_GOLD = 0xc98a24, GREEN = 0x58b045, DEEP_GREEN = 0x2f7a35, RED = 0xe0443c, DEEP_RED = 0xa02632, ORANGE = 0xf5842c, WOOD = 0xa0683a, DEEP_WOOD = 0x6b4226, GREY = 0x98a2b8, DEEP_GREY = 0x5e6880;
type Pixels = readonly [rows: readonly string[], palette: Readonly<Record<string, number>>];

const SMALL: Readonly<Record<Keepsake, Pixels>> = {
  'iron-seat': [['.gg...gg.', 'gWg...gGd', 'gk.....kd', 'gW.....Gd', 'gk.....kd', 'gW.....Gd', '.gWk.kGd.', '..gWGGd..', '...ddd...'], { g: GREY, G: GREY, W: WHITE, d: DEEP_GREY, k: INK }],
  'takes-notes': [['.......ww', '......wws', '.....wws.', 'bbbbbws.b', 'bppppkppb', 'bpllkpppb', 'bppppppPb', 'bpllllpPb', 'bpppppPPb', 'bbbbbbbbb'], { w: WHITE, s: SHADE, b: 0x8a4a2c, p: 0xfff0cc, P: 0xdcc394, l: 0x9a8a78, k: INK }],
  'heavy-sleeper': [['w........w', 'wwwwwwwwww', '.wbwwbwwb.', '.wbwwbwwb.', '.wbwwbwws.', '.wbwwbwws.', 'wwwwwwwsss', 's........s'], { w: WHITE, b: 0x7fb4ea, s: SHADE }],
  'crowd-darling': [['.pp...pp.', 'pWWp.pppd', 'pWpppppPd', 'pppppppPd', '.pppppPd.', '..pppPd..', '...pPd...', '....d....'], { p: 0xff6fa8, P: 0xe0488a, W: WHITE, d: 0xa82a68 }],
  'show-off': [['..gggg..', '.gGGGGg.', 'gGttttGg', 'gGtbbtGg', 'gGtbbtGg', 'gGGttGGg', '.gGGGGg.', '..gGGg..', '...gg...', '...gg...', '...gg...', '..gg....'], { g: DEEP_GREEN, G: 0x5cc26a, t: GOLD, b: 0x2647c8 }],
  'carrot-pockets': [['.g..g..g.', 'gg.gg.gg.', '.gggGgg..', '..gGgg...', '.oo.ooOo.', 'oWOooWOoO', 'oOOooOOoO', '.oO.oO.oO', '.oO.oO.O.', '..O..O...'], { g: GREEN, G: DEEP_GREEN, o: ORANGE, O: 0xcf5a18, W: 0xffc07a }],
  'hay-fever': [['bbb....bbb', 'bwbb..bbwb', '.bbbbbbbb.', '..bwbbwb..', '.bbbbbbbb.', '.bwbbbwbd.', '..bbbbbd..', '...bwbd...', '....bd....'], { b: 0x3d8be0, w: WHITE, d: 0x2458a0 }],
  'lone-wolf': [['g.......g', 'gg.....gg', 'gpg...gpg', 'ggggggggg', 'gygggggyd', 'gkgggggkd', '.gwwwwwd.', '..wwkww..', '...www...'], { g: GREY, p: 0xd8a0a8, y: GOLD, k: INK, w: WHITE, d: DEEP_GREY }],
  'mother-hen': [['...yyy...', '..yWyyy..', '..yyykyoo', '..yyyyyoO', 'y.yyyyy..', 'yyyyyyyy.', 'yyYYyyyY.', '.yyYYyY..', '..YYYY...', '..o..o...'], { y: 0xffe14a, Y: 0xe6b020, W: WHITE, k: INK, o: ORANGE, O: 0xcf5a18 }],
  'eagle-eye': [['.........bb', '.......bbcc', '.....GGbbcc', '....wWGGbb.', '..GGwWWGG..', '.gwWGGw....', 'gGwWGG.....', 'gGGgG......', '.ggg.......'], { b: DEEP_WOOD, c: 0x9fe0ff, G: DULL_GOLD, g: 0x8a5a1c, w: GOLD, W: 0xffe89a }],
  'barn-door': [['rr.......', 'rrrr.....', '.rrwr....', '.rrrwr...', '..r.www..', '.....ww..', '......ww.', '.......ww'], { r: RED, w: 0xe0b070 }],
  'giant-killer': [['ww.....ww', 'wWr...rWw', 'ww.r.r.wd', '.ww.L.wd.', '..wwLwd..', '...wWd...', '...wWd...', '...wWd...', '...wWd...', '...ddd...'], { w: WOOD, W: 0xcf9a62, d: DEEP_WOOD, r: RED, L: 0x8a8f9c }],
  hothead: [['....r....', '...rr....', '...rrr.r.', '.r.rorrr.', '.rrroorr.', '.rooyoor.', 'rroyyyorr', 'royyWyyor', '.oyWWyor.', '..ooyoo..'], { r: RED, o: ORANGE, y: GOLD, W: 0xfff6c8 }],
  sunny: [['...y.y...', '.yyyyyyy.', '.yybbbyy.', 'yybBbBbyy', '.ybbBbby.', 'yybBbBbyy', '.yybbbyY.', '.yyyyyYY.', '...yGY...', '..gGg....', '...G.....'], { y: 0xffd52e, Y: 0xe8a018, b: 0x7a4420, B: 0x4c2614, g: GREEN, G: DEEP_GREEN }],
  'dragon-manners': [['.....g.g..', '....gggg..', '....gykggg', 'pp..ggggrg', 'ppp.gGl...', '.pppgGll..', '.ppggGll..', 'g.ggggll..', 'gg.ggGgl..', '.gggGgGg..'], { g: 0x3fbf8a, G: 0x23805e, l: 0xd8f5b0, y: WHITE, k: INK, r: RED, p: 0x9a6ae0 }],
  geese: [['..wwww...', '.wwwwww..', '.wwWkwoo.', '.wwwwwooO', '..wwwwOO.', '..wwws...', '...wws...', '..wwws...', '.wwwwss..', 'wwwwwwss.', 'wwwwwwws.'], { w: WHITE, W: WHITE, k: INK, s: SHADE, o: ORANGE, O: 0xcf5a18 }],
  'good-nose': [['..GWGGW..', '.WGGWGGG.', '..rrrrr..', '...bbb...', '..bBbbb..', '.bBbbbbd.', 'bBbbGbbbd', 'bBbGGGbbd', 'bbbbGbbdd', '.bbbbddd.'], { G: GOLD, W: 0xfff2a8, r: RED, b: 0x9c6438, B: 0xc88c56, d: DEEP_WOOD }],
  'no-direction': [['PpppsppppP', 'ppgpsppbbp', 'pggpspbbpp', 'ppppsrpppp', 'prprspppgp', 'pprpspggpp', 'prprspgppp', 'PpppsppppP'], { p: 0xffecbc, P: 0xd0ae74, s: 0xd8ba84, g: GREEN, b: 0x4a9ae0, r: RED }],
  'silver-tongue': [['..rrrr..', '.rRrrRr.', 'rRrDDrRr', 'rrDrrDrr', 'rRrDDrRd', '.rRrrRd.', '..dddd..', '...g....', '.ggg.gg.', '..gggg..', '...g....', '...g....'], { r: RED, R: 0xff7a68, D: DEEP_RED, d: DEEP_RED, g: DEEP_GREEN }],
  'works-for-pie': [['....w.w...', '...w.w....', '..cCCCCc..', '.cCkCkCCc.', 'cCCCkCkCCc', 'CcCcCcCcCc', '.dddddddd.', '.sdsdsdsd.', '..ssssss..'], { w: WHITE, c: 0xe09a40, C: 0xffc868, k: 0x8a2a3c, d: DEEP_GREY, s: GREY }],
  'expensive-tastes': [['..GGGGG..', '.GpWppPG.', 'GpWpppPPG', 'GpppppPPG', 'GPppppPDG', 'GPPppPDDG', '.GPPPDDG.', '..GGGGG..', '...G.G...', '...W.W...'], { G: GOLD, p: 0xb45cf0, P: 0x8434c8, D: 0x561c90, W: WHITE }],
  'old-campaigner': [['rwr.bwb.g', 'rwr.bwb.g', 'rwr.bwb.g', '.w...w..g', '.G...S..C', 'GWG.SWSCW', 'GGG.SSSCC', '.G...S..C'], { r: RED, w: WHITE, b: 0x3468d0, g: GREEN, G: GOLD, W: WHITE, S: SHADE, C: 0xd07a3c }],
  homebody: [['..w...w...', '...w...w..', '..w...w...', 'cbbbbbbc..', 'ccccccccc.', 'cWccccC..c', 'cWccccC..c', 'cWccccCcc.', 'ccccccC...', '.cCCCC....'], { w: WHITE, c: 0x46b4c0, C: 0x2a7a90, W: 0xb8f0f0, b: 0x7a4420 }],
  polishes: [['....w......', '....w......', '...wWw.....', 'wwwWWWwww..', '...wWw.....', '....w...w..', '....w...w..', '......wwWww', '........w..', '........w..'], { w: 0xfff6c0, W: WHITE }],
  rusty: [['..oo.oo..', '.oOooOoo.', 'ooDOooOoo', 'oOooDOooo', '.ooOoooO.', '.o.oo.oo.', '.O.oo..o.', '...O...O.', '...o.....'], { o: 0xd8702c, O: 0xa84a1c, D: 0x743014 }],
  'lucky-socks': [['.rrrrr...', '.wwwww...', '.rrrrr...', '.wwwww...', '.rrrrr...', '.wwwwww..', '.rrrrrrrr', '.gwwwwwgg', '..rrrrggg'], { r: RED, w: WHITE, g: GOLD }],
  'healing-hands': [['...bb...', '...bb...', '..gGgg..', '...gg...', '..gWgg..', '.gWgggg.', 'gWttttdg', 'gtTTTTdg', 'gtTlTTdg', 'gtTTTddg', '.gggggg.'], { b: 0xb07a4a, g: 0xbfeee0, G: WHITE, W: WHITE, t: 0x46d88a, T: 0x28b468, d: 0x168048, l: 0xc8ffd8 }],
};
export const SMALL_PIXELS: Readonly<Record<Keepsake, readonly string[]>> = Object.fromEntries(Object.entries(SMALL).map(([id, [rows]]) => [id, rows])) as Record<Keepsake, readonly string[]>;

/** Draw one with its middle at a point of the current frame. */
export function drawKeepsake(b: Brush, id: Keepsake, [x, y]: Vec): void {
  const [rows, palette] = SMALL[id];
  b.grid(rows, palette, x, y); b.stamp(INK);
}
