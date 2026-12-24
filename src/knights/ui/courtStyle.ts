// src/knights/ui/courtStyle.ts — what the morning court adds to the shared stylesheet. 844×390 first: whoever has come on
// the left, and what they say and your answers on the right, all of it without scrolling.
export const COURT_CSS = `
.kn-ct { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 12px 18px; align-items: start; max-width: 860px; margin: 0 auto; }
.kn-ct-who { display: grid; justify-items: center; gap: 4px; text-align: center; }
.kn-ct-who h2 { margin-top: 4px; }
.kn-ct-talk { display: grid; gap: var(--kn-size-gap); min-width: 0; }
.kn-ct-talk:focus { outline: none; }
.kn-ct-answers { display: grid; gap: var(--kn-size-gap); }
.kn .kn-ct-answers .kn-btn { align-items: flex-start; text-align: left; }
.kn .kn-ct-answers .kn-label { justify-content: flex-start; }
.kn .kn-ct-never { align-self: center; text-align: right; }
.kn-ct .kn-ct-after { display: grid; gap: 6px; }
@media (orientation: landscape) { .kn .kn-ct-answers .kn-btn { flex-direction: row; align-items: center; justify-content: space-between; gap: 14px; } .kn .kn-ct-answers small { flex: none; max-width: 46%; text-align: right; } }
@media (max-width: 660px) { .kn-ct { grid-template-columns: 96px minmax(0, 1fr); gap: 10px 12px; } .kn .kn-ct-who .kh-face { width: 88px !important; height: 88px !important; } }
@media (orientation: portrait) { .kn-ct { grid-template-columns: minmax(0, 1fr); } }
`;
