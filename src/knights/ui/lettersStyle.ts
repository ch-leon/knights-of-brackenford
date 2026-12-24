// src/knights/ui/lettersStyle.ts — what the Post page adds to the shared stylesheet. 844×390 first:
// two columns that scroll on their own, or one above the other on an upright phone.
export const LETTERS_CSS = `
.kn-body:has(> .kn-lt) { overflow: hidden; padding-block: 0; }
.kn-lt { height: 100%; display: grid; grid-template: minmax(0, 1fr) / minmax(210px, 30%) minmax(0, 1fr); gap: 12px; }
.kn-lt-list, .kn-lt-page { min-height: 0; overflow: hidden auto; overscroll-behavior: contain; padding-block: 10px calc(10px + env(safe-area-inset-bottom, 0px)); display: grid; align-content: start; grid-auto-rows: max-content; gap: var(--kn-size-gap); scrollbar-width: thin; scrollbar-color: var(--kn-line) transparent; }
.kn-lt-page:focus { outline: none; }
.kn .kn-lt-row { display: grid; grid-template-columns: 26px minmax(0, 1fr); gap: 0 10px; justify-items: start; align-items: center; padding: 5px 10px; text-align: left; }
.kn .kn-lt-other { grid-template-columns: minmax(0, 1fr); border-style: double; border-width: 3px; }
.kn .kn-lt-row b { font: 400 var(--kn-text-name)/1 var(--kn-pixel); }
.kn .kn-lt-row small { display: flex; flex-wrap: wrap; gap: 0 10px; }
.kn .kn-lt-row strong { color: var(--kn-gold); }
.kn .kn-lt-row[aria-pressed="true"] { background: var(--kn-raised); border-color: var(--kn-gold); color: var(--kn-text); box-shadow: inset 4px 0 0 var(--kn-gold); }
.kn .kn-lt-row .kn-toned .kn-mark { display: inline; }
.kn-lt-shield { grid-row: span 2; display: block; width: 26px; height: 32px; padding: 2px; background: var(--trim); clip-path: polygon(0 0, 100% 0, 100% 58%, 50% 100%, 0 58%); }
.kn-lt-shield i { display: block; height: 100%; background: linear-gradient(90deg, var(--cloth) 38%, var(--trim) 38% 62%, var(--cloth) 62%); clip-path: inherit; }
.kn-lt-page .kn-card { display: grid; gap: 4px; }
.kn .kn-lt-signed { text-align: right; font: 400 var(--kn-text-name)/1 var(--kn-pixel); }
.kn-lt-answers { display: grid; gap: var(--kn-size-gap); }
.kn .kn-lt-answers .kn-btn { align-items: flex-start; text-align: left; }
.kn .kn-lt-answers .kn-label { justify-content: flex-start; }
.kn-lt > .nrl-scroll-more { -webkit-mask-image: linear-gradient(#000 calc(100% - 28px), transparent); mask-image: linear-gradient(#000 calc(100% - 28px), transparent); }
/* Lying down, the price goes beside the answer, so all three fit without scrolling. */
@media (orientation: landscape) { .kn .kn-lt-answers .kn-btn { flex-direction: row; align-items: center; justify-content: space-between; gap: 14px; } .kn .kn-lt-answers small { flex: none; max-width: 45%; text-align: right; } }
@media (orientation: portrait) { .kn-lt { grid-template: 34% minmax(0, 1fr) / minmax(0, 1fr); } }
`;
