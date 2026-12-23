// src/labs/knights/villageStyle.ts — the village tab: the town fills the screen, controls sit in
// the corners, and one panel slides over the right. Everything you tap is at least 44px.
export const VILLAGE_CSS = `
.kl { grid-template-rows: 48px minmax(0, 1fr); }
.kl-top { padding: 2px 8px; } .kl-top button, .kl .kl-top a.kl-back { min-height: 44px; min-width: 44px; }
.kv { position: relative; min-width: 0; min-height: 0; overflow: hidden; background: #0e1322; --panel-w: 244px; }
.kv button { min-width: 44px; min-height: 44px; }
.kv-box { position: absolute; inset: 0; display: grid; place-items: center; overflow: hidden; }
.kv-box canvas { grid-area: 1 / 1; display: block; }
.kv-box canvas:first-child { touch-action: none; cursor: grab; }
.kv-box canvas + canvas { pointer-events: none; }
.kv-tl, .kv-tr, .kv-bl, .kv-br { position: absolute; display: flex; gap: 6px; z-index: 1; }
.kv-tl { left: 8px; top: 8px; pointer-events: none; }
.kv-tr { right: 8px; top: 8px; } .kv-br { right: 8px; bottom: calc(8px + var(--b)); } .kv-bl { left: 8px; bottom: calc(8px + var(--b)); }
.kv.kv-open .kv-tr { right: calc(var(--panel-w) + 8px); } .kv.kv-open .kv-br { display: none; }
.kv.kv-open .kv-say { max-width: calc(100% - var(--panel-w) - 228px); } .kv.kv-placing .kv-say, .kv.kv-placing .kv-bl, .kv.kv-placing .kv-br { display: none; }

.kv-purse { display: flex; align-items: center; gap: 12px; min-height: 40px; padding: 0 12px; border-radius: 8px; background: rgb(31 41 66 / .94); border: 1px solid var(--line); font: 400 24px/1 "Jersey 10", "Inter", sans-serif; font-variant-numeric: tabular-nums; }
.kv-purse > span { display: inline-flex; align-items: center; gap: 6px; }
.kv-coin { width: 15px; height: 15px; border-radius: 50%; background: #f4c653; box-shadow: inset 0 0 0 2px #b97f22, inset 3px 3px 0 1px #ffe79a; flex: none; }
.kv-day { width: 52px; height: 7px; border-radius: 4px; background: #10162a; overflow: hidden; }
.kv-day i { display: block; height: 100%; background: #f4c653; transform-origin: left; }
.kv .kv-speeds { display: flex; gap: 0; } .kv .kv-speeds button { border-radius: 0; min-width: 48px; font: 400 21px/1 "Jersey 10", "Inter", sans-serif; }
.kv .kv-speeds button + button { border-left: 0; } .kv .kv-speeds button:first-child { border-radius: 8px 0 0 8px; } .kv .kv-speeds button:last-child { border-radius: 0 8px 8px 0; }
.kv-pause { display: flex; gap: 4px; } .kv-pause i { width: 4px; height: 14px; background: currentColor; }
.kv button.kv-build { min-width: 104px; min-height: 52px; border-radius: 10px; background: var(--gold); border-color: #ffe79a; color: #2a1c10; font: 400 27px/1 "Jersey 10", "Inter", sans-serif; }

.kv-say { position: absolute; bottom: calc(8px + var(--b)); left: 220px; max-width: min(430px, calc(100% - 340px)); z-index: 1; padding: 7px 12px; border-radius: 8px; background: rgb(20 26 44 / .92); color: var(--text); font-size: 14px; pointer-events: none; opacity: 0; transform: translateY(4px); transition: opacity 160ms ease-out, transform 160ms ease-out; }
.kv-say.kv-on { opacity: 1; transform: none; }

.kv-panel { position: absolute; z-index: 2; top: 0; right: 0; bottom: 0; width: var(--panel-w); display: flex; flex-direction: column; background: var(--panel); border-left: 1px solid var(--line); }
.kv-head { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 4px 4px 12px; border-bottom: 1px solid var(--line); }
.kv-head h2 { font-size: 24px; line-height: 1; overflow-wrap: anywhere; } .kv-head button { border-color: transparent; background: none; font-size: 20px; }
.kv-body { flex: 1; min-height: 0; overflow: hidden auto; overscroll-behavior: contain; padding: 8px; display: flex; flex-direction: column; gap: 8px; scrollbar-width: thin; scrollbar-color: var(--line) transparent; }
.kv-body > * { flex: none; }
.kv .kv-weeks { grid-template-columns: repeat(4, 1fr); }
.kv-foot { flex: none; display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding: 6px 8px calc(6px + var(--b)); border-top: 1px solid var(--line); }
.kv-body h3 { font-size: 18px; line-height: 1; color: var(--soft); margin-top: 2px; }
.kv-body p { font-size: 13px; } .kv-body ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 4px; font-size: 13px; }
.kv-body li b { color: var(--gold); font-weight: 600; }
.kv button.kv-card { width: 100%; min-height: 60px; padding: 4px 8px 4px 4px; display: grid; grid-template-columns: 70px minmax(0, 1fr) auto; gap: 8px; text-align: left; align-items: center; justify-content: stretch; }
.kv-card canvas { width: 70px; height: 50px; image-rendering: auto; }
.kv-card b { display: block; font: 400 19px/1 "Jersey 10", "Inter", sans-serif; } .kv-card small { display: block; margin-top: 3px; font-size: 12px; line-height: 1.2; font-weight: 500; color: var(--soft); }
.kv-cost { display: inline-flex; align-items: center; gap: 4px; font: 400 20px/1 "Jersey 10", "Inter", sans-serif; } .kv-dear .kv-cost { color: #ff9a8c; }
.kv-energy { height: 8px; border-radius: 4px; background: var(--ink); overflow: hidden; } .kv-energy i { display: block; height: 100%; background: #9df28a; }
.kv-up { color: #9df28a; font-size: 12px; }

.kv-place { position: absolute; z-index: 2; left: 8px; right: 8px; bottom: calc(8px + var(--b)); margin: 0 auto; max-width: 640px; min-height: 60px; display: flex; align-items: center; gap: 8px; padding: 6px 8px 6px 14px; border-radius: 10px; background: rgb(31 41 66 / .97); border: 1px solid var(--line); }
.kv-place div { flex: 1; min-width: 0; } .kv-place h2 { font-size: 22px; line-height: 1; display: flex; gap: 8px; align-items: center; } .kv-place p { margin-top: 3px; font-size: 13px; line-height: 1.25; }
.kv-place p.kv-no { color: #ffb0a4; } .kv-place p.kv-yes { color: var(--gold); }
.kv-place button.kv-go { min-width: 96px; background: var(--gold); border-color: #ffe79a; color: #2a1c10; font: 400 24px/1 "Jersey 10", "Inter", sans-serif; }
@media (orientation: portrait) {
  .kv-panel { top: auto; left: 0; width: auto; height: 52%; border-left: 0; border-top: 1px solid var(--line); }
  .kv.kv-open .kv-tr { right: 8px; } .kv.kv-open .kv-bl { display: none; }
  .kv-tl { flex-direction: column; } .kv-say, .kv.kv-open .kv-say { top: 108px; bottom: auto; left: 8px; max-width: calc(100% - 16px); }
}
@media (prefers-reduced-motion: reduce) { .kv-say { transition: none; } }
`;
