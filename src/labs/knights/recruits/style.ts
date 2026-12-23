// src/labs/knights/recruits/style.ts — the recruit lab, on top of the art lab's stylesheet. For a
// phone on its side (844×390) first. Everything you can tap is at least 44px each way.
export const RECRUIT_LAB_CSS = `
.rl { grid-template-rows: 52px minmax(0, 1fr); --paper: #ead9b8; --paper-edge: #b99c74; --brown: #3a2418; --brown-soft: #6b4c36; }
.rl button, .rl a.kl-back, .rl select, .rl input { min-height: 44px; min-width: 44px; }
.rl .kl-top { gap: 6px; }
.rl .kl-tabs button { min-width: 68px; }
.rl-step { display: flex; align-items: stretch; }
.rl-step button { font-size: 18px; }
.rl-step button:first-child { border-radius: 6px 0 0 6px; } .rl-step button:last-child { border-radius: 0 6px 6px 0; }
.rl-step label { display: grid; align-content: center; justify-items: center; width: 60px; min-height: 44px; border: solid var(--line); border-width: 1px 0; background: var(--ink); position: relative; }
.rl-step label span { position: absolute; top: 4px; font-size: 10px; line-height: 1; color: var(--soft); pointer-events: none; }
.rl-step input { width: 100%; height: 42px; min-width: 0; min-height: 0; padding: 14px 0 0; border: 0; background: none; color: var(--text); text-align: center; font: 600 16px/1 "Inter", system-ui, sans-serif; font-variant-numeric: tabular-nums; appearance: textfield; -moz-appearance: textfield; }
.rl-step input::-webkit-inner-spin-button, .rl-step input::-webkit-outer-spin-button { appearance: none; margin: 0; }
.rl select { width: 100%; padding: 0 8px; border: 1px solid var(--line); border-radius: 6px; background: var(--raised); color: var(--text); font: 600 16px/1 "Inter", system-ui, sans-serif; }
.rl select:disabled { opacity: .45; }
.rl-main { min-width: 0; min-height: 0; display: grid; }

/* The board: five slips of parchment pinned to a plank. */
.rl-board {
  min-height: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 148px)); justify-content: space-evenly; gap: 6px; padding: 8px 8px calc(8px + var(--b)); overflow: hidden auto;
  background: repeating-linear-gradient(0deg, #4a3022 0 62px, #3a2419 62px 64px, #523626 64px 126px, #3a2419 126px 128px);
}
.rl button.rl-card, .rl .rl-named { display: grid; align-content: start; justify-content: stretch; height: auto; padding: 0; overflow: hidden; border: 2px solid var(--paper-edge); border-radius: 5px; background: var(--paper); color: var(--brown); text-align: left; }
.rl button.rl-card.rl-star { border-color: var(--gold); box-shadow: 0 0 0 1px var(--gold); }
.rl-slip { display: flex; flex-direction: column; min-height: 100%; padding: 0 6px 6px; gap: 2px; }
.rl-photo { position: relative; display: block; margin: 0 -6px 3px; background: #d6bf9e; border-bottom: 2px solid var(--paper-edge); text-align: center; line-height: 0; }
.rl-photo canvas { width: 144px; max-width: 100%; }
.rl-photo i { position: absolute; bottom: 0; left: 0; padding: 4px 6px; border-radius: 0 4px 0 0; background: var(--paper-edge); color: #2a1810; font: 700 11px/1 "Inter", system-ui, sans-serif; }
.rl-star .rl-photo i.rl-tier { background: var(--gold); }
.rl-prospect .rl-photo i.rl-tier { background: #a9c39a; }
.rl-photo i.rl-new { left: auto; right: 0; border-radius: 4px 0 0; background: #a3322c; color: #fff; }
.rl-slip b { font: 400 19px/.95 "Jersey 10", "Inter", sans-serif; overflow-wrap: anywhere; min-height: 1.9em; }
.rl-slip em { font: italic 500 12px/1.15 "Inter", system-ui, sans-serif; color: var(--brown-soft); }
.rl-tags { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 3px; padding: 3px 0; }
.rl-tags span { padding-left: 5px; border-left: 3px solid #b58a2c; font-size: 12px; line-height: 1.15; } .rl-tags span[data-kind="good"] { border-color: #4d8a45; } .rl-tags span[data-kind="bad"] { border-color: #a3322c; }
.rl-line { display: flex; justify-content: space-between; align-items: baseline; gap: 4px; font-size: 12px; white-space: nowrap; }
.rl-line strong { font: 400 25px/.8 "Jersey 10", "Inter", sans-serif; }
.rl-price { padding-top: 5px; border-top: 1px dashed var(--paper-edge); font-weight: 700; font-variant-numeric: tabular-nums; }
.rl-slip small { font-size: 12px; color: var(--brown-soft); } .rl-slip small.rl-soon { color: #97261f; font-weight: 700; }

.rl-board button.rl-card { align-content: stretch; }

/* The gallery. */
.rl-gallery { min-height: 0; min-width: 0; display: grid; grid-template-columns: 172px minmax(0, 1fr); }
.rl-gallery .kl-side button { padding: 0 4px; }
.rl-three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.rl-sheet { min-height: 0; overflow: hidden auto; overscroll-behavior: contain; padding: 8px 8px calc(8px + var(--b)); }
.rl-tiles { display: grid; gap: 5px; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); }
.rl-tiles.rl-of-mounted { grid-template-columns: repeat(auto-fill, minmax(122px, 1fr)); }
.rl-tile { display: grid; justify-items: center; gap: 2px; padding-bottom: 5px; text-align: center; }
.rl-tile canvas, .rl-tile img { display: block; width: 100%; height: auto; }
.rl-as-foot canvas, .rl-as-mounted canvas { background: linear-gradient(#a9c7d6 0 86%, #6b9c52 86%); }
.rl-tile b { font: 400 16px/.95 "Jersey 10", "Inter", sans-serif; padding: 3px 3px 0; }
.rl-tile small { font-size: 11px; line-height: 1.1; color: var(--brown-soft); }

/* One knight in full: terms, story, and the figure moving. */
.rl-full {
  position: absolute; inset: 0; z-index: 2; display: grid; grid-template-columns: 172px minmax(0, 1fr) 236px; gap: 10px; outline: none;
  padding: calc(8px + var(--t)) calc(8px + var(--r)) calc(8px + var(--b)) calc(8px + var(--l)); background: var(--paper); color: var(--brown);
}
.rl-left { min-height: 0; overflow: hidden auto; display: flex; flex-direction: column; gap: 6px; }
.rl-left > * { flex: none; }
.rl-left canvas { width: 144px; height: 144px; border: 2px solid var(--paper-edge); border-radius: 4px; align-self: center; }
.rl-sort { display: flex; align-items: center; justify-content: space-between; font-weight: 600; }
.rl-sort b { padding: 4px 6px; border-radius: 4px; background: var(--paper-edge); font-size: 11px; line-height: 1; color: #2a1810; }
.rl-sort.rl-star b { background: var(--gold); } .rl-sort.rl-prospect b { background: #a9c39a; }
.rl-terms { display: grid; grid-template-columns: 1fr 1fr; gap: 5px 8px; }
.rl-terms dt { font-size: 11px; line-height: 1.1; color: var(--brown-soft); } .rl-terms dd { font: 400 22px/.95 "Jersey 10", "Inter", sans-serif; white-space: nowrap; }
.rl-colours { display: flex; align-items: center; gap: 6px; font-size: 12px; }
.rl-colours::before { content: ""; width: 16px; height: 16px; border-radius: 3px; border: 1px solid var(--brown); background: linear-gradient(135deg, var(--cloth) 0 60%, var(--trim) 60%); }
.rl-waiting { font-size: 12px; font-weight: 700; }
.rl-about { min-height: 0; overflow: hidden auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 8px; }
.rl-about > * { flex: none; }
.rl-name h2 { font-size: 30px; line-height: .9; } .rl-name p { font-style: italic; color: var(--brown-soft); font-size: 14px; }
.rl-back { font-size: 14px; line-height: 1.35; }
.rl-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 14px; }
.rl-stat { display: grid; grid-template-columns: 22px 1fr auto; grid-template-rows: auto 7px; column-gap: 6px; align-items: center; font-size: 12px; }
.rl-stat img { width: 22px; height: 22px; object-fit: contain; grid-area: 1 / 1 / 3 / 2; } .rl-stat b { grid-area: 1 / 3; font: 400 20px/.8 "Jersey 10", "Inter", sans-serif; }
.rl-stat.is-key span { font-weight: 700; }
.rl-stat span { grid-area: 1 / 2; }
.rl-bar { grid-area: 2 / 2 / 3 / 4; height: 7px; border-radius: 2px; background: linear-gradient(90deg, #8d6b4a var(--now), #cdb28a var(--now) var(--top), #dcc8a2 var(--top)); }
.is-key .rl-bar { background: linear-gradient(90deg, #a3322c var(--now), #d9a48b var(--now) var(--top), #dcc8a2 var(--top)); }
.rl-traits { margin: 0; padding: 0; list-style: none; display: grid; gap: 5px; }
.rl-traits li { padding-left: 8px; border-left: 4px solid #b58a2c; font-size: 13px; line-height: 1.3; } .rl-traits li[data-kind="good"] { border-color: #4d8a45; } .rl-traits li[data-kind="bad"] { border-color: #a3322c; }
.rl-traits b { display: block; font: 400 19px/1 "Jersey 10", "Inter", sans-serif; }
.rl-right { min-height: 0; display: grid; grid-template-rows: 44px minmax(0, 1fr) 44px 44px; gap: 6px; }
.rl-hop { display: grid; grid-template-columns: 52px 52px 1fr; gap: 6px; } .rl-hop button { font-size: 20px; } .rl-hop .rl-close { font-size: 14px; }
.rl-stage { min-height: 0; min-width: 0; overflow: hidden; border-radius: 5px; background: #8fb8cf; display: grid; place-items: center; }
.rl-stage canvas { display: block; }
.rl-full :focus-visible, .rl-card:focus-visible { outline-color: #1f2942; }

@media (max-width: 800px) { .rl .kl-top h1 { display: none; } .rl .kl-tabs { margin-right: auto; } }
/* A shorter phone, or one with a notch: trim shoulders off the photo so the last line still fits. */
@media (orientation: landscape) and (max-height: 385px) { .rl-photo { height: 98px; overflow: hidden; } }
/* Upright: two slips across, and the card in one column. */
@media (orientation: portrait) {
  .rl { grid-template-rows: auto minmax(0, 1fr); } .rl .kl-top { flex-wrap: wrap; } .rl-board { grid-template-columns: 1fr 1fr; grid-auto-rows: max-content; align-content: start; }
  .rl-gallery { grid-template: auto minmax(0, 1fr) / minmax(0, 1fr); }
  .rl-full { grid-template-columns: minmax(0, 1fr); grid-auto-rows: max-content; overflow: hidden auto; align-content: start; } .rl-left, .rl-about { overflow: visible; } .rl-right { order: -1; grid-template-rows: 44px 230px 44px 44px; }
}
`;
