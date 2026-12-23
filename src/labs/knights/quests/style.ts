// src/labs/knights/quests/style.ts — the quest board, on top of the lab's own stylesheet. 844×390
// first: the board down the left, the quest and the house beside it, Send always in reach.
export const QUEST_LAB_CSS = `
.kl.ql { grid-template: auto minmax(0, 1fr) / 226px minmax(0, 1fr); touch-action: manipulation; overscroll-behavior: none; }
.kl.ql button, .kl.ql a.kl-back { min-height: 44px; min-width: 44px; }
.kl.ql button.ql-go { background: var(--gold); border-color: var(--gold); color: #2a1c10; }

.ql-top { grid-column: 1 / -1; display: flex; align-items: center; gap: 8px; padding: 4px 8px; background: var(--panel); min-width: 0; }
.ql-when { display: grid; min-width: 118px; } .ql-when h1 { font-size: 24px; line-height: 22px; }
.ql-when span { font-size: 12px; line-height: 15px; color: var(--soft); white-space: nowrap; }
.ql-when span.is-on { color: var(--gold); font-weight: 600; }
.ql-purse { flex: 1; min-width: 0; display: flex; justify-content: space-evenly; list-style: none; margin: 0; padding: 0; }
.ql-purse li { display: grid; justify-items: center; font-size: 11px; line-height: 13px; color: var(--soft); }
.ql-purse b { font: 400 22px/20px "Jersey 10", "Inter", sans-serif; color: var(--text); font-variant-numeric: tabular-nums; }

.ql-left { min-height: 0; display: grid; grid-template-rows: 44px minmax(0, 1fr); gap: 4px; padding: 6px 0 0 8px; }
.ql-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
.ql-list { min-height: 0; overflow: hidden auto; overscroll-behavior: contain; display: grid; align-content: start; gap: 4px; padding-bottom: calc(6px + var(--b)); scrollbar-width: none; }
.ql-list::-webkit-scrollbar { display: none; }
.kl.ql button.ql-card { height: 65px; padding: 5px 8px 5px 13px; display: grid; grid-template-columns: minmax(0, 1fr); justify-items: start; align-content: center; gap: 2px; text-align: left; background: var(--panel); box-shadow: inset 5px 0 0 var(--kind); }
.kl.ql button.ql-card[aria-pressed="true"] { background: var(--raised); border-color: var(--gold); color: var(--text); }
.ql-card b { font: 400 19px/18px "Jersey 10", "Inter", sans-serif; max-width: 100%; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-height: 17px; }
.ql-card small { font-size: 12px; line-height: 15px; font-weight: 500; color: var(--soft); max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ql-card small.is-last { color: #ffb59b; }
[data-kind] { --kind: var(--line); }
[data-kind="search"] { --kind: #7cc4e8; } [data-kind="war"] { --kind: #ee7d62; } [data-kind="court"] { --kind: #f0a3c6; } [data-kind="monster"] { --kind: #9bd36a; }
.ql-empty { padding: 10px 4px; font-size: 13px; color: var(--soft); }

.ql-main { min-height: 0; min-width: 0; display: grid; grid-template-rows: minmax(0, 1fr) auto auto; gap: 6px; padding: 6px 8px calc(6px + var(--b)); }
.ql-quest { min-height: 0; overflow: hidden auto; overscroll-behavior: contain; display: grid; align-content: start; gap: 5px; scrollbar-width: thin; scrollbar-color: var(--line) transparent; }
.ql-head { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.ql-head h2 { font-size: 25px; line-height: 24px; }
.ql-tag { flex: none; padding: 2px 7px; border-radius: 4px; background: var(--kind); color: #1a1420; font-size: 12px; line-height: 15px; font-weight: 700; }
.ql-from { font-size: 12px; color: var(--soft); white-space: nowrap; }
.ql-pitch { font-size: 14px; line-height: 19px; max-width: 72ch; }
.ql-tag.is-part { background: var(--raised); color: var(--text); }
.ql-recall { font-size: 13px; line-height: 18px; max-width: 72ch; color: var(--soft); } .ql-recall b { color: var(--gold); font-weight: 600; }
.ql-facts { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 1px 10px; font-size: 13px; line-height: 18px; }
.ql-facts dt { color: var(--soft); }

.ql-house { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 4px; }
.kl.ql button.ql-knight { position: relative; height: 92px; padding: 3px 0 4px; display: grid; justify-items: center; align-content: space-between; border-width: 2px; background: var(--panel); min-width: 0; }
.ql-knight img { width: 44px; height: 44px; border-radius: 5px; object-fit: cover; background: #cdb48d; }
.ql-knight b { font: 400 18px/16px "Jersey 10", "Inter", sans-serif; }
.ql-knight small { font-size: 12px; line-height: 14px; font-weight: 600; color: var(--soft); white-space: nowrap; }
.ql-knight[data-fit="ideal"] small { color: #a5e08a; } .ql-knight[data-fit="good"] small { color: #d3e59a; } .ql-knight[data-fit="poor"] small { color: #ffb59b; }
.kl.ql button.ql-knight[aria-pressed="true"] { background: var(--raised); border-color: var(--gold); color: var(--text); }
.kl.ql button.ql-knight[data-at]:not([data-at="home"]) { opacity: 1; } .ql-knight[data-at]:not([data-at="home"]) img { filter: grayscale(1) brightness(.6); }
.ql-knight[data-at="hurt"] small { color: #ffb59b; }

.ql-foot { display: grid; grid-template-columns: 70px minmax(0, 1fr) auto; align-items: center; gap: 10px; height: 54px; }
.ql-chance { text-align: center; font: 400 38px/30px "Jersey 10", "Inter", sans-serif; font-variant-numeric: tabular-nums; }
.ql-chance small { display: block; font: 500 11px/13px "Inter", system-ui, sans-serif; color: var(--soft); }
/* A fixed height, so the knights above never move under a finger. Three lines fit. */
.ql-why { display: grid; gap: 2px; font-size: 13px; line-height: 16px; }
.ql-why span { color: var(--soft); } .ql-why span.is-cost { color: #ffd48a; }
.kl.ql .ql-foot button { min-width: 92px; height: 50px; font-size: 15px; }

.ql-veil { position: absolute; inset: 0; display: grid; place-items: center; padding: calc(var(--t) + 8px) max(12px, var(--r)) calc(var(--b) + 8px) max(12px, var(--l)); background: rgb(8 11 22 / .72); }
.ql-tale { width: min(600px, 100%); max-height: 100%; overflow: hidden auto; padding: 14px 16px; border-radius: 10px; background: var(--panel); border: 1px solid var(--line); border-top: 5px solid var(--kind, var(--gold)); display: grid; gap: 10px; }
.ql-tale:focus { outline: none; }
.ql-tale header { display: flex; align-items: center; gap: 10px; }
.ql-tale header div { display: grid; gap: 1px; min-width: 0; }
.ql-faces { display: flex !important; flex: none; gap: 4px !important; } .ql-faces img { width: 52px; height: 52px; border-radius: 6px; object-fit: cover; background: #cdb48d; }
.ql-tale[data-won="false"] .ql-faces img { filter: saturate(.45) brightness(.8); }
.ql-tale h2 { font-size: 27px; line-height: 26px; } .ql-tale header p { font-size: 13px; color: var(--soft); }
.ql-tale > p { font-size: 15px; line-height: 22px; }
.ql-tale > p.ql-more { font-size: 13px; color: var(--gold); }
.ql-spoils { display: flex; flex-wrap: wrap; gap: 6px; list-style: none; margin: 0; padding: 0; }
.ql-spoils li { display: flex; align-items: center; gap: 5px; min-height: 32px; padding: 3px 10px; border-radius: 6px; background: var(--ink); font-weight: 600; }
.ql-spoils span { display: inline-block; } .ql-spoils span::first-letter { text-transform: uppercase; }
.ql-spoils img { width: 24px; height: 24px; object-fit: contain; }
.ql-spoils li.is-hurt { color: #ffb59b; }
.ql-tale footer { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--soft); font-size: 12px; }
.kl.ql .ql-tale footer button { min-width: 120px; font-size: 15px; }

/* The postcard: beside the facts of a trip, and beside the whole story once they are home. Each is a whole
   number of screen pixels to a painted one on a phone (6px is the frame). */
.ql-card-away { float: right; width: 262px; margin: 0 0 4px 12px; } .ql-quest:has(.ql-card-away) { display: block; } .ql-quest:has(.ql-card-away) > * + * { margin-top: 5px; }
.ql-card-away canvas, .ql-postcard canvas { display: block; width: 100%; aspect-ratio: 256 / 160; image-rendering: pixelated; border: 3px solid #f4ead2; border-radius: 3px; box-sizing: border-box; }
@media (min-width: 700px) and (orientation: landscape) {
  .ql-tale:has(.ql-postcard) { width: min(800px, 100%); grid-template-columns: 390px minmax(0, 1fr); column-gap: 16px; align-content: start; }
  .ql-tale:has(.ql-postcard) > :not(.ql-postcard) { grid-column: 2; } .ql-postcard { grid-row: 1 / span 4; }
}

/* Safari with its bars showing: the pitch and facts scroll, the knights and Send stay put. */
@media (orientation: landscape) and (max-height: 372px) { .kl.ql button.ql-knight { height: 84px; } .ql-knight img { width: 38px; height: 38px; } }
@media (min-width: 1000px) and (min-height: 560px) { .kl.ql { grid-template-columns: 290px minmax(0, 1fr); } .kl.ql button.ql-knight { height: 116px; } .ql-knight img { width: 64px; height: 64px; } }
/* Narrow, or a notch either side: drop the labels that repeat themselves. */
@media (max-width: 760px) { .ql-from { display: none; } }
@media (orientation: portrait) {
  .kl.ql { grid-template: auto auto minmax(0, 1fr) / minmax(0, 1fr); } .ql-top { flex-wrap: wrap; } .ql-purse { order: 9; flex-basis: 100%; }
  .ql-when { margin-right: auto; } .ql-left { padding-right: 8px; } .ql-list { max-height: 26dvh; } .ql-house { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
`;
