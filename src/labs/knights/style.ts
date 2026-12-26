// src/labs/knights/style.ts — the gallery's stylesheet. Laid out for a phone on its side
// (844×390) first: controls either side, the stage clear in the middle, nothing over it.
import font from '../../art/knights/assets/type/jersey-10.woff2?url';

export const KNIGHTS_LAB_CSS = `
@font-face { font-family: "Jersey 10"; src: url("${font}") format("woff2"); font-display: swap; }
.kl {
  --ink: #141a2c; --panel: #1f2942; --raised: #2d3a5a; --line: #435378; --text: #f5ecd7; --soft: #b9c2d8; --gold: #f4c653;
  --l: env(safe-area-inset-left, 0px); --r: env(safe-area-inset-right, 0px); --t: env(safe-area-inset-top, 0px); --b: env(safe-area-inset-bottom, 0px);
  position: fixed; inset: 0; height: 100dvh; box-sizing: border-box; overflow: hidden;
  display: grid; grid-template: 44px minmax(0, 1fr) / minmax(0, 1fr);
  padding: var(--t) var(--r) 0 var(--l); background: var(--ink); color: var(--text);
  font: 500 13px/1.3 "Inter", system-ui, sans-serif; -webkit-tap-highlight-color: transparent; -webkit-touch-callout: none;
}
.kl *, .kl *::before { box-sizing: border-box; }
.kl [hidden] { display: none !important; }
.kl canvas, .kl img { image-rendering: pixelated; }
.kl img { -webkit-user-drag: none; }
.kl h1, .kl h2, .kl h3, .kl p, .kl dl, .kl dd, .kl figure { margin: 0; }
.kl h1, .kl h2, .kl h3 { font-family: "Jersey 10", "Inter", sans-serif; font-weight: 400; letter-spacing: .01em; }

.kl button, .kl a.kl-back {
  min-width: 36px; min-height: 36px; padding: 0 8px; border: 1px solid var(--line); border-radius: 6px;
  background: var(--raised); color: var(--text); font: 600 13px/1 "Inter", system-ui, sans-serif; text-decoration: none;
  display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
  touch-action: manipulation; user-select: none; -webkit-user-select: none;
  transition: transform 110ms cubic-bezier(0.23, 1, 0.32, 1);
}
.kl button:active, .kl a.kl-back:active { transform: scale(.96); }
.kl button[aria-pressed="true"] { background: var(--gold); border-color: var(--gold); color: #2a1c10; }
.kl button:disabled { opacity: .45; }
.kl :focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
@media (hover: hover) and (pointer: fine) { .kl button:not([aria-pressed="true"]):hover, .kl a.kl-back:hover { border-color: var(--soft); } }

.kl-top { display: flex; align-items: center; gap: 8px; padding: 4px 8px; background: var(--panel); min-width: 0; }
.kl-top h1 { font-size: 24px; line-height: 1; white-space: nowrap; margin-right: auto; }
.kl a.kl-hop { border-color: var(--gold); color: var(--gold); }
.kl-tabs { display: flex; gap: 4px; }
.kl-tabs button { min-width: 84px; }

.kl-view { min-height: 0; min-width: 0; display: grid; }
.kl-knights { grid-template-columns: 172px minmax(0, 1fr) 172px; }
.kl-roster { grid-template-columns: 188px minmax(0, 1fr); }
.kl-side {
  min-height: 0; overflow: hidden auto; overscroll-behavior: contain; padding: 6px 8px calc(6px + var(--b));
  display: flex; flex-direction: column; gap: 6px; scrollbar-width: thin; scrollbar-color: var(--line) transparent;
  /* iPhone Safari hides the bar until a finger moves, so an edge with more past it is also shaded. The first two layers scroll with the content and cover the shade at either end. */
  background:
    linear-gradient(var(--panel) 40%, transparent) top / 100% 28px no-repeat local, linear-gradient(transparent, var(--panel) 60%) bottom / 100% 28px no-repeat local,
    linear-gradient(rgb(8 11 22 / .6), transparent) top / 100% 12px no-repeat scroll, linear-gradient(transparent, rgb(8 11 22 / .6)) bottom / 100% 12px no-repeat scroll, var(--panel);
}
/* Elsewhere, a slim bar that stays in view. */
.kl-side::-webkit-scrollbar { width: 5px; }
.kl-side::-webkit-scrollbar-thumb { border-radius: 3px; background: var(--line); }
.kl-side::-webkit-scrollbar-track { background: transparent; }
.kl-side > * { flex: none; }
.kl-side h3 { font-size: 16px; line-height: 1; color: var(--soft); }
.kl-grid { display: grid; gap: 4px; }
.kl-two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.kl-four { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.kl-wide { grid-column: 1 / -1; }

.kl button.kl-face { padding: 0; min-height: 40px; height: 40px; overflow: hidden; background: #cdb48d; border: 2px solid transparent; }
.kl button.kl-face img { width: 100%; height: 100%; object-fit: cover; }
.kl button.kl-face[aria-pressed="true"] { border-color: var(--gold); background: #cdb48d; }
.kl button.kl-face:not([aria-pressed="true"]) img { opacity: .72; }

.kl button.kl-swatch { position: relative; padding: 0; overflow: hidden; border: 2px solid var(--line); background: linear-gradient(135deg, var(--cloth) 0 62%, var(--trim) 62%); }
.kl button.kl-swatch[aria-pressed="true"] { border-color: #fff; background: linear-gradient(135deg, var(--cloth) 0 62%, var(--trim) 62%); box-shadow: inset 0 0 0 2px var(--ink); }

.kl-who { display: grid; grid-template-columns: 48px minmax(0, 1fr); gap: 0 8px; align-items: center; }
.kl-who img { width: 48px; height: 48px; border-radius: 5px; grid-row: span 2; }
.kl-who h2 { font-size: 21px; line-height: 1; overflow-wrap: anywhere; }
.kl-who p { font-size: 12px; color: var(--soft); }
.kl-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 3px 2px; }
.kl-stat { display: flex; align-items: center; gap: 3px; font: 600 14px/1 "Inter", system-ui, sans-serif; font-variant-numeric: tabular-nums; min-height: 26px; }
.kl-stat img { width: 22px; height: 22px; object-fit: contain; }
.kl-gear { display: flex; gap: 4px; }
.kl-gear span { flex: 0 1 40px; min-width: 0; height: 34px; border-radius: 5px; background: var(--ink); display: grid; place-items: center; }
.kl-gear img { max-width: 28px; max-height: 28px; }
.kl-note { font-size: 12px; color: var(--soft); }

.kl-centre { min-width: 0; min-height: 0; display: grid; grid-template-rows: minmax(0, 1fr) 44px; padding-bottom: var(--b); }
.kl-box { min-width: 0; min-height: 0; overflow: hidden; display: grid; place-items: center; background: #0e1322; }
.kl-box canvas { display: block; }
/* Compact enough that the row still fits between the side columns on a notched iPhone in landscape (viewport-fit=cover). */
.kl-transport { display: flex; align-items: center; justify-content: center; gap: 3px; padding: 4px 3px; background: var(--panel); }
.kl-transport button { padding: 0 4px; }
.kl-transport .kl-play { min-width: 56px; }
.kl-transport .kl-count { min-width: 68px; text-align: center; font-size: 12px; line-height: 1.15; font-variant-numeric: tabular-nums; white-space: nowrap; }
.kl-transport .kl-count b { display: block; font-size: 13px; }

.kl-sheet { min-width: 0; min-height: 0; overflow: hidden auto; overscroll-behavior: contain; padding: 8px 8px calc(12px + var(--b)); -webkit-overflow-scrolling: touch; }
.kl-sheet > * + * { margin-top: 12px; }
.kl-gestures { display: grid; grid-template-columns: repeat(5, minmax(105px, 1fr)); gap: 6px; }
.kl-gestures figure { display: grid; height: 155px; justify-items: center; align-content: end; background: var(--panel); border-radius: 6px; padding: 4px 0 8px; }
.kl-gestures canvas { height: 111px; width: auto !important; max-width: 100%; object-fit: contain; }
.kl-gestures figcaption { display: flex; gap: 4px; align-items: baseline; }
.kl-gestures small { color: var(--soft); }
@media (max-width: 760px) { .kl-gestures { grid-template-columns: repeat(auto-fit, minmax(115px, 1fr)); } }
.kl-sheet h2 { font-size: 20px; line-height: 1.1; }
.kl-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(122px, 1fr)); gap: 6px; }
.kl button.kl-card { flex-direction: column; height: auto; padding: 4px 4px 7px; gap: 3px; background: var(--panel); }
.kl button.kl-card[aria-pressed="true"] { background: var(--panel); border-color: var(--gold); color: var(--text); }
.kl-card canvas, .kl-frames canvas { max-width: 100%; }
.kl-card b { font: 400 19px/1 "Jersey 10", "Inter", sans-serif; }
.kl-card small { font-size: 12px; font-weight: 500; color: var(--soft); }
.kl-frames { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
.kl-frames figure { background: #6b9c52; border-radius: 4px; overflow: hidden; }
.kl-frames figcaption { background: var(--panel); color: var(--soft); font-size: 11px; line-height: 1; padding: 4px; text-align: center; font-variant-numeric: tabular-nums; }
.kl-pics { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 6px; margin-top: 4px; }
.kl-pics figure { max-width: 100%; }
.kl-pics img, .kl-pics canvas { display: block; max-width: 100%; }

/* Safari with its bars showing leaves about 340px: drop the headings before anything has to scroll. */
@media (orientation: landscape) and (max-height: 372px) { .kl-side { gap: 5px; } .kl-side h3 { display: none; } }
/* Bigger windows: let the columns breathe. */
@media (min-width: 1000px) and (min-height: 560px) { .kl-knights { grid-template-columns: 232px minmax(0, 1fr) 232px; } .kl-roster { grid-template-columns: 232px minmax(0, 1fr); } }
/* Upright: the stage on top, everything else scrolls under it. */
@media (orientation: portrait) {
  .kl-top h1 { display: none; } .kl-tabs { margin-right: auto; } .kl-tabs button { min-width: 72px; }
  .kl-knights { grid-template: 46% auto auto / minmax(0, 1fr); overflow: hidden auto; } .kl-knights .kl-centre { order: -1; padding-bottom: 0; } .kl-knights .kl-side { overflow: visible; }
  .kl-roster { grid-template: auto minmax(0, 1fr) / minmax(0, 1fr); } .kl-roster .kl-side { max-height: 40dvh; }
}
@media (prefers-reduced-motion: reduce) { .kl button, .kl a.kl-back { transition: none; } }
`;
