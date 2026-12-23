// src/knights/siege/screen/style.ts — what the wooden castle adds to the melee screen's stylesheet: five a
// side, and a dock with two rows, your five over the jobs. 844×390 first.
export const SIEGE_CSS = `
.sg .ml-man { flex-basis: 38px; }
.sg .ml-team { gap: 3px; }
.sg .ml-place { grid-template-columns: minmax(0, 1fr); gap: 5px; }
.sg .sg-five { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px; }
.jl.ml button.sg-who { display: grid; grid-template-columns: 34px minmax(0, 1fr); gap: 0 6px; align-items: center; height: 46px; padding: 3px 6px 3px 4px; text-align: left; }
.sg .sg-who > :first-child { width: 34px; height: 36px; border-radius: 5px; background: #cdb48d; object-fit: cover; object-position: 50% 20%; }
.sg .sg-who > span { min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 4px; }
.sg .sg-who b { font: 400 20px/17px "Jersey 10", "Inter", sans-serif; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sg .sg-who em { font: 400 18px/17px "Jersey 10", "Inter", sans-serif; color: var(--gold); white-space: nowrap; }
.sg .sg-who small { grid-column: 1 / -1; font-size: 11px; line-height: 13px; font-weight: 500; color: var(--soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sg .sg-who small.is-good { color: #a5e08a; } .sg .sg-who small.is-bad { color: #ffb59b; }
.jl.ml .sg-who[aria-pressed="true"] em, .jl.ml .sg-who[aria-pressed="true"] small { color: inherit; }
.sg .sg-jobs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)) 96px; gap: 5px; }
.jl.ml button.sg-job { height: 54px; padding: 0 6px; display: grid; grid-template-columns: minmax(0, 1fr); align-content: center; justify-items: center; gap: 1px; border-color: var(--gold); }
.sg .sg-job b { font: 400 20px/18px "Jersey 10", "Inter", sans-serif; } .sg .sg-job small { font-size: 11px; line-height: 13px; font-weight: 500; white-space: nowrap; }
.sg .sg-job .sg-suits { color: #a5e08a; } .jl.ml .sg-job[aria-pressed="true"] .sg-suits { color: inherit; }
.sg .ml-shouts { grid-template-columns: minmax(0, .8fr) repeat(3, minmax(0, 1.1fr)); }
@media (max-width: 760px) { .sg .ml-man { flex-basis: 30px; } .jl.ml button.sg-who { grid-template-columns: 26px minmax(0, 1fr); gap: 0 4px; padding: 3px; } .sg .sg-who > :first-child { width: 26px; } .sg .sg-who b { font-size: 18px; } .sg .sg-who em { font-size: 15px; } .sg .sg-who small, .sg .sg-job small { font-size: 10px; } .sg .sg-jobs { grid-template-columns: repeat(4, minmax(0, 1fr)) 76px; } }
@media (orientation: portrait) {
  .sg .ml-place { grid-template-columns: minmax(0, 1fr); } .sg .sg-five { grid-template-columns: repeat(2, minmax(0, 1fr)); } .sg .sg-jobs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .jl.ml .sg-five button:last-child { grid-column: 1 / -1; } .sg .ml-shouts { grid-template-columns: minmax(0, 1fr); }
}
`;
