// src/labs/knights/melee/style.ts — what the melee lab adds to the melee screen: the panel for choosing teams.
// Goes between the art lab's stylesheet and the screen's own.
export const MELEE_LAB_CSS = `
.ml-panel { position: absolute; left: 50%; top: calc(var(--t) + 58px); transform: translateX(-50%); width: min(700px, calc(100% - max(16px, var(--l) + var(--r) + 16px))); max-height: calc(100% - var(--t) - var(--b) - 64px); overflow: hidden auto; padding: 10px 12px; border-radius: 10px; background: var(--panel); border: 1px solid var(--line); display: grid; gap: 8px; }
.ml-panel:focus { outline: none; }
.ml-panel h2 { font-size: 21px; line-height: 1; }
.ml-pool { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
.jl.ml button.ml-pick { height: auto; padding: 5px; display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 2px 8px; justify-items: start; text-align: left; }
.ml-pick img { width: 44px; height: 44px; border-radius: 5px; background: #cdb48d; object-fit: cover; }
.ml-pick b { font: 400 20px/18px "Jersey 10", "Inter", sans-serif; } .ml-pick small { display: block; font-size: 11px; line-height: 14px; font-weight: 500; }
.ml-pick .ml-stats { grid-column: 1 / -1; font-variant-numeric: tabular-nums; }
.ml-foot { display: flex; gap: 6px; align-items: center; } .ml-foot span { margin-right: auto; color: var(--soft); }
@media (orientation: portrait) { .ml-pool { grid-template-columns: repeat(2, minmax(0, 1fr)); } .ml-panel { top: calc(var(--t) + 106px); max-height: calc(100% - var(--t) - var(--b) - 112px); } }
`;
