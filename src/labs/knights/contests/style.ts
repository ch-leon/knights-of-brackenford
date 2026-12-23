// src/labs/knights/contests/style.ts — the odd contests, on top of the lab's own stylesheet. 844×390
// first: your knights on the left, what you are sending them to on the right.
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

.cl-side { min-height: 0; overflow: hidden auto; display: grid; align-content: start; gap: 6px; padding: 6px 8px calc(6px + var(--b)) 4px; scrollbar-width: none; }
.cl-side > p { font-size: 13px; line-height: 18px; }
.cl-side h2 { font-size: 27px; line-height: 26px; }
.cl-spoils { display: flex; flex-wrap: wrap; gap: 6px; list-style: none; margin: 0; padding: 0; }
.cl-spoils li { padding: 5px 10px; border-radius: 6px; background: var(--panel); font-weight: 600; } .cl-spoils li.is-hurt { color: #ffb59b; }

.cl-pick { min-height: 0; overflow: hidden auto; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(108px, 1fr); gap: 6px; }
.kl.cl button.cl-knight { display: grid; justify-items: center; align-content: center; gap: 3px; padding: 4px; border-width: 2px; background: var(--panel); min-width: 0; }
.kl.cl button.cl-knight[aria-pressed="true"] { background: var(--raised); border-color: var(--gold); color: var(--text); }
.cl-knight img { width: 56px; height: 56px; border-radius: 6px; object-fit: cover; background: #cdb48d; }
.cl-knight b { font: 400 20px/18px "Jersey 10", "Inter", sans-serif; }
.cl-knight small { font-size: 12px; line-height: 14px; font-weight: 600; color: var(--soft); }

/* Short: Safari with its bars showing, or a small phone. Everything still fits without scrolling. */
@media (orientation: landscape) and (max-height: 380px) { .cl-side { gap: 5px; } .cl-side > p { font-size: 12px; line-height: 15px; } .cl-omen { min-height: 34px; } }
@media (max-width: 760px) { .kl.cl { grid-template-columns: minmax(0, 1fr) 252px; } .kl.cl .cl-tabs button { min-width: 58px; } }
@media (orientation: portrait) {
  .kl.cl { grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); } .cl-top { flex-wrap: wrap; } .cl-top h1 { flex-basis: 60%; order: -1; }
  .cl-main { padding-right: 8px; } .cl-side { padding-left: 8px; }
}
`;
