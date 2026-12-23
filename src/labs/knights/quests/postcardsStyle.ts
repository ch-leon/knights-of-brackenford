// src/labs/knights/quests/postcardsStyle.ts — the gallery at 844×390: quests, the picture, the choices.
export const POSTCARDS_CSS = `
.kl.pc { grid-template: minmax(0, 1fr) / 180px minmax(0, 1fr) 188px; gap: 8px; padding: calc(8px + var(--t)) calc(8px + var(--r)) calc(8px + var(--b)) calc(8px + var(--l)); touch-action: manipulation; }
.kl.pc button { min-height: 44px; min-width: 44px; padding: 4px 8px; font-size: 13px; }
.pc-left { min-height: 0; display: grid; grid-template-rows: auto minmax(0, 1fr); gap: 6px; }
.pc-quests { min-height: 0; overflow: hidden auto; overscroll-behavior: contain; display: grid; align-content: start; gap: 4px; scrollbar-width: none; }
.kl.pc .pc-quests button { text-align: left; }
.pc-main { min-width: 0; min-height: 0; display: grid; grid-template-rows: minmax(0, 1fr) auto; gap: 6px; }
.pc-board { min-width: 0; min-height: 0; display: grid; place-items: center; container-type: size; }
.pc-board canvas { width: min(100cqw, 160cqh); aspect-ratio: var(--ratio); image-rendering: pixelated; border: 3px solid #f4ead2; border-radius: 3px; box-sizing: border-box; }
.pc-words { min-height: 38px; font-size: 14px; line-height: 19px; }
.pc-side { min-height: 0; overflow: hidden auto; display: grid; align-content: start; gap: 6px; }
.pc-side .pc-row { display: flex; flex-wrap: wrap; gap: 4px; } .pc-side .pc-row button { flex: 1 1 44px; padding: 4px; }
@media (orientation: portrait) { .kl.pc { grid-template: auto auto minmax(0, 1fr) / minmax(0, 1fr); } .pc-main { order: -1; grid-template-rows: auto auto; } .pc-board { height: 62vw; } .pc-side { order: 0; } .pc-left { order: 1; } }
`;
