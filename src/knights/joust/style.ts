// src/knights/joust/style.ts — the broadcast layer over the lists. Needs no other stylesheet. Scoreboard on top, caller and dock together at the foot, and the riders between them. 844×390 first.
import font from '../../art/knights/assets/type/jersey-10.woff2?url';

export const JOUST_CSS = `
@font-face { font-family: "Jersey 10"; src: url("${font}") format("woff2"); font-display: swap; }
.jl {
  --ink: #141a2c; --panel: #1f2942; --raised: #2d3a5a; --line: #435378; --text: #f5ecd7; --soft: #b9c2d8; --gold: #f4c653;
  --l: env(safe-area-inset-left, 0px); --r: env(safe-area-inset-right, 0px); --t: env(safe-area-inset-top, 0px); --b: env(safe-area-inset-bottom, 0px);
  position: fixed; inset: 0; height: 100dvh; box-sizing: border-box; overflow: hidden; display: block; padding: 0; background: #6bbd45; color: var(--text);
  font: 500 13px/1.3 "Inter", system-ui, sans-serif; overscroll-behavior: none; touch-action: manipulation; -webkit-tap-highlight-color: transparent; -webkit-touch-callout: none;
}
.jl *, .jl *::before { box-sizing: border-box; }
.jl [hidden] { display: none !important; }
.jl canvas, .jl img { image-rendering: pixelated; -webkit-user-drag: none; }
.jl p { margin: 0; }
.jl button {
  padding: 0 8px; border: 1px solid var(--line); border-radius: 6px; background: var(--raised); color: var(--text); font: 600 13px/1 "Inter", system-ui, sans-serif;
  display: inline-flex; align-items: center; justify-content: center; cursor: pointer; touch-action: manipulation; user-select: none; -webkit-user-select: none;
  transition: transform 110ms cubic-bezier(0.23, 1, 0.32, 1);
}
.jl button:active { transform: scale(.96); }
.jl :focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
@media (hover: hover) and (pointer: fine) { .jl button:hover { border-color: var(--soft); } }
.jl-stage { position: absolute; inset: 0; overflow: hidden; }
.jl-stage canvas { display: block; width: 100%; height: 100%; }
.jl button, .jl-top > a { min-height: 44px; min-width: 44px; }

.jl-head { position: absolute; inset: 0 0 auto; pointer-events: none; }
.jl-top {
  pointer-events: auto; display: flex; gap: 5px; align-items: stretch;
  padding: calc(var(--t) + 4px) max(8px, var(--r)) 4px max(8px, var(--l)); background: var(--ink);
}
.jl-top > * { flex: none; }
.jl-top > .jl-plate { flex: 1 1 0; }
.jl-plate { min-width: 0; height: 44px; display: flex; align-items: center; gap: 6px; border-radius: 6px; overflow: hidden; background: var(--panel); box-shadow: inset 5px 0 0 var(--cloth), inset 7px 0 0 var(--trim); padding-left: 10px; }
.jl-right { flex-direction: row-reverse; box-shadow: inset -5px 0 0 var(--cloth), inset -7px 0 0 var(--trim); padding: 0 10px 0 0; }
.jl-face { flex: none; width: 36px; height: 36px; border-radius: 5px; overflow: hidden; background: #cdb48d; }
.jl-face > * { display: block; width: 100%; height: 100%; object-fit: cover; }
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
.jl-mid { width: 100px; display: grid; align-content: center; justify-items: center; gap: 2px; min-width: 0; text-align: center; }
.jl-badge { font: 400 21px/20px "Jersey 10", "Inter", sans-serif; white-space: nowrap; }
.jl-badge.is-hot { color: var(--gold); }
.jl-sub { font-size: 11px; line-height: 14px; color: var(--soft); font-variant-numeric: tabular-nums; }

.kh:has(.jl), .jl { --jl-salute-width: min(12vw, 26dvh, 100px); }
.jl-salutes { display: flex; justify-content: space-between; padding: 0 max(8px, var(--r)) 0 max(8px, var(--l)); }
.jl-salutes canvas { width: var(--jl-salute-width); height: auto; background: linear-gradient(var(--panel),var(--ink)); border: 2px solid var(--left-cloth); border-bottom: 4px solid var(--gold); border-radius: 6px 6px 45% 45%; }
.jl-fired:has(.jl-pop + .jl-pop) + .jl-salutes canvas { max-width: 16dvh; }
.jl-salutes canvas:last-child { transform: scaleX(-1); border-color: var(--right-cloth); border-bottom-color: var(--gold); }
.jl-fired { display: flex; justify-content: space-between; gap: 8px; padding: 6px max(8px, var(--r)) 0 max(8px, var(--l)); }
.jl-bent { display: grid; gap: 4px; align-content: start; justify-items: start; max-width: 32%; } .jl-bent:last-child { justify-items: end; }
.jl-pop { display: grid; gap: 1px; padding: 4px 10px 5px 12px; border-radius: 6px; background: var(--panel); box-shadow: inset 5px 0 0 var(--left-cloth, var(--gold)); font-size: 12px; line-height: 15px; }
.jl-bent:last-child .jl-pop { box-shadow: inset 5px 0 0 var(--right-cloth, var(--gold)); }
.jl-pop b { font: 400 19px/18px "Jersey 10", "Inter", sans-serif; color: var(--gold); }
.jl-pop.is-good b { color: #9df28a; } .jl-pop.is-bad b { color: #ff9d8c; } .jl-why .is-good { color: #9df28a; } .jl-why .is-bad { color: #ff9d8c; }
@media (prefers-reduced-motion: no-preference) { .jl-pop { animation: jl-pop 180ms cubic-bezier(0.23, 1, 0.32, 1); } }
@keyframes jl-pop { from { opacity: 0; transform: translateY(-6px); } }
.jl-foot { position: absolute; inset: auto 0 0; display: flex; flex-direction: column; pointer-events: none; }
.jl-foot > .jl-dock { pointer-events: auto; }
/* Under the hooves, so it never covers a head. */
.jl .jl-caller {
  align-self: center; max-width: calc(100% - max(16px, var(--l) + var(--r) + 16px)); padding: 3px 16px 4px;
  background: var(--gold); color: #2a1c10; font: 400 21px/1.1 "Jersey 10", "Inter", sans-serif; text-align: center; border-radius: 8px 8px 0 0; white-space: nowrap; pointer-events: none;
}

.jl .jl-spoken { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.jl-dock {
  box-sizing: border-box; min-height: calc(72px + var(--b)); padding: 6px max(8px, var(--r)) calc(6px + var(--b)) max(8px, var(--l));
  background: var(--ink); display: grid; align-items: center; gap: 8px;
}
.jl-calls { grid-template-columns: minmax(0, 1fr) repeat(3, minmax(0, 1.15fr)); }
.jl-prompt { display: grid; gap: 2px; font-size: 13px; line-height: 1.25; color: var(--soft); }
.jl-prompt b { font: 400 22px/1 "Jersey 10", "Inter", sans-serif; color: var(--text); }
.jl button.jl-call { height: 60px; padding: 0 6px; border-color: var(--gold); }
.jl-face-of { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; justify-items: center; }
.jl-face-of b { font: 400 23px/20px "Jersey 10", "Inter", sans-serif; }
.jl-face-of i { margin-left: 6px; font: 500 12px/14px "Inter", system-ui, sans-serif; color: var(--gold); }
.jl-face-of small { font-size: 12px; line-height: 14px; font-weight: 500; white-space: nowrap; }
.jl button.jl-call:disabled { border-style: dashed; border-color: currentColor; opacity: .6; cursor: default; }
.jl .jl-gain { color: #a5e08a; } .jl .jl-risk { color: #ffb59b; }

/* The signature move, when there is one to spend: over the field on the empty side, clear of the caller. */
.jl-calls { position: relative; }
.jl button.jl-move { position: absolute; left: max(8px, var(--l)); bottom: calc(100% + 38px); width: 232px; min-height: 52px; padding: 5px 10px 6px; justify-content: start; text-align: left; border: 2px solid var(--gold); background: var(--panel); }
.jl-move-of { display: grid; gap: 2px; } .jl-move-of b { font: 400 21px/19px "Jersey 10", "Inter", sans-serif; color: var(--gold); } .jl-move-of span { font-size: 12px; line-height: 15px; font-weight: 500; }
.jl button.jl-move[aria-pressed="true"] { background: var(--gold); color: #2a1c10; } .jl-move[aria-pressed="true"] b { color: inherit; }

.jl-ride { grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); font: 400 22px/1.1 "Jersey 10", "Inter", sans-serif; }
.jl-chip:first-child { text-align: right; } .jl-vs { color: var(--soft); }

.jl-after { grid-template-columns: minmax(0, 1fr) auto; }
.jl-why { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; font-size: 13px; line-height: 17px; }
.jl-why li { padding-left: 14px; position: relative; }
.jl-why li::before { content: ""; position: absolute; left: 0; top: 5px; width: 7px; height: 7px; border-radius: 2px; background: var(--line); }
.jl-why li[data-for="left"]::before { background: var(--left-cloth, var(--gold)); } .jl-why li[data-for="right"]::before { background: var(--right-cloth, var(--soft)); }
.jl-buttons { display: flex; gap: 6px; }
.jl-buttons button { min-width: 84px; }
.jl button.jl-go { background: var(--gold); border-color: var(--gold); color: #2a1c10; }

@media (max-width: 760px) { .jl-top { gap: 4px; } .jl-mid { width: 96px; } .jl-house { display: none; } }
/* A small phone on its side: the calls take room from the prompt, so each still says what it beats on one line. */
@media (max-width: 760px) and (orientation: landscape) { .jl-calls { gap: 6px; grid-template-columns: minmax(0, .6fr) repeat(3, minmax(0, 1.3fr)); } .jl-face-of b { font-size: 21px; white-space: nowrap; } .jl-face-of i { margin-left: 4px; font-size: 11px; } .jl-prompt b { font-size: 19px; } .jl-prompt { font-size: 12px; } }
/* Sideways there is no room for four lots of words over the riders: two traits on one side keep only their names. */
@media (orientation: landscape) { .jl-pop:not(:only-child) span { display: none; } }
@media (max-width: 600px) and (orientation: landscape) { .jl-face-of b { font-size: 18px; } .jl-face-of i { margin-left: 3px; } .jl-calls .jl-call { padding: 0 4px; } }
/* Upright: names over the lists, calls stacked under the thumb. */
@media (orientation: portrait) {
  .jl-bent { max-width: 49%; }
  .jl button.jl-move { position: static; width: 100%; }
  .jl-top { flex-wrap: wrap; } .jl-top > .jl-mid { flex: 1; width: auto; min-width: 92px; min-height: 44px; } .jl-top > .jl-plate { order: 1; flex: 1 1 40%; }
  .jl .jl-caller { white-space: normal; width: 100%; max-width: 100%; border-radius: 0; }
  .jl-calls, .jl-after { grid-template-columns: minmax(0, 1fr); } .jl-buttons button { flex: 1; }
  .jl-dock { min-height: calc(250px + var(--b)); align-content: center; }
}
`;
