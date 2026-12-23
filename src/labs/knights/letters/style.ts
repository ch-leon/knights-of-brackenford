// src/labs/knights/letters/style.ts — the letters, on top of the lab's own stylesheet. 844×390 first:
// the seven neighbours down the left, the letter and its answers beside them.
export const LETTER_LAB_CSS = `
.kl.ll { grid-template: auto minmax(0, 1fr) / 236px minmax(0, 1fr); touch-action: manipulation; overscroll-behavior: none; }
.kl.ll button, .kl.ll a.kl-back { min-height: 44px; min-width: 44px; }
.kl.ll button.ll-go { background: var(--gold); border-color: var(--gold); color: #2a1c10; }
.kl.ll [data-mood] { --mood: var(--soft); }
.kl.ll [data-mood="feud"] { --mood: #ff8f75; } .kl.ll [data-mood="frosty"] { --mood: #9fd0f5; } .kl.ll [data-mood="friendly"] { --mood: #d3e59a; } .kl.ll [data-mood="friend"] { --mood: #a5e08a; }

.ll-top { grid-column: 1 / -1; display: flex; align-items: center; gap: 8px; padding: 4px 8px; background: var(--panel); min-width: 0; }
.ll-when { display: grid; min-width: 84px; } .ll-when h1 { font-size: 24px; line-height: 22px; }
.ll-when span { font-size: 12px; line-height: 15px; color: var(--soft); }
.ll-purse { flex: 1; min-width: 0; display: flex; justify-content: space-evenly; list-style: none; margin: 0; padding: 0; }
.ll-purse li { display: grid; justify-items: center; font-size: 11px; line-height: 13px; color: var(--soft); }
.ll-purse b { font: 400 22px/20px "Jersey 10", "Inter", sans-serif; color: var(--text); font-variant-numeric: tabular-nums; }

.ll-list { min-height: 0; overflow: hidden auto; overscroll-behavior: contain; display: grid; align-content: start; gap: 4px; padding: 6px 0 calc(6px + var(--b)) 8px; scrollbar-width: none; }
.ll-list::-webkit-scrollbar { display: none; }
.kl.ll button.ll-card { position: relative; height: 50px; padding: 4px 8px; display: grid; grid-template-columns: 30px minmax(0, 1fr); justify-items: start; align-content: center; gap: 1px 9px; text-align: left; background: var(--panel); }
.kl.ll button.ll-card[aria-pressed="true"] { background: var(--raised); border-color: var(--gold); color: var(--text); }
.ll-card .ll-shield { grid-row: span 2; }
.ll-card b { font: 400 18px/17px "Jersey 10", "Inter", sans-serif; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ll-card small { font-size: 12px; line-height: 15px; color: var(--mood); }
.kl.ll button.ll-card[data-post="true"] { box-shadow: inset -5px 0 0 var(--gold); }

.ll-shield { display: block; width: 30px; height: 36px; padding: 2px; background: var(--trim); clip-path: polygon(0 0, 100% 0, 100% 58%, 50% 100%, 0 58%); }
.ll-shield i { display: block; width: 100%; height: 100%; background: linear-gradient(90deg, var(--cloth) 38%, var(--trim) 38% 62%, var(--cloth) 62%); clip-path: inherit; }

.ll-page { min-height: 0; min-width: 0; overflow: hidden auto; overscroll-behavior: contain; display: grid; align-content: start; gap: 8px; padding: 8px 12px calc(10px + var(--b)); scrollbar-width: thin; scrollbar-color: var(--line) transparent; }
.kl .ll-page:focus { outline: none; }
.ll-head { display: grid; grid-template-columns: 30px minmax(0, 1fr) auto; align-items: center; gap: 10px; }
.ll-head h2 { font-size: 25px; line-height: 23px; } .ll-head p { font-size: 13px; line-height: 16px; color: var(--soft); }
.ll-meter { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--soft); }
.ll-meter i { position: relative; width: 84px; height: 8px; border-radius: 4px; background: linear-gradient(90deg, #a8432f, var(--line) 50%, #4c8a3a); }
.ll-meter i::after { content: ""; position: absolute; top: -3px; left: var(--at); width: 6px; height: 14px; margin-left: -3px; border-radius: 2px; background: #fff; }

.ll-paper { max-width: 76ch; padding: 11px 15px; border-radius: 4px; background: #f3e7c9; color: #33241a; display: grid; gap: 5px; box-shadow: inset 0 0 0 2px #d9c394; }
.ll-paper p { font-size: 15px; line-height: 21px; } .ll-paper footer { text-align: right; font: 400 19px/18px "Jersey 10", "Inter", sans-serif; }
.ll-paper.is-reply p:first-child { color: #6b5340; font-size: 14px; }
.ll-answers { display: grid; gap: 5px; max-width: 76ch; }
.kl.ll button.ll-answer { justify-content: space-between; gap: 12px; padding: 6px 12px; text-align: left; font-size: 14px; line-height: 18px; }
.ll-answer small { flex: none; max-width: 45%; font-size: 12px; line-height: 15px; color: #ffd48a; text-align: right; }
.ll-met { display: flex; gap: 6px; } .ll-met button { min-width: 120px; }
.ll-hint, .ll-note { font-size: 13px; line-height: 17px; color: var(--soft); } .ll-note { color: var(--gold); }

@media (min-width: 1000px) and (min-height: 560px) { .kl.ll { grid-template-columns: 290px minmax(0, 1fr); } }
@media (orientation: portrait) {
  .kl.ll { grid-template: auto auto minmax(0, 1fr) / minmax(0, 1fr); } .ll-top { flex-wrap: wrap; } .ll-when { margin-right: auto; } .ll-purse { order: 9; flex-basis: 100%; }
  .ll-list { max-height: 28dvh; padding-right: 8px; } .ll-head { grid-template-columns: 30px minmax(0, 1fr); } .ll-meter { grid-column: 1 / -1; }
}
`;
