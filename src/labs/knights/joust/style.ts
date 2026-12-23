// src/labs/knights/joust/style.ts — the broadcast layer over the lists, on top of the lab's own
// stylesheet. Three strips that never meet: scoreboard, caller, dock. 844×390 first.
export const JOUST_LAB_CSS = `
.kl.jl { display: block; padding: 0; background: #6bbd45; overscroll-behavior: none; touch-action: manipulation; }
.jl-stage { position: absolute; inset: 0; overflow: hidden; }
.jl-stage canvas { display: block; width: 100%; height: 100%; }
.kl.jl button, .kl.jl a.kl-back { min-height: 44px; min-width: 44px; }

.jl-top {
  position: absolute; inset: 0 0 auto; display: grid; grid-template-columns: auto minmax(0, 1fr) 100px minmax(0, 1fr) auto 44px auto; gap: 5px; align-items: stretch;
  padding: calc(var(--t) + 4px) max(8px, var(--r)) 4px max(8px, var(--l)); background: var(--ink);
}
.jl-plate { min-width: 0; height: 44px; display: flex; align-items: center; gap: 6px; border-radius: 6px; overflow: hidden; background: var(--panel); box-shadow: inset 5px 0 0 var(--cloth), inset 7px 0 0 var(--trim); padding-left: 10px; }
.jl-right { flex-direction: row-reverse; box-shadow: inset -5px 0 0 var(--cloth), inset -7px 0 0 var(--trim); padding: 0 10px 0 0; }
.jl-face { flex: none; width: 36px; height: 36px; border-radius: 5px; overflow: hidden; background: #cdb48d; }
.jl-face img { display: block; width: 100%; height: 100%; object-fit: cover; }
.jl-who { flex: 1;  min-width: 0; display: grid; gap: 2px; }
.jl-line { display: flex; align-items: center; gap: 5px; min-width: 0; }
.jl-right .jl-line { flex-direction: row-reverse; }
.jl-name { font: 400 21px/20px "Jersey 10", "Inter", sans-serif; white-space: nowrap; }
.jl-crest { flex: none; height: 20px; }
.jl-crest canvas { display: block; height: 20px; width: auto; }
.jl-house { min-width: 0; font-size: 11px; line-height: 16px; color: var(--soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.jl-pips { flex: none; display: flex; gap: 3px; }
.jl-pip { width: 17px; height: 17px; border-radius: 4px; display: grid; place-items: center; font: 700 11px/1 "Inter", system-ui, sans-serif; background: var(--ink); color: var(--soft); box-shadow: inset 0 0 0 1px var(--line); }
.jl-pip[data-o="next"] { box-shadow: inset 0 0 0 2px var(--text); }
.jl-pip[data-o="glance"] { background: var(--line); color: var(--text); box-shadow: none; }
.jl-pip[data-o="shatter"], .jl-pip[data-o="crack"], .jl-pip[data-o="unhorse"] { background: var(--gold); color: #2a1c10; box-shadow: none; }
.jl-score { flex: none; min-width: 30px; padding: 0 4px; text-align: center; font: 400 36px/44px "Jersey 10", "Inter", sans-serif; font-variant-numeric: tabular-nums; }
.jl-plate.is-winner .jl-score { background: var(--gold); color: #2a1c10; }
.jl-mid { display: grid; align-content: center; justify-items: center; gap: 2px; min-width: 0; text-align: center; }
.jl-badge { font: 400 21px/20px "Jersey 10", "Inter", sans-serif; white-space: nowrap; }
.jl-badge.is-hot { color: var(--gold); }
.jl-sub { font-size: 11px; line-height: 14px; color: var(--soft); font-variant-numeric: tabular-nums; }

.kl.jl button.jl-view { padding: 0 5px; }
.jl-views { display: flex; }
.jl-views i { padding: 6px 7px; border-radius: 5px; font-style: normal; color: var(--soft); }
.jl-views i.is-on { background: var(--gold); color: #2a1c10; }

.jl-caller {
  position: absolute; top: calc(var(--t) + 52px); left: 50%; transform: translateX(-50%); max-width: calc(100% - max(16px, var(--l) + var(--r) + 16px)); padding: 3px 16px 4px;
  background: var(--gold); color: #2a1c10; font: 400 21px/1.1 "Jersey 10", "Inter", sans-serif; text-align: center; border-radius: 0 0 8px 8px; white-space: nowrap; pointer-events: none;
}

.jl-dock {
  position: absolute; inset: auto 0 0; box-sizing: border-box; min-height: calc(72px + var(--b)); padding: 6px max(8px, var(--r)) calc(6px + var(--b)) max(8px, var(--l));
  background: var(--ink); display: grid; align-items: center; gap: 8px;
}
.jl-calls { grid-template-columns: minmax(0, 1fr) repeat(3, minmax(0, 1.15fr)); }
.jl-prompt { display: grid; gap: 2px; font-size: 13px; line-height: 1.25; color: var(--soft); }
.jl-prompt b { font: 400 22px/1 "Jersey 10", "Inter", sans-serif; color: var(--text); }
.kl.jl button.jl-call { height: 60px; padding: 0 6px; border-color: var(--gold); }
.jl-face-of { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; justify-items: center; }
.jl-face-of b { font: 400 23px/20px "Jersey 10", "Inter", sans-serif; }
.jl-face-of i { margin-left: 6px; font: 500 12px/14px "Inter", system-ui, sans-serif; color: var(--gold); }
.jl-face-of small { font-size: 12px; line-height: 14px; font-weight: 500; white-space: nowrap; }
.jl-gain { color: #a5e08a; } .jl-risk { color: #ffb59b; }

.jl-ride { grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); font: 400 22px/1.1 "Jersey 10", "Inter", sans-serif; }
.jl-chip:first-child { text-align: right; } .jl-vs { color: var(--soft); }

.jl-after { grid-template-columns: minmax(0, 1fr) auto; }
.jl-why { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; font-size: 13px; line-height: 17px; }
.jl-why li { padding-left: 14px; position: relative; }
.jl-why li::before { content: ""; position: absolute; left: 0; top: 5px; width: 7px; height: 7px; border-radius: 2px; background: var(--line); }
.jl-why li[data-for="left"]::before { background: var(--left-cloth, var(--gold)); } .jl-why li[data-for="right"]::before { background: var(--right-cloth, var(--soft)); }
.jl-buttons { display: flex; gap: 6px; }
.jl-buttons button { min-width: 84px; }
.kl.jl button.jl-go { background: var(--gold); border-color: var(--gold); color: #2a1c10; }

.jl-panel {
  position: absolute; left: 50%; top: calc(var(--t) + 58px); transform: translateX(-50%); width: min(640px, calc(100% - max(16px, var(--l) + var(--r) + 16px))); max-height: calc(100% - var(--t) - var(--b) - 64px);
  overflow: hidden auto; padding: 10px 12px; border-radius: 10px; background: var(--panel); border: 1px solid var(--line); display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 16px;
}
.jl-panel:focus { outline: none; }
.jl-corner { display: grid; gap: 6px; align-content: start; min-width: 0; }
.jl-corner h2 { font-size: 21px; line-height: 1; }
.kl.jl .jl-corner button.kl-face { height: 46px; }
.jl-about { font-size: 12px; line-height: 1.35; color: var(--soft); }
.jl-panel-foot { grid-column: 1 / -1; display: flex; align-items: center; gap: 6px; }
.jl-seed { margin-right: auto; color: var(--soft); font-variant-numeric: tabular-nums; }

@media (max-width: 760px) { .jl-top { grid-template-columns: auto minmax(0, 1fr) 96px minmax(0, 1fr) auto 44px auto; gap: 4px; } .jl-house { display: none; } }
/* Upright: names over the lists, calls stacked under the thumb. */
@media (orientation: portrait) {
  .jl-top { grid-template-columns: auto minmax(0, 1fr) auto 44px auto; } .jl-mid { grid-column: 2; grid-row: 1; } .jl-plate { grid-column: span 2; grid-row: 2; } .jl-mid + .jl-plate { grid-column: span 3; }
  .kl.jl button.jl-view { padding: 0 3px; } .jl-views i { padding: 6px 5px; }
  .jl-caller { top: calc(var(--t) + 102px); white-space: normal; width: 100%; max-width: 100%; border-radius: 0; }
  .jl-calls, .jl-after { grid-template-columns: minmax(0, 1fr); } .jl-buttons button { flex: 1; }
  .jl-dock { min-height: calc(250px + var(--b)); align-content: center; } .jl-panel { grid-template-columns: minmax(0, 1fr); top: calc(var(--t) + 106px); max-height: calc(100% - var(--t) - var(--b) - 112px); }
}
`;
