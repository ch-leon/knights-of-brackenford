// src/labs/knights/melee/style.ts — the strips over the field, on top of the lab's own stylesheet:
// both teams along the top, the caller, and a dock. 844×390 first.
export const MELEE_LAB_CSS = `
.kl.ml { display: block; padding: 0; background: #6bbd45; overscroll-behavior: none; touch-action: manipulation; }
.ml-stage { position: absolute; inset: 0; overflow: hidden; }
.ml-stage canvas { display: block; width: 100%; height: 100%; }
.kl.ml button, .kl.ml a.kl-back { min-height: 44px; min-width: 44px; }

.ml-top { position: absolute; inset: 0 0 auto; display: grid; grid-template-columns: auto minmax(0, 1fr) 112px minmax(0, 1fr) 44px auto auto; gap: 5px; align-items: center; padding: calc(var(--t) + 4px) max(8px, var(--r)) 4px max(8px, var(--l)); background: var(--ink); }
.ml-team { display: flex; gap: 5px; min-width: 0; }
.ml-right { justify-content: flex-end; }
.ml-man { width: 42px; height: 44px; flex: 0 1 42px; min-width: 0; border-radius: 6px; overflow: hidden; background: #cdb48d; border: 2px solid var(--cloth); display: grid; grid-template-rows: minmax(0, 1fr) 6px; }
.ml-man img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; min-height: 0; }
.ml-man i { background: var(--ink); display: block; }
.ml-man i::before { content: ""; display: block; height: 6px; width: calc(var(--wind, 1) * 100%); background: #8fdc6a; }
.ml-man.is-low i::before { background: #ff7d5c; }
.ml-man.is-down { opacity: .42; } .ml-man.is-down img { filter: grayscale(1); }
.ml-mid { display: grid; gap: 2px; justify-items: center; text-align: center; min-width: 0; }
.ml-badge { font: 400 21px/20px "Jersey 10", "Inter", sans-serif; white-space: nowrap; }
.ml-badge.is-hot { color: var(--gold); }
.ml-sub { font-size: 11px; line-height: 14px; color: var(--soft); font-variant-numeric: tabular-nums; }

.ml-caller { position: absolute; top: calc(var(--t) + 52px); left: 50%; transform: translateX(-50%); width: max-content; max-width: calc(100% - max(16px, var(--l) + var(--r) + 16px)); padding: 3px 16px 4px; background: var(--gold); color: #2a1c10; font: 400 21px/1.1 "Jersey 10", "Inter", sans-serif; text-align: center; border-radius: 0 0 8px 8px; pointer-events: none; }

.ml-dock { position: absolute; inset: auto 0 0; min-height: calc(72px + var(--b)); padding: 6px max(8px, var(--r)) calc(6px + var(--b)) max(8px, var(--l)); background: var(--ink); display: grid; align-items: center; gap: 6px; }
.ml-place { grid-template-columns: repeat(4, minmax(0, 1fr)) 92px; }
.ml-card { min-width: 0; display: grid; gap: 4px; padding: 4px; border-radius: 7px; background: var(--panel); }
.ml-who { display: grid; grid-template-columns: 30px minmax(0, 1fr); gap: 0 6px; align-items: center; }
.ml-who img { width: 30px; height: 30px; border-radius: 5px; background: #cdb48d; object-fit: cover; }
.ml-who b { font: 400 20px/16px "Jersey 10", "Inter", sans-serif; } .ml-who small { display: block; font-size: 11px; line-height: 13px; color: var(--soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ml-who small.is-good { color: #a5e08a; } .ml-who small.is-bad { color: #ffb59b; }
.ml-posts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 3px; }
.kl.ml .ml-posts button { min-width: 0; padding: 0 2px; font-size: 12px; }
.ml-go-stack { display: grid; gap: 4px; align-self: stretch; }
.kl.ml button.ml-go { background: var(--gold); border-color: var(--gold); color: #2a1c10; }

.ml-shouts { grid-template-columns: minmax(0, .8fr) repeat(4, minmax(0, 1.1fr)); }
.ml-prompt { display: grid; gap: 2px; font-size: 12px; line-height: 1.25; color: var(--soft); }
.ml-prompt b { font: 400 22px/1 "Jersey 10", "Inter", sans-serif; color: var(--text); }
.kl.ml button.ml-shout { height: 60px; padding: 0 4px; border-color: var(--gold); }
.ml-face { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; justify-items: center; }
.ml-face b { font: 400 21px/19px "Jersey 10", "Inter", sans-serif; white-space: nowrap; }
.ml-face small { font-size: 11px; line-height: 13px; font-weight: 500; white-space: nowrap; }
.ml-gain { color: #a5e08a; } .ml-risk { color: #ffb59b; }
.kl.ml button[aria-pressed="true"] .ml-face small { color: inherit; }

.ml-after { grid-template-columns: minmax(0, 1fr) auto; }
.ml-why { list-style: none; margin: 0; padding: 0; display: grid; gap: 3px; font-size: 14px; line-height: 18px; }
.ml-buttons { display: flex; gap: 6px; }

.ml-panel { position: absolute; left: 50%; top: calc(var(--t) + 58px); transform: translateX(-50%); width: min(700px, calc(100% - max(16px, var(--l) + var(--r) + 16px))); max-height: calc(100% - var(--t) - var(--b) - 64px); overflow: hidden auto; padding: 10px 12px; border-radius: 10px; background: var(--panel); border: 1px solid var(--line); display: grid; gap: 8px; }
.ml-panel:focus { outline: none; }
.ml-panel h2 { font-size: 21px; line-height: 1; }
.ml-pool { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
.kl.ml button.ml-pick { height: auto; padding: 5px; display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 2px 8px; justify-items: start; text-align: left; }
.ml-pick img { width: 44px; height: 44px; border-radius: 5px; background: #cdb48d; object-fit: cover; }
.ml-pick b { font: 400 20px/18px "Jersey 10", "Inter", sans-serif; } .ml-pick small { display: block; font-size: 11px; line-height: 14px; font-weight: 500; }
.ml-pick .ml-stats { grid-column: 1 / -1; font-variant-numeric: tabular-nums; }
.ml-foot { display: flex; gap: 6px; align-items: center; } .ml-foot span { margin-right: auto; color: var(--soft); }

@media (max-width: 760px) { .ml-top { grid-template-columns: auto minmax(0, 1fr) 84px minmax(0, 1fr) 44px auto auto; gap: 3px; } .ml-team { gap: 2px; } .ml-place { grid-template-columns: repeat(4, minmax(0, 1fr)) 76px; } .ml-shouts { gap: 4px; } .ml-who { gap: 0 4px; } .ml-who small { font-size: 10px; } .ml-face small { font-size: 10px; } .ml-face b { font-size: 18px; } }
/* Upright: teams on their own row, everything else stacked under the thumb. */
@media (orientation: portrait) {
  .ml-top { grid-template-columns: auto minmax(0, 1fr) 44px auto auto; } .ml-mid { grid-column: 2; grid-row: 1; } .ml-team { grid-row: 2; grid-column: 1 / span 2; } .ml-right { grid-column: 3 / -1; }
  .ml-caller { top: calc(var(--t) + 102px); width: 100%; max-width: 100%; border-radius: 0; }
  .ml-place { grid-template-columns: repeat(2, minmax(0, 1fr)); } .ml-go-stack { grid-column: 1 / -1; grid-template-columns: 1fr 1fr; } .ml-shouts { grid-template-columns: repeat(2, minmax(0, 1fr)); } .ml-prompt { grid-column: 1 / -1; } .ml-after { grid-template-columns: minmax(0, 1fr); } .ml-buttons button { flex: 1; }
  .ml-pool { grid-template-columns: repeat(2, minmax(0, 1fr)); } .ml-panel { top: calc(var(--t) + 106px); max-height: calc(100% - var(--t) - var(--b) - 112px); }
}
`;
