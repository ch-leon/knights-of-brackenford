// src/knights/melee/screen/style.ts — the strips over the field, on top of the joust screen's stylesheet:
// both teams along the top, the caller, and a dock. 844×390 first. Every rule starts from .ml, so a host's own
// styles for text don't win.
export const MELEE_CSS = `
.jl.ml { display: block; padding: 0; background: #6bbd45; overscroll-behavior: none; touch-action: manipulation; }
.ml .ml-stage { position: absolute; inset: 0; overflow: hidden; }
.ml .ml-stage canvas { display: block; width: 100%; height: 100%; }
.jl.ml button, .jl.ml a { min-height: 44px; min-width: 44px; }
.jl.ml button[aria-pressed="true"] { background: var(--gold); border-color: var(--gold); color: #2a1c10; }
.jl.ml button:disabled { opacity: .45; }

.ml .ml-top { position: absolute; inset: 0 0 auto; display: grid; grid-template-columns: auto minmax(0, 1fr) 128px minmax(0, 1fr) 44px auto auto; gap: 5px; align-items: center; padding: calc(var(--t) + 4px) max(8px, var(--r)) 4px max(8px, var(--l)); background: var(--ink); }
.ml .ml-team { display: flex; gap: 5px; min-width: 0; }
.ml .ml-right { justify-content: flex-end; }
.ml .ml-man { width: 42px; height: 44px; flex: 0 1 42px; min-width: 0; border-radius: 6px; overflow: hidden; background: #cdb48d; border: 2px solid var(--cloth); display: grid; grid-template-rows: minmax(0, 1fr) 6px; }
.ml .ml-man > :first-child { width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; min-height: 0; }
.ml .ml-man i { background: var(--ink); display: block; }
.ml .ml-man i::before { content: ""; display: block; height: 6px; width: calc(var(--wind, 1) * 100%); background: #8fdc6a; }
.ml .ml-man.is-low i::before { background: #ff7d5c; }
.ml .ml-man.is-down { opacity: .42; } .ml .ml-man.is-down > :first-child { filter: grayscale(1); }
.ml .ml-mid { display: grid; gap: 2px; justify-items: center; text-align: center; min-width: 0; }
.ml .ml-badge { font: 400 21px/20px "Jersey 10", "Inter", sans-serif; white-space: nowrap; }
.ml .ml-badge.is-hot { color: var(--gold); }
.ml .ml-sub { font-size: 11px; line-height: 14px; color: var(--soft); font-variant-numeric: tabular-nums; }

.ml .ml-caller { position: absolute; top: calc(var(--t) + 52px); left: 50%; transform: translateX(-50%); width: max-content; max-width: calc(100% - max(16px, var(--l) + var(--r) + 16px)); padding: 3px 16px 4px; background: var(--gold); color: #2a1c10; font: 400 21px/1.1 "Jersey 10", "Inter", sans-serif; text-align: center; border-radius: 0 0 8px 8px; pointer-events: none; }

.ml .ml-dock { position: absolute; inset: auto 0 0; min-height: calc(72px + var(--b)); padding: 6px max(8px, var(--r)) calc(6px + var(--b)) max(8px, var(--l)); background: var(--ink); display: grid; align-items: center; gap: 6px; }
.ml .ml-place { grid-template-columns: repeat(4, minmax(0, 1fr)) 92px; }
.ml .ml-card { min-width: 0; display: grid; gap: 4px; padding: 4px; border-radius: 7px; background: var(--panel); }
.ml .ml-who { display: grid; grid-template-columns: 30px minmax(0, 1fr); gap: 0 6px; align-items: center; }
.ml .ml-who > :first-child { width: 30px; height: 30px; border-radius: 5px; background: #cdb48d; object-fit: cover; }
.ml .ml-who > span { min-width: 0; } .ml .ml-who b { display: block; font: 400 20px/16px "Jersey 10", "Inter", sans-serif; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .ml .ml-who small { display: block; font-size: 11px; line-height: 13px; color: var(--soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ml .ml-who small.is-good { color: #a5e08a; } .ml .ml-who small.is-bad { color: #ffb59b; }
.ml .ml-posts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 3px; }
.jl.ml .ml-posts button { min-width: 0; padding: 0 2px; font-size: 12px; }
.jl.ml button.ml-horn { align-self: stretch; white-space: normal; line-height: 1.25; }
.jl.ml button.ml-go { background: var(--gold); border-color: var(--gold); color: #2a1c10; }

.ml .ml-shouts { grid-template-columns: minmax(0, .8fr) repeat(4, minmax(0, 1.1fr)); }
.ml .ml-prompt { display: grid; gap: 2px; font-size: 12px; line-height: 1.25; color: var(--soft); }
.ml .ml-prompt b { font: 400 22px/1 "Jersey 10", "Inter", sans-serif; color: var(--text); }
.jl.ml button.ml-shout { height: 60px; padding: 0 4px; border-color: var(--gold); }
.ml .ml-face { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; justify-items: center; }
.ml .ml-face b { font: 400 21px/19px "Jersey 10", "Inter", sans-serif; white-space: nowrap; }
.ml .ml-face small { font-size: 11px; line-height: 13px; font-weight: 500; white-space: nowrap; }
.ml .ml-gain { color: #a5e08a; } .ml .ml-risk { color: #ffb59b; }
.jl.ml button[aria-pressed="true"] .ml-face small { color: inherit; }

.ml .ml-after { grid-template-columns: minmax(0, 1fr) auto; }
.ml .ml-why { list-style: none; margin: 0; padding: 0; display: grid; gap: 3px; font-size: 14px; line-height: 18px; }
.ml .ml-buttons { display: flex; gap: 6px; }

@media (max-width: 760px) { .ml .ml-top { grid-template-columns: auto minmax(0, 1fr) 84px minmax(0, 1fr) 44px auto auto; gap: 3px; } .ml .ml-team { gap: 2px; } .ml .ml-place { grid-template-columns: repeat(4, minmax(0, 1fr)) 76px; } .ml .ml-shouts { gap: 4px; } .ml .ml-who { gap: 0 4px; } .ml .ml-who small { font-size: 10px; } .ml .ml-face small { font-size: 10px; } .ml .ml-face b { font-size: 18px; } }
/* Upright: teams on their own row, everything else stacked under the thumb. */
@media (orientation: portrait) {
  .ml .ml-top { grid-template-columns: auto minmax(0, 1fr) 44px auto auto; } .ml .ml-mid { grid-column: 2; grid-row: 1; } .ml .ml-team { grid-row: 2; grid-column: 1 / span 2; } .ml .ml-right { grid-column: 3 / -1; }
  .ml .ml-caller { top: calc(var(--t) + 102px); width: 100%; max-width: 100%; border-radius: 0; }
  .ml .ml-place { grid-template-columns: repeat(2, minmax(0, 1fr)); } .ml .ml-horn { grid-column: 1 / -1; } .ml .ml-shouts { grid-template-columns: repeat(2, minmax(0, 1fr)); } .ml .ml-prompt { grid-column: 1 / -1; } .ml .ml-after { grid-template-columns: minmax(0, 1fr); } .ml .ml-buttons button { flex: 1; }
}
`;
