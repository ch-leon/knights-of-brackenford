// src/knights/ui/readyStyle.ts — what getting ready adds to the shared stylesheet. 844×390 first: the rider and everything they take on
// the left, and what the others are expected to bring on the right. Upright, one above the other.
export const READY_CSS = `
.kh-getting-ready { display: grid; grid-template-columns: minmax(0, 1fr) minmax(190px, 27%); gap: 10px 16px; align-items: start; }
.kh-dressing { display: grid; gap: 8px; min-width: 0; }
.kh .kh-riders .kn-btn { flex: 1 1 0; min-width: 0; }
.kh-wardrobe { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: 8px; align-items: center; }
.kh-mounted { display: grid; place-items: center; overflow: hidden; } .kh-mounted canvas { width: 184px; height: 140px; image-rendering: pixelated; }
.kh-slots-worn { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: var(--kn-size-gap); }
.kh :is(.kh-worn, .kh-choice) { flex-direction: row; justify-content: flex-start; gap: 6px; padding: 5px 6px 5px 4px; text-align: left; }
.kh .kh-worn { min-height: 58px; } .kh .kh-worn b { font-weight: 600; line-height: 1.15; } .kh .kh-worn small { line-height: 1.1; }
.kh .kh-choice { align-items: flex-start; } .kh .kh-choice[aria-pressed="true"] :is(small, [data-tone]) { color: inherit; }
.kh .kh-choice .kn-label { justify-content: flex-start; text-align: left; }
.kh .kh-thing { flex: none; width: 48px; height: 44px; } .kh .kh-thing canvas { display: block; width: 48px; height: 44px; image-rendering: pixelated; }
.kh-choices { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: var(--kn-size-gap); }
.kh-options-head { display: flex; align-items: center; gap: 10px; } .kh-options-head h2 { flex: 1; min-width: 0; }
.kh-expected ul { display: grid; gap: 10px; margin-top: 6px; } .kh-expected li { display: flex; gap: 8px; min-width: 0; } .kh-expected li > div { display: grid; gap: 2px; min-width: 0; line-height: 1.25; }
@media (max-width: 700px) and (orientation: landscape) { .kh-getting-ready { grid-template-columns: minmax(0, 1fr) 180px; } .kh-wardrobe { grid-template-columns: minmax(0, 1fr); } .kh-mounted { display: none; } }
@media (orientation: portrait) { .kh-getting-ready { grid-template-columns: minmax(0, 1fr); } .kh-wardrobe { grid-template-columns: minmax(0, 1fr); } }
`;
