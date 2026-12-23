// src/knights/ui — what every house screen shares: sizes, colours, buttons and calm motion.
// The rules behind it are in docs/knights/phone-comfort.md. Call ensureHouseStyles() before
// showing a screen. rules.ts is for tests, so it isn't exported here.
export { MARKS, mark, signed, TONES, toneOf, type MarkId, type Tone } from './marks';
export { flash, flashAt, flashGate, isCalm, shake, shakeAt, SHAKES, type Jolt, type Shake } from './motion';
export { button, change, iconButton, picker, screen, thumbs, toned, type Button, type ButtonOpts, type Picker, type ScreenParts } from './parts';
export { ensureHouseStyles, HOUSE_CSS } from './style';
export { NIGHT, PAPER, SIZE, TEXT, type Colour, type Surface, type TextStep } from './tokens';
