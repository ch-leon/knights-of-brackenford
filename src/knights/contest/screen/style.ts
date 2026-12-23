// src/knights/contest/screen/style.ts — on top of the shared house stylesheet (src/knights/ui). Laid out like
// the joust: a bar, the caller under it, and a dock along the bottom. 844×390 first.
export const CONTEST_CSS = `
.oc { position: fixed; inset: 0; height: 100dvh; overflow: hidden; display: grid; grid-template-rows: auto auto minmax(0, 1fr) auto; background: var(--kn-ink); overscroll-behavior: none; touch-action: manipulation; }
.oc-stage { position: absolute; inset: 0; overflow: hidden; }
.oc-stage canvas { display: block; image-rendering: pixelated; }
.oc > :not(.oc-stage) { position: relative; }
.oc-top { display: flex; align-items: center; gap: var(--kn-size-gap); min-width: 0; padding: calc(3px + env(safe-area-inset-top, 0px)) var(--kn-side-r) 3px var(--kn-side-l); background: var(--kn-panel); }
.oc-top > * { flex: none; }
.oc-name { flex: 1 1 0; min-width: 0; } .oc-name h1 { font-size: var(--kn-text-name); } .oc-name small { display: block; }
.oc-badge { font: 400 var(--kn-text-name)/1 var(--kn-pixel); color: var(--kn-gold); }
.kn .oc-caller { justify-self: center; max-width: 100%; padding: 4px 16px 5px; border-radius: 0 0 10px 10px; background: var(--kn-gold); color: var(--kn-onGold); font: 400 var(--kn-text-name)/1.05 var(--kn-pixel); text-align: center; text-wrap: balance; }

/* Where the riders stand: clear of a notch, though the scenery behind them runs under it. */
.oc-field { margin: 0 env(safe-area-inset-right, 0px) 0 env(safe-area-inset-left, 0px); min-height: 0; pointer-events: none; }
.kn .oc-riders { position: absolute; inset: 0; margin: 0; padding: 0; list-style: none; pointer-events: none; }
.oc-plate { position: absolute; transform: translateX(-50%); width: calc(var(--w) - 6px); max-width: 172px; padding: 2px 6px 4px; border: 2px solid transparent; border-radius: 8px; background: rgb(20 26 44 / .9); }
.oc-plate.is-mine { border-color: var(--kn-gold); }
.oc-line { display: flex; align-items: baseline; gap: 5px; font: 400 var(--kn-text-name)/1.05 var(--kn-pixel); }
.oc-line b { flex: 1 1 0; min-width: 0; font-weight: 400; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.oc-place { color: var(--kn-gold); } .oc-score { font-variant-numeric: tabular-nums; }
.kn .oc-gained { font-size: var(--kn-text-small); font-family: "Inter", system-ui, sans-serif; font-weight: 700; color: var(--kn-good); }
.oc-plate.is-out { background: rgb(20 26 44 / .72); } .oc-plate.is-out b { color: var(--kn-soft); text-decoration: line-through; }
.oc-strain { height: 6px; margin-top: 2px; border-radius: 3px; background: var(--kn-line); overflow: hidden; }
.oc-strain i { display: block; height: 100%; background: var(--kn-mixed); transform-origin: left; transform: scaleX(var(--full)); transition: transform 260ms cubic-bezier(.23, 1, .32, 1); }

.oc-dock { min-height: calc(104px + env(safe-area-inset-bottom, 0px)); display: grid; align-items: center; gap: var(--kn-size-gap); padding: 6px var(--kn-side-r) calc(6px + env(safe-area-inset-bottom, 0px)) var(--kn-side-l); background: var(--kn-ink); }
.oc-calls { grid-template-columns: minmax(0, .72fr) repeat(3, minmax(0, 1fr)); }
.oc-prompt { display: grid; gap: 2px; } .oc-prompt b { font: 400 var(--kn-text-name)/1 var(--kn-pixel); }
.kn .oc-move { align-self: stretch; padding: 5px 8px; border-color: var(--kn-gold); gap: 1px; }
.oc-move b { font: 400 var(--kn-text-name)/1 var(--kn-pixel); }
.oc-move span { font-size: var(--kn-text-body); line-height: 1.2; font-weight: 600; }
.kn .oc-move small { font-weight: 500; line-height: 1.2; }
.oc-playing { grid-template-columns: minmax(0, 1fr) auto; }
.oc-turn { font: 400 var(--kn-text-name)/1.05 var(--kn-pixel); }
.oc-after { grid-template-columns: minmax(0, 1fr) auto; }
.kn .oc-told { max-height: 96px; overflow: hidden auto; overscroll-behavior: contain; display: grid; gap: 3px; font-size: var(--kn-text-small); line-height: 1.3; }
.oc-told li { padding-left: 10px; border-left: 3px solid var(--kn-line); } .oc-told li.is-mine { border-color: var(--kn-gold); }
.oc-buttons { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--kn-size-gap); }

@media (max-width: 760px) and (orientation: landscape) { .oc-calls { grid-template-columns: minmax(0, .55fr) repeat(3, minmax(0, 1fr)); } .kn .oc-move { padding: 4px 5px; } }
/* Upright: the calls are stacked under the thumb. */
@media (orientation: portrait) {
  .kn .oc-caller { width: 100%; border-radius: 0; }
  .oc-dock { min-height: calc(318px + env(safe-area-inset-bottom, 0px)); align-content: center; }
  .oc-calls, .oc-after, .oc-playing { grid-template-columns: minmax(0, 1fr); }
  .kn .oc-told { max-height: 190px; } .oc-buttons .kn-btn { flex: 1; }
}
@media (prefers-reduced-motion: reduce) { .oc-strain i { transition: none; } }
`;
