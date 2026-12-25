// src/knights/ui/tentStyle.ts — what the tent adds to the shared stylesheet. 844×390 first: both riders'
// kit on the left and four jobs on the right, all in view. Upright, one above the other.
export const TENT_CSS = `
.kn-tent { min-height: 100%; display: grid; grid-template-columns: minmax(240px, 36%) minmax(0, 1fr); gap: 12px; }
.kn-tent-kit { display: grid; grid-auto-rows: minmax(min-content, 1fr); gap: var(--kn-size-gap); }
.kn .kn-tent-rider { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 2px 12px; align-content: center; align-items: center; padding-block: 4px; }
.kn-tent-rider svg { display: block; width: 44px; height: 54px; }
.kn-tent-rider ul { display: grid; line-height: 1.25; } .kn .kn-tent-rider small { display: block; margin-top: 2px; line-height: 1.2; }
.kn-tent-jobs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: 1fr; gap: var(--kn-size-gap); }
.kn .kn-tent-jobs .kn-btn:nth-child(5) { grid-column: 1 / -1; }
.kn .kn-tent-jobs .kn-btn { gap: 6px; padding: 6px 12px; }
.kn .kn-tent-jobs .kn-label { font: 400 var(--kn-text-name)/1 var(--kn-pixel); }
.kn .kn-tent-jobs .kn-btn[aria-pressed="true"] { background: var(--kn-raised); border-color: var(--kn-gold); color: var(--kn-text); box-shadow: inset 0 0 0 3px var(--kn-gold); }
.kn-thumbs:has(.kn-tent-hint) { align-items: center; }
@media (orientation: portrait) { .kn-tent { grid-template-columns: minmax(0, 1fr); align-content: start; } }
`;
