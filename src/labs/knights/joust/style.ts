// src/labs/knights/joust/style.ts — what the joust lab adds to the joust screen: its camera switch, and
// the panel for choosing who rides. Goes between the art lab's stylesheet and the screen's own.
export const JOUST_LAB_CSS = `
.jl-top .kl-hop { width: 64px; }
.jl button[aria-controls="jl-film"] { width: 64px; border-color: var(--gold); color: var(--gold); }
.jl-film {
  position: absolute; top: calc(var(--t) + 54px); left: max(4px, var(--l)); max-height: calc(100% - 56px - var(--t) - var(--b)); overflow: auto;
  display: grid; grid-template-columns: repeat(2, 86px); gap: 2px;
  padding: 3px; border-radius: 8px; background: var(--ink);
}
.jl-clock { align-self: center; text-align: center; font-variant-numeric: tabular-nums; color: var(--gold); }
.jl .jl-film button { padding: 0 3px; }
.jl-film button:disabled { opacity: .5; cursor: default; }
.jl button.jl-view { padding: 0 5px; }
.jl-views { display: flex; }
.jl-views i { padding: 6px 7px; border-radius: 5px; font-style: normal; color: var(--soft); }
.jl-views i.is-on { background: var(--gold); color: #2a1c10; }
.jl-panel {
  position: absolute; left: 50%; top: calc(var(--t) + 58px); transform: translateX(-50%); width: min(640px, calc(100% - max(16px, var(--l) + var(--r) + 16px))); max-height: calc(100% - var(--t) - var(--b) - 64px);
  overflow: hidden auto; padding: 10px 12px; border-radius: 10px; background: var(--panel); border: 1px solid var(--line); display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 16px;
}
.jl-stranger { display: flex; align-items: center; justify-content: center; gap: 8px; } .jl-stranger img { width: 36px; height: 36px; border-radius: 5px; }
.jl-panel:focus { outline: none; }
.jl-corner { display: grid; gap: 6px; align-content: start; min-width: 0; }
.jl-corner h2 { font-size: 21px; line-height: 1; }
.jl .jl-corner button.kl-face { height: 46px; }
.jl-about { font-size: 12px; line-height: 1.35; color: var(--soft); }
.jl-panel-foot { grid-column: 1 / -1; display: flex; align-items: center; gap: 6px; }
.jl-field { min-height: 32px; max-width: 190px; padding: 0 6px; border: 1px solid var(--line); border-radius: 6px; background: var(--raised); color: var(--text); font: inherit; }
.jl-seed { margin-right: auto; color: var(--soft); font-variant-numeric: tabular-nums; }
@media (orientation: portrait) {
  .jl button.jl-view { padding: 0 3px; } .jl-views i { padding: 6px 5px; }
  .jl-panel { grid-template-columns: minmax(0, 1fr); top: calc(var(--t) + 106px); max-height: calc(100% - var(--t) - var(--b) - 112px); }
}
`;
