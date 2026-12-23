// src/labs/knights/liege/style.ts — the liege's lab, on top of the lab's own stylesheet. 844×390 first: his
// mood on the left, the decree in the middle, the week's news on the right.
export const LIEGE_LAB_CSS = `
.kl.ll { grid-template: auto minmax(0, 1fr) / 178px minmax(0, 1fr) 256px; touch-action: manipulation; overscroll-behavior: none; }
.kl.ll button, .kl.ll a.kl-back { min-height: 44px; min-width: 44px; }
.kl.ll button.ll-go { background: var(--gold); border-color: var(--gold); color: #2a1c10; }
.kl.ll ul { list-style: none; margin: 0; padding: 0; }
.kl.ll h3 { font-size: 17px; line-height: 18px; color: var(--soft); }

.ll-top { grid-column: 1 / -1; display: flex; align-items: center; gap: 6px; padding: 4px 8px; background: var(--panel); min-width: 0; }
.ll-top h1 { font-size: 22px; line-height: 22px; white-space: nowrap; }
.ll-purse { margin-right: auto; font-size: 12px; line-height: 15px; color: var(--soft); font-variant-numeric: tabular-nums; }

.ll-side, .ll-decree, .ll-news { min-height: 0; min-width: 0; overflow: hidden auto; overscroll-behavior: contain; display: grid; align-content: start; gap: 7px; padding: 8px 8px calc(8px + var(--b)); scrollbar-width: thin; scrollbar-color: var(--line) transparent; }
.ll-mood { display: grid; } .ll-mood b { font: 400 22px/22px "Jersey 10", "Inter", sans-serif; color: var(--gold); } .ll-mood span { font-size: 12px; color: var(--soft); }
.ll-meter { position: relative; height: 12px; border-radius: 6px; overflow: hidden; background: var(--raised); }
.ll-meter i { position: absolute; inset: 0 auto 0 0; background: var(--gold); transition: width 260ms cubic-bezier(0.23, 1, 0.32, 1); } .ll-meter u { position: absolute; top: 0; bottom: 0; width: 2px; background: var(--ink); }
.ll-knights { display: grid; gap: 4px; }
.ll-knights li { display: flex; align-items: center; gap: 7px; } .ll-knights img { width: 32px; height: 32px; border-radius: 5px; object-fit: cover; background: #cdb48d; }
.ll-knights span { display: grid; font-size: 12px; line-height: 14px; color: var(--soft); } .ll-knights b { color: var(--text); font-size: 13px; }
.ll-knights [data-at="hurt"] img { filter: grayscale(1) brightness(.7); } .ll-knights [data-at="hurt"] span { color: #ffb59b; } .ll-knights [data-at="hurt"] b { color: var(--text); }
.ll-past { display: grid; gap: 5px; } .ll-past li { display: grid; font-size: 12px; line-height: 15px; color: var(--soft); } .ll-past b { color: var(--text); }

.ll-scroll, .ll-one { padding: 9px 14px 11px; border-radius: 4px; background: #efdfb8; color: #3a2716; box-shadow: inset 0 0 0 2px #c9a764, 0 2px 0 #9c7a3e; display: grid; gap: 4px; }
.ll-scroll small { font-size: 12px; line-height: 14px; color: #6f4e27; }
.ll-scroll h2 { font-size: 30px; line-height: 28px; } .ll-one h2 { font-size: 23px; line-height: 22px; }
.ll-law { font-size: 16px; line-height: 21px; font-weight: 600; } .ll-one .ll-law { font-size: 14px; line-height: 18px; }
.ll-why { font-size: 13px; line-height: 17px; color: #5f4425; }
.ll-rules { display: grid; gap: 3px; } .ll-rules li { font-size: 14px; line-height: 18px; font-weight: 600; color: #ffb59b; } .ll-rules li.is-good { color: #a5e08a; }
.ll-one .ll-rules li { font-size: 13px; line-height: 16px; color: #96341a; } .ll-one .ll-rules li.is-good { color: #2f6320; }
.ll-odds { font-size: 13px; line-height: 17px; color: var(--soft); }
.ll-said { font-size: 14px; font-weight: 600; color: var(--gold); } .ll-problem { font-size: 13px; font-weight: 600; color: #ffb59b; }
/* In reach on the smallest phones, however long the decree. */
.ll-answer { position: sticky; bottom: calc(-8px - var(--b)); padding-bottom: calc(8px + var(--b)); background: var(--ink); display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }

.ll-news { background: var(--panel); }
.ll-lines { display: grid; gap: 6px; } .ll-lines li { font-size: 13px; line-height: 17px; }
.ll-lines small { display: inline-block; margin-left: 6px; font-size: 12px; color: var(--gold); font-variant-numeric: tabular-nums; }
.ll-lines [data-what="hurt"] { color: #ffb59b; } .ll-lines [data-what="fit"] { color: #a5e08a; }

@media (max-width: 760px) { .kl.ll { grid-template-columns: 150px minmax(0, 1fr) 210px; } .ll-purse { display: none; } }
@media (min-width: 1000px) and (min-height: 560px) { .kl.ll { grid-template-columns: 240px minmax(0, 1fr) 340px; } }
@media (orientation: portrait) {
  .kl.ll { grid-template: auto auto auto minmax(0, 1fr) / minmax(0, 1fr); } .ll-top { flex-wrap: wrap; } .ll-side { max-height: 24dvh; } .ll-decree { max-height: 46dvh; }
}
@media (prefers-reduced-motion: reduce) { .ll-meter i { transition: none; } }
`;
