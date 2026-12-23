// src/labs/knights/contests/style.ts — the odd contests, on top of the lab's own stylesheet. 844×390
// first: the five riders on the left, your three moves on the right, both always in view.
export const CONTEST_LAB_CSS = `
.kl.cl { grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) 316px; touch-action: manipulation; overscroll-behavior: none; }
.kl.cl button, .kl.cl a.kl-back { min-height: 44px; min-width: 44px; }
.kl.cl button.cl-go { background: var(--gold); border-color: var(--gold); color: #2a1c10; font-size: 15px; min-height: 48px; }
.cl-top { grid-column: 1 / -1; display: flex; align-items: center; gap: 6px; padding: 4px 8px; background: var(--panel); min-width: 0; }
.cl-top h1 { font-size: 24px; line-height: 24px; flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cl-tabs { display: flex; gap: 4px; } .kl.cl .cl-tabs button { min-width: 72px; }

.cl-main { min-height: 0; min-width: 0; display: grid; grid-template-rows: auto minmax(0, 1fr); gap: 6px; padding: 6px 4px calc(6px + var(--b)) 8px; }
.cl-omen { display: flex; align-items: center; gap: 10px; min-height: 40px; padding: 4px 10px; border-radius: 6px; background: var(--panel); font-size: 14px; line-height: 18px; }
.cl-omen b { flex: none; font: 400 20px/20px "Jersey 10", "Inter", sans-serif; color: var(--gold); }
.cl-rows { min-height: 0; overflow: hidden auto; overscroll-behavior: contain; display: grid; grid-auto-rows: minmax(50px, 1fr); gap: 4px; list-style: none; margin: 0; padding: 0; scrollbar-width: none; }
.cl-row { display: grid; grid-template-columns: 46px minmax(0, 1fr) 96px 46px; align-items: center; gap: 8px; padding: 0 8px 0 4px; border-radius: 6px; background: var(--panel); border: 2px solid transparent; }
.cl-row.is-mine { border-color: var(--gold); } .cl-row.is-out { opacity: .72; }
.cl-face { width: 44px; height: 44px; border-radius: 5px; background: #cdb48d; object-fit: cover; display: grid; place-items: center; font: 400 28px/1 "Jersey 10", sans-serif; color: #2a1c10; }
.cl-row.is-out .cl-face { filter: grayscale(1) brightness(.75); }
.cl-row b { display: block; font: 400 18px/16px "Jersey 10", "Inter", sans-serif; }
.cl-row p { font-size: 12px; line-height: 14px; color: var(--soft); display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.cl-row p.is-wrong { color: #ffb59b; }
.cl-strain { display: grid; gap: 3px; font-size: 11px; line-height: 13px; color: var(--soft); }
.cl-strain i { display: block; height: 8px; border-radius: 4px; background: var(--ink); overflow: hidden; }
.cl-strain i::before { content: ""; display: block; height: 100%; width: 100%; border-radius: 4px; background: #9bd36a; transform-origin: left; transform: scaleX(var(--full)); transition: transform 260ms cubic-bezier(0.23, 1, 0.32, 1); }
.cl-strain[data-high="some"] i::before { background: #f4c653; } .cl-strain[data-high="lots"] i::before { background: #ee7d62; }
.cl-score { text-align: right; font: 400 30px/26px "Jersey 10", "Inter", sans-serif; font-variant-numeric: tabular-nums; }
.cl-score small { display: block; font: 600 11px/12px "Inter", system-ui, sans-serif; color: #a5e08a; min-height: 12px; }

.cl-side { min-height: 0; overflow: hidden auto; display: grid; align-content: start; gap: 6px; padding: 6px 8px calc(6px + var(--b)) 4px; scrollbar-width: none; }
.cl-side > p { font-size: 13px; line-height: 18px; }
.kl.cl button.cl-move { height: 82px; padding: 5px 12px; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-content: center; align-items: center; gap: 2px 8px; text-align: left; background: var(--raised); }
.cl-move b { font: 400 22px/21px "Jersey 10", "Inter", sans-serif; color: var(--text); }
.cl-move span { font-size: 12px; line-height: 15px; font-weight: 500; color: var(--soft); }
.cl-move span.cl-gain { color: var(--text); font-weight: 600; }
.cl-move em { grid-row: 1 / 4; grid-column: 2; text-align: center; font: 400 28px/24px "Jersey 10", "Inter", sans-serif; color: #a5e08a; }
.cl-move em small { display: block; font: 500 11px/13px "Inter", system-ui, sans-serif; color: var(--soft); }
.cl-move em[data-high="some"] { color: #f4c653; } .cl-move em[data-high="lots"] { color: #ff9d80; }
.cl-side h2 { font-size: 27px; line-height: 26px; }
.cl-spoils { display: flex; flex-wrap: wrap; gap: 6px; list-style: none; margin: 0; padding: 0; }
.cl-spoils li { padding: 5px 10px; border-radius: 6px; background: var(--panel); font-weight: 600; } .cl-spoils li.is-hurt { color: #ffb59b; }
.cl-two { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }

.cl-pick { min-height: 0; overflow: hidden auto; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(108px, 1fr); gap: 6px; }
.kl.cl button.cl-knight { display: grid; justify-items: center; align-content: center; gap: 3px; padding: 4px; border-width: 2px; background: var(--panel); min-width: 0; }
.kl.cl button.cl-knight[aria-pressed="true"] { background: var(--raised); border-color: var(--gold); color: var(--text); }
.cl-knight img { width: 56px; height: 56px; border-radius: 6px; object-fit: cover; background: #cdb48d; }
.cl-knight b { font: 400 20px/18px "Jersey 10", "Inter", sans-serif; }
.cl-knight small { font-size: 12px; line-height: 14px; font-weight: 600; color: var(--soft); }

/* Short: Safari with its bars showing, or a small phone. Everything still fits without scrolling. */
@media (orientation: landscape) and (max-height: 380px) { .kl.cl button.cl-move { height: 70px; } .cl-side { gap: 5px; } .cl-side > p { font-size: 12px; line-height: 15px; } .cl-omen { min-height: 34px; } .cl-rows { grid-auto-rows: minmax(48px, 1fr); gap: 3px; } }
@media (max-width: 760px) { .kl.cl { grid-template-columns: minmax(0, 1fr) 252px; } .kl.cl .cl-tabs button { min-width: 58px; } .cl-row { grid-template-columns: 46px minmax(0, 1fr) 58px 34px; gap: 6px; } .cl-strain { font-size: 10px; } }
@media (orientation: portrait) {
  .kl.cl { grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); } .cl-top { flex-wrap: wrap; } .cl-top h1 { flex-basis: 60%; order: -1; }
  .cl-main { padding-right: 8px; } .cl-side { padding-left: 8px; } .cl-rows { grid-auto-rows: minmax(56px, max-content); }
}
@media (prefers-reduced-motion: reduce) { .cl-strain i::before { transition: none; } }
`;
