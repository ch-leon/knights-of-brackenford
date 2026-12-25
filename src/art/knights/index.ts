// src/art/knights/index.ts — the Knights of Brackenford art kit.
//
// Everything here is pure (PixelBuffers in, PixelBuffers out) apart from assets.ts, which holds
// image URLs. A Phaser scene can upload any buffer with toTexture() from src/art/pixel.ts.
export { archerFrame, ARCHER_SIZE, DRAWN, type ArcherSpec } from './archer';
export * from './assets';
export { BADGE_NAMES, BADGE_SIZE, badgeArt, BADGES, BANNER_SIZE, bannerArt, dressed, isBadge, isPattern, isTrimAt, PATTERN_NAMES, PATTERNS, type Arms, type Badge, type Pattern } from './arms';
export * from './clips';
export { crestArt, fallFrame, FALL_FRAMES, FALL_SIZE } from './fall';
export { bareheaded, HELMET_SIZE, helmetFrame, helmetTurn } from './helmet';
export { HOUSE_IDS, HOUSES, isHouseId, livery, recolourCloth, type House, type HouseId, type Livery } from './palette';
export { KNIGHT_IDS, KNIGHTS, STAT_IDS, STAT_NAMES, GEAR_IDS, isKnightId, figureKey, figureOf, type Coat, type Figure, type GearId, type Knight, type KnightId, type Someone, type StatId } from './roster';
export { figureFrame, horseFrame, knightFrame, knightStrip, MODES, SIZES, spriteKey, type Mode, type SpriteSpec } from './sprite';
export { featherColour, PARROT_SIZE, parrotArt } from './parrot';
export * from './village';
export { GEAR_ART, gearArt, STALL_ART, stallArt } from './armoury';
export { portraitArt } from './people/portrait';
export { TELLTALES, telltalesOf, type Telltale } from './people/telltales';
export { telltaleArt, telltalesOver, TELLTALE_SIZE } from './people/telltalesLarge';
export { PORTRAIT_SIZE } from './people/easel';
export { TEMPERS, inTemper, type Face, type Temper } from './people/face';
export { hatOf, wearing, type Hat } from './people/trophy';
