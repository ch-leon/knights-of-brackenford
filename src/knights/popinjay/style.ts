// src/knights/popinjay/style.ts — the strips over the shooting field: archers, caller, dock. 844×390 first.
// Goes on top of the shared house stylesheet (src/knights/ui/).
export const POPINJAY_CSS = `
.pj { position: fixed; inset: 0; height: 100dvh; overflow: hidden; display: grid; grid-template-rows: auto auto minmax(0, 1fr) auto; background: #6bbd45; overscroll-behavior: none; touch-action: manipulation; }
.pj canvas, .pj img { image-rendering: pixelated; -webkit-user-drag: none; }
.pj-stage { position: absolute; inset: 0; } .pj-stage canvas { display: block; width: 100%; height: 100%; }
.pj-top { position: relative; display: flex; align-items: stretch; gap: 6px; padding: calc(4px + env(safe-area-inset-top, 0px)) var(--kn-side-r) 4px var(--kn-side-l); background: var(--kn-ink); }
.pj-top a { display: inline-flex; align-items: center; min-height: 48px; min-width: 48px; }
.pj-plates { container-type: inline-size; flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 4px; margin: 0; padding: 0; list-style: none; }
.pj-plate { min-width: 0; height: 48px; display: flex; align-items: center; gap: 5px; padding: 0 4px 0 9px; border-radius: 6px; overflow: hidden; background: var(--kn-panel); box-shadow: inset 5px 0 0 var(--cloth), inset 7px 0 0 var(--trim); border: 2px solid transparent; }
.pj-plate.is-mine { border-color: var(--kn-gold); } .pj-plate.is-now { background: var(--kn-raised); }
.pj-plate.is-winner { background: var(--kn-gold); color: var(--kn-onGold); }
.pj-face { flex: none; width: 34px; height: 34px; border-radius: 5px; overflow: hidden; background: #cdb48d; } .pj-face > * { display: block; width: 100%; height: 100%; object-fit: cover; }
.pj-who { min-width: 0; flex: 1; display: grid; }
.pj-who b { font: 400 var(--kn-text-name)/1 var(--kn-pixel); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pj .pj-took { font-size: var(--kn-text-small); line-height: 1.2; color: var(--kn-soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .pj .is-winner .pj-took { color: inherit; }

.pj-line { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: start; gap: 6px; padding: 0 var(--kn-side-r) 0 var(--kn-side-l); pointer-events: none; }
.pj .pj-caller { grid-column: 2; max-width: min(66vw, 620px); padding: 4px 16px 5px; border-radius: 0 0 8px 8px; background: var(--kn-gold); color: var(--kn-onGold); font: 400 var(--kn-text-name)/1.05 var(--kn-pixel); text-align: center; text-wrap: balance; }
.pj-tag { justify-self: start; padding: 4px 10px; border-radius: 0 0 8px 8px; background: var(--kn-ink); color: var(--kn-text); font-size: var(--kn-text-small); line-height: 1.3; } .pj-tag:last-child { grid-column: 3; justify-self: end; text-align: right; }
.pj-tag b { display: block; font: 400 var(--kn-text-name)/1 var(--kn-pixel); }
.pj-room { position: relative; min-height: 0; }

.pj-dock { position: relative; min-height: 98px; display: grid; align-content: center; gap: 5px; padding: 6px var(--kn-side-r) calc(6px + env(safe-area-inset-bottom, 0px)) var(--kn-side-l); background: var(--kn-ink); }
.pj-prompt { font-size: var(--kn-text-body); line-height: 1.25; }
.pj-prompt b { font: 400 var(--kn-text-name)/1 var(--kn-pixel); margin-right: 8px; color: var(--kn-gold); }
.pj-stands { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--kn-size-gap); }
.pj .pj-stand { min-height: 60px; padding: 4px 8px; border-color: var(--kn-gold); }
.pj .pj-stand .kn-label { font: 400 var(--kn-text-title)/1 var(--kn-pixel); } .pj .pj-stand small { color: var(--kn-text); text-wrap: balance; }
.pj .pj-stand.is-win { border-width: 3px; } .pj .pj-stand.is-win small { color: var(--kn-gold); font-weight: 700; }
.pj-after { display: flex; align-items: center; justify-content: space-between; gap: 14px; }
.pj-why { min-width: 0; display: grid; gap: 3px; font-size: var(--kn-text-body); line-height: 1.3; }
.pj-buttons { flex: none; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--kn-size-gap); }

/* Names matter more than faces, and a notch takes 47px off each side. */
@container (max-width: 800px) { .pj-face { width: 24px; height: 24px; } }
@container (max-width: 680px) { .pj-face { display: none; } }
@media (max-width: 760px) { .pj .pj-caller { max-width: 58vw; } }
@media (max-width: 760px) and (orientation: landscape) { .pj-dock { min-height: 92px; } .pj .pj-stand { min-height: 54px; } }
/* Upright: two rows of three archers, and the caller under the tags. */
@media (orientation: portrait) {
  .pj-top { flex-wrap: wrap; } .pj-plates { flex: 1 0 100%; grid-template-columns: repeat(3, minmax(0, 1fr)); order: 1; }
  .pj-line { grid-template-columns: 1fr 1fr; } .pj .pj-caller { grid-column: 1 / -1; grid-row: 1; max-width: none; justify-self: stretch; border-radius: 0; margin: 0 calc(var(--kn-side-r) * -1) 0 calc(var(--kn-side-l) * -1); } .pj-tag:last-child { grid-column: 2; }
  .pj-dock { min-height: 172px; } .pj .pj-stand { padding: 4px; } .pj .pj-stand .kn-label { font-size: var(--kn-text-name); }
  .pj-after { flex-direction: column; align-items: stretch; }
}
`;
