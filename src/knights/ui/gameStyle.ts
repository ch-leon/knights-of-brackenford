// src/knights/ui/gameStyle.ts — what the house game's own screens add to the shared stylesheet (style.ts).
// The same rules: text in --kn-text steps, a finger's width for anything you tap, colours by name.
import { CALM_QUERY } from './motion';

export const GAME_CSS = `
.kh { position: fixed; inset: 0; overflow: hidden; background: var(--kn-ink); }
.kh :is(.kh-over, .kh-fill, .kh-village, .kh-town) { position: absolute; inset: 0; }
.kh .kh-over { pointer-events: none; } .kh .kh-over > * { pointer-events: auto; }
.kh-town { display: grid; place-items: center; overflow: hidden; } .kh-town canvas { grid-area: 1 / 1; display: block; }
.kh-town canvas:first-child { touch-action: none; cursor: grab; } .kh-town canvas + canvas { pointer-events: none; }

.kh .kh-face { flex: none; display: inline-block; overflow: hidden; border-radius: 8px; background: var(--kn-raised); }
.kh .kh-face > * { display: block; width: 100%; height: 100%; object-fit: cover; image-rendering: pixelated; }
.kh .kh-icon { flex: none; width: 24px; height: 24px; object-fit: contain; image-rendering: pixelated; }
.kh .kh-crowns { display: inline-flex; align-items: center; gap: .3em; font-variant-numeric: tabular-nums; white-space: nowrap; position: relative; }
.kh .kh-coin { flex: none; width: .8em; height: .8em; border-radius: 50%; background: #f4c653; box-shadow: inset 0 0 0 2px #b97f22; }
.kh .kh-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; }
.kh .kh-gap { margin-top: 16px; } .kh .kn-body h2 + * { margin-top: 6px; }

/* The village's corners */
.kh .kh-purse { position: absolute; top: calc(8px + env(safe-area-inset-top, 0px)); left: var(--kn-side-l); display: flex; align-items: center; gap: 14px; min-height: 40px; padding: 0 12px; border: 1px solid var(--kn-line); border-radius: 10px; background: var(--kn-panel); font: 400 var(--kn-text-name)/1 var(--kn-pixel); pointer-events: none; }
.kh .kh-sun { width: 52px; height: 7px; border-radius: 4px; background: var(--kn-ink); overflow: hidden; } .kh .kh-sun i { display: block; height: 100%; background: var(--kn-gold); transform: scaleX(0); transform-origin: left; }
.kh .kh-corner { position: absolute; top: calc(8px + env(safe-area-inset-top, 0px)); right: var(--kn-side-r); display: flex; gap: 8px; }
.kh .kh-corner .kn-mark { display: none; }
.kh .kn-btn.is-waiting::after { content: ""; position: absolute; top: -5px; right: -5px; width: 14px; height: 14px; border: 2px solid var(--kn-ink); border-radius: 50%; background: var(--kn-gold); }
.kh .kh-board-notice { position: absolute; top: calc(66px + env(safe-area-inset-top, 0px)); right: var(--kn-side-r); width: 212px; max-height: calc(100% - 138px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)); overflow: hidden auto; overscroll-behavior: contain; display: grid; gap: 8px; box-shadow: 0 3px 0 rgb(20 26 44 / .5); }
.kh .kh-board-notice.nrl-scroll-more, .kh .kh-hiring > .nrl-scroll-more { -webkit-mask-image: linear-gradient(#000 calc(100% - 28px), transparent); mask-image: linear-gradient(#000 calc(100% - 28px), transparent); }
/* Build and Next week stay side by side, so the notice always ends above them. The pages' buttons wrap instead. */
.kh .kh-village > .kn-thumbs > div:last-child { flex: none; flex-wrap: nowrap; }
@media (max-height: 340px) { .kh .kh-board-notice { padding: 6px; gap: 4px; } }
.kh .is-open :is(.kh-corner, .kh-board-notice) { display: none; } .kh .is-open .kn-thumbs > div:last-child { display: none; }
.kh .is-placing :is(.kh-board-notice, .kn-thumbs) { display: none; }

.kh .kh-panel { position: absolute; top: 0; right: 0; bottom: 0; width: calc(268px + env(safe-area-inset-right, 0px)); padding-right: env(safe-area-inset-right, 0px); display: flex; flex-direction: column; background: var(--kn-panel); border-left: 1px solid var(--kn-line); }
.kh .kh-panel header { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 4px 4px 12px; border-bottom: 1px solid var(--kn-line); }
.kh .kh-panel-body { flex: 1; min-height: 0; overflow: hidden auto; overscroll-behavior: contain; padding: 10px; display: flex; flex-direction: column; gap: 8px; } .kh .kh-panel-body > * { flex: none; }
.kh .kh-panel-foot { display: flex; flex-wrap: wrap; gap: 8px; padding: 6px 10px calc(6px + env(safe-area-inset-bottom, 0px)); } .kh .kh-panel-foot:empty { display: none; } .kh .kh-panel-foot .kn-btn { flex: 1; }
.kh .kh-panel-body ul { display: grid; gap: 6px; }
.kh .kh-build { display: grid; grid-template-columns: 64px minmax(0, 1fr) auto; gap: 8px; padding: 4px 8px 4px 4px; text-align: left; justify-content: stretch; }
.kh .kh-build canvas { width: 64px; height: 46px; } .kh .kh-build small { display: block; margin-top: 2px; } .kh .kh-build.is-dear { border-style: dashed; background: none; }
.kh .kh-mini li { display: grid; grid-template-columns: 24px 1fr auto; align-items: center; gap: 8px; }
.kh .kh-placing { position: absolute; left: var(--kn-side-l); right: var(--kn-side-r); bottom: calc(8px + env(safe-area-inset-bottom, 0px)); margin: 0 auto; max-width: 660px; display: flex; align-items: center; gap: 8px; } .kh .kh-placing > div { flex: 1; min-width: 0; }

/* Words that come and go */
.kh .kh-say { position: absolute; z-index: 5; top: calc(60px + env(safe-area-inset-top, 0px)); left: 50%; max-width: min(420px, 60%); padding: 8px 14px; border: 1px solid var(--kn-line); border-radius: 10px; background: var(--kn-ink); pointer-events: none; }
.kh .kh-steward { position: absolute; z-index: 4; left: 50%; bottom: calc(76px + env(safe-area-inset-bottom, 0px) + var(--kh-foot)); width: max-content; max-width: min(460px, 62%); display: flex; align-items: center; gap: 10px; padding: 6px 14px 6px 6px; border: 1px solid var(--kn-line); border-radius: 12px; background: var(--kn-ink); pointer-events: none; }
.kh :is(.kh-say, .kh-steward) { opacity: 0; visibility: hidden; transform: translate(-50%, 6px); transition: opacity 160ms ease-out, transform 160ms ease-out, visibility 0s 160ms; }
.kh :is(.kh-say, .kh-steward).is-on { opacity: 1; visibility: visible; transform: translate(-50%, 0); transition-delay: 0s; }
/* On a page the strip lies over the title bar, clear of everything there is to press or read below it. */
.kh:has(.kh-over .kn-screen) .kh-steward { top: calc(2px + env(safe-area-inset-top, 0px)); bottom: auto; left: auto; right: calc(var(--kn-side-r) + 96px); max-width: 48%; transform: none; }
@media (orientation: portrait) { .kh:has(.kh-over .kn-screen) .kh-steward { right: var(--kn-side-r); max-width: calc(100% - 84px); } }
/* Clear of the building being placed */
.kh:has(.is-placing) .kh-steward { top: calc(60px + env(safe-area-inset-top, 0px)); bottom: auto; }
/* Leave the first rider’s salute clear and keep the tip still when the pennant goes away. */
.kh:has(.jl) .kh-steward { left: calc(max(8px, var(--kn-side-l)) + var(--jl-salute-width) + 8px); top: calc(60px + env(safe-area-inset-top, 0px)); bottom: auto; max-width: 50%; transform: none; }
@media (orientation: portrait) { .kh:has(.jl) .kh-steward { top: calc(110px + env(safe-area-inset-top, 0px)); max-width: calc(100% - var(--kn-side-l) - var(--kn-side-r) - var(--jl-salute-width) - 16px); } }
.kh:has(.ml) .kh-steward { top: calc(88px + env(safe-area-inset-top, 0px)); bottom: auto; }
@media (orientation: portrait) { .kh:has(.ml) .kh-steward { top: calc(166px + env(safe-area-inset-top, 0px)); } }
.kh .kh-trouble { position: absolute; z-index: 6; inset: auto 0 0; display: flex; flex-direction: row-reverse; align-items: center; justify-content: flex-end; gap: 14px; padding: 4px var(--kn-side-r) calc(4px + env(safe-area-inset-bottom, 0px)) var(--kn-side-l); background: var(--kn-ink); border-top: 2px solid var(--kn-bad); }
.kh .kh-trouble .kn-btn { flex: none; } .kh .kh-trouble > span { min-width: 0; line-height: 1.25; }
@media (max-width: 700px) { .kh .kh-trouble { gap: 8px; } .kh .kh-trouble .kn-btn { max-width: 8.5em; padding: 4px 10px; } .kh .kh-trouble > span { font-size: var(--kn-text-small); } }
/* Everything else ends above it, so it never covers a button. The shell keeps --kh-trouble at its height. Whatever
   is at the foot leaves room for the home bar, and so does the strip: --kh-foot tucks the one behind the other. */
.kh { --kh-foot: max(0px, calc(var(--kh-trouble, 0px) - env(safe-area-inset-bottom, 0px))); }
.kh > :is(.kh-over, .kh-village) { bottom: var(--kh-foot); }
.kh .kh-fill > :is(.jl, .oc, .pj) { height: calc(100dvh - var(--kh-foot)); }
/* With no buttons under them these scroll right to the foot, so the last line needs that room too. */
.kh :is(.kn-screen > .kn-body:last-child:not(:has(> .kn-lt)), .kh-panel-body:has(+ .kh-panel-foot:empty)) { padding-bottom: calc(10px + env(safe-area-inset-bottom, 0px)); }
/* On the shortest phones that leaves a contest too little height for Larger text, so what is said elsewhere goes: whose turn it is and how to win, and each move's hint. */
@media (max-height: 340px) and (orientation: landscape) { .kh:has(> .kh-trouble:not([hidden])) :is(.pj-dock > .pj-prompt, .oc-move > small:last-child) { display: none; } }

/* The title */
.kh .kh-front { position: absolute; inset: 0; overflow: hidden auto; display: flex; flex-direction: column; justify-content: center; gap: 14px; padding: 10px var(--kn-side-r) 10px var(--kn-side-l); }
.kh .kh-logo { margin: 0 auto; padding: 4px 18px; border-radius: 10px; background: var(--kn-panel); font-size: var(--kn-text-big); text-align: center; }
.kh .kh-problem { margin: 0 auto; }
.kh .kh-slots { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; width: 100%; max-width: 860px; margin: 0 auto; }
.kh .kh-slot { display: flex; flex-direction: column; gap: 8px; } .kh .kh-slot .kn-btn { width: 100%; } .kh .kh-slot > p + .kn-btn { margin-top: auto; }
.kh .kh-slot.has-house { border-top: 10px solid var(--cloth); box-shadow: inset 0 3px 0 var(--trim); }
.kh .kh-founding { position: absolute; inset: 0; } .kh .kh-founding > .kn-icon { position: absolute; top: calc(8px + env(safe-area-inset-top, 0px)); left: var(--kn-side-l); }
.kh .kh-found { position: absolute; top: 50%; left: calc(var(--kn-side-l) + 60px); width: 384px; max-width: calc(100% - 200px); max-height: calc(100% - 16px); overflow: hidden auto; transform: translateY(-50%); display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; } .kh .kh-found .kh-row { flex-wrap: nowrap; gap: 8px; } .kh .kh-found input { flex: 1; min-width: 0; }
.kh .kh-founding > .kh-banner { position: absolute; top: calc(14px + env(safe-area-inset-top, 0px)); left: calc(var(--kn-side-l) + 60px + 384px + 8px); width: 190px; }
/* On the smallest phones the card leaves room for a smaller banner, and the motto is only on its own tab. */
@media (max-width: 659px) and (orientation: landscape) { .kh .kh-founding > .kh-banner { left: calc(100% - 140px + var(--kn-side-l) + 8px); width: 112px; } .kh .kh-founding > .kh-banner canvas { width: 86px !important; height: auto !important; } .kh .kh-founding .kh-ribbon { display: none; } }
.kh .kh-slot-name { display: flex; gap: 10px; min-width: 0; } .kh .kh-slot-name > div:last-child { min-width: 0; } .kh .kh-motto { font-size: var(--kn-text-small); font-style: italic; }

/* The banner */
.kh .kh-design { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; } .kh .kh-design .kn-picker .kn-btn { flex: 1 1 auto; min-width: 0; padding: 6px 4px; } .kh .kh-design .kn-picker .kn-mark { display: none; }
.kh .kh-tray { min-height: 124px; } .kh .kh-tray > .kh-row { flex-wrap: nowrap; gap: 8px; } .kh .kh-tray input { flex: 1; min-width: 0; }
.kh .kh-swatches { display: grid; grid-template-columns: repeat(6, minmax(48px, 1fr)); gap: 8px; } .kh .kh-swatches.is-8 { grid-template-columns: repeat(4, minmax(48px, 1fr)); }
.kh .kh-swatch { display: grid; place-items: center; min-height: 58px; padding: 0; border: 2px solid var(--kn-ink); border-radius: 10px; background: linear-gradient(var(--cloth) 68%, var(--trim) 68%); cursor: pointer; } .kh .kh-swatch:is([aria-pressed="true"], :focus-visible) { outline: 3px solid var(--kn-text); outline-offset: 1px; }
.kh .kh-swatch canvas { image-rendering: pixelated; width: 44px; height: 44px; } .kh .kh-swatch:has(canvas) { background: var(--cloth, var(--kn-raised)); } .kh .kh-swatches.is-8 canvas { width: 42px; height: 54px; }
.kh .kh-banner { flex: none; display: grid; justify-items: center; align-content: start; } .kh .kh-banner canvas { display: block; image-rendering: pixelated; }
.kh .kh-ribbon { position: relative; max-width: 190px; margin: 6px 0 0; padding: 5px 12px; border: 2px solid #6b4a2a; border-radius: 4px; background: #f3e3bd; color: #2a1c10; font: 400 var(--kn-text-name)/1 var(--kn-pixel); text-align: center; overflow-wrap: anywhere; }
.kh .kh-split.is-banner { grid-template-columns: 200px minmax(0, 420px); justify-content: center; } .kh .is-banner .kn-card { display: grid; gap: 8px; }

/* Lists of people */
.kh .kh-split { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 14px; align-items: start; } .kh .kh-split.is-list { grid-template-columns: 220px minmax(0, 1fr); }
.kh :is(.kh-picks, .kh-roster) { display: grid; gap: 8px; } .kh .kh-picks { grid-template-columns: repeat(auto-fill, minmax(196px, 1fr)); }
.kh .kh-pick { flex-direction: row; justify-content: flex-start; gap: 10px; padding: 5px 10px 5px 5px; text-align: left; } .kh .kh-pick-words { display: grid; justify-items: start; min-width: 0; } .kh .kh-pick-words .kn-toned { font-size: var(--kn-text-small); } .kh .kh-pick .kh-odds { color: inherit; font-weight: 600; }
.kh .kh-pick[aria-pressed="true"] small, .kh .kh-pick[aria-pressed="true"] [data-tone] { color: inherit; }
.kh .kh-weary { display: grid; justify-items: start; }
.kh .kh-prizes { margin-top: 8px; display: grid; gap: 4px; } .kh .kh-prizes li { display: flex; justify-content: space-between; gap: 10px; }
.kh .kh-pay { display: inline-flex; flex-wrap: wrap; justify-content: flex-end; gap: 0 10px; }
.kh .kh-others-title { margin-top: 14px; } .kh .kh-others { display: grid; grid-template-columns: repeat(auto-fill, minmax(196px, 1fr)); gap: 8px; } .kh .kh-others li { display: flex; align-items: center; gap: 10px; padding-left: 5px; min-width: 0; } .kh .kh-others li > div { min-width: 0; display: grid; } .kh .kh-mood { font-weight: 600; }
.kh .kh-notice { display: grid; gap: 6px; } .kh .kh-total { align-self: center; }
.kh .kh-twist { display: grid; gap: 2px; padding: 6px 0; border-block: 1px dashed var(--kn-edge); }
.kh .kh-who { display: flex; align-items: center; gap: 12px; min-width: 0; } .kh .kh-who > div { min-width: 0; display: grid; gap: 3px; }
/* At the gate, reading down the board never pushes a new candidate off the screen. */
.kh .kh-hiring { height: 100%; grid-template-rows: minmax(0, 1fr); }
.kh .kh-hiring > * { max-height: 100%; overflow: hidden auto; overscroll-behavior: contain; align-content: start; }
.kh .kn-screen:has(.kh-hiring) .kn-thumbs .kh-row { flex-wrap: nowrap; justify-content: flex-end; gap: 8px; }
.kh .kn-screen:has(.kh-hiring) .kn-thumbs .kh-row > button { padding-inline: 8px; }
.kh .kh-intro { display: grid; grid-template-columns: 222px minmax(0, 1fr); gap: 12px; align-items: start; }
.kh .kh-intro > div { display: grid; gap: 4px; }
.kh .kh-sitting { display: flex; gap: 6px; align-items: center; }
.kh .kh-sitting > canvas { width: 132px; height: 110px; border-radius: 8px; image-rendering: pixelated; }
.kh .kh-tryout small { text-align: center; }
.kh .kh-rehearse { display: flex; gap: 8px; }
.kh .kh-rehearse button { flex: 1; padding-inline: 4px; }
@media (max-width: 740px) { .kh .kh-intro { grid-template-columns: 1fr; } .kh .kh-tryout { width: 222px; } }
.kh .kh-knight { display: grid; gap: 10px; } .kh .kh-knight > .kh-row:last-child .kn-careful { margin-left: auto; }
.kh .kh-stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 18px; } .kh .kh-stats li { display: grid; grid-template-columns: 24px 1fr auto; align-items: center; gap: 2px 8px; } .kh .kh-stats :is(.kh-bar, small) { grid-column: 2 / -1; }
.kh .kh-bar { position: relative; display: block; height: 7px; border-radius: 4px; background: linear-gradient(90deg, var(--kn-line) var(--room), var(--kn-ink) var(--room)); overflow: hidden; } .kh .kh-bar i { display: block; height: 100%; background: var(--kn-gold); }
.kh .kh-quirks { display: grid; gap: 8px; } .kh .kh-quirks li { display: flex; gap: 10px; align-items: center; } .kh .kh-quirks canvas { flex: none; width: 40px; height: 40px; image-rendering: pixelated; }
.kh .kh-loyal { display: grid; gap: 8px; } .kh .kh-loyal > .kh-row { flex-wrap: nowrap; } .kh .kh-loyal > .kh-row > .kn-btn { flex: none; min-width: 112px; } .kh .kh-loyal > .kh-row > :last-child { flex: 1; min-width: 0; } .kh .kh-panel-body .kh-loyal > .kh-row { flex-wrap: wrap; } .kh .kh-panel-body .kh-loyal > .kh-row > :last-child { flex: 1 0 100%; }
.kh .kh-why { display: grid; gap: 8px; justify-items: start; padding: 10px 12px; border: 1px solid var(--kn-line); border-radius: 8px; background: var(--kn-raised); }
.kh .kh-following > .kh-row { margin-top: 6px; } .kh .kh-go { scroll-margin-bottom: 28px; }
.kh .kh-why ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; } .kh .kh-why li { display: grid; grid-template-columns: 62px minmax(0, 1fr); gap: 8px; align-items: baseline; } .kh .kh-want { display: grid; gap: 2px; }
.kh .kh-promises { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.kh .kh-oath { display: grid; gap: 3px; } .kh .kh-oath q { font-style: italic; } .kh .kh-warned:not(:empty) { display: grid; gap: 4px; margin-bottom: 10px; }

/* Strange lodgers */
.kh .kh-lodgers { display: grid; gap: 12px; } .kh .kh-lodger { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 16px; align-items: center; } .kh .kh-lodger > div { display: grid; gap: 6px; }
.kh .kh-lodger canvas { width: 192px; height: 148px; image-rendering: pixelated; border-radius: 10px; background: var(--kn-raised); } .kh .kh-lodger .kh-row { justify-content: flex-end; }

/* The rivals: a stripe of their colours down each house, and three riders in the one you have open */
.kh .kh-flag { box-shadow: inset 6px 0 0 var(--cloth), inset 9px 0 0 var(--trim); } .kh .kh-pick.kh-flag { padding-left: 18px; }
.kh .kh-rivals { display: grid; gap: 10px; } .kh .kh-rivals > .kh-flag { padding-left: 22px; display: grid; gap: 4px; }
.kh .kh-race { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; } .kh .kh-race > li { display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; align-items: center; gap: 2px 10px; padding: 8px 12px 8px 20px; border: 1px solid var(--kn-line); border-radius: 8px; background-color: var(--kn-panel); }
.kh .kh-race > .is-mine { background-color: var(--kn-raised); border-color: var(--kn-gold); } .kh .kh-race .is-mine strong { color: var(--kn-gold); } .kh .kh-race > .kh-line { display: block; padding: 6px 12px; border-style: dashed; background: none; }
.kh .kh-foes { display: grid; gap: 10px; } .kh .kh-foes > li { display: flex; gap: 12px; } .kh .kh-foes > li > div { flex: 1; min-width: 0; display: grid; gap: 3px; align-content: start; }
.kh .kh-fortunes { display: grid; gap: 4px; margin-top: 6px; } .kh .kh-fortunes ul { display: grid; gap: 4px; padding-left: 1.1em; list-style: disc; }

/* The calendar */
.kh .kh-offers { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 10px; } .kh .kh-offer { display: grid; gap: 6px; align-content: start; } .kh .kh-offer .kn-btn { margin-left: auto; }
.kh .kh-weeks { margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 8px; }
.kh .kh-week { padding: 8px 10px; border: 1px solid var(--kn-line); border-radius: 8px; display: grid; gap: 4px; align-content: start; } .kh .kh-week small { display: block; }
.kh .kh-week.is-big { border: 2px solid var(--kn-bad); } .kh .kh-week.is-now { background: var(--kn-raised); border-color: var(--kn-gold); } .kh .kh-week.is-gone { color: var(--kn-soft); }

/* A competition */
.kh .kh-board { display: flex; gap: 14px; overflow: auto hidden; align-items: flex-start; } .kh .kh-board > section { flex: 1 0 196px; max-width: 290px; display: grid; gap: 8px; }
.kh .kh-bout { padding: 4px 8px; border: 1px solid var(--kn-line); border-radius: 8px; background: var(--kn-panel); } .kh .kh-bout.is-next { border: 2px solid var(--kn-gold); }
.kh .kh-bout p { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 2px 0; } .kh .kh-bout .is-out { color: var(--kn-soft); } .kh .kh-bout .is-through { font-weight: 700; }
.kh .kh-rider { display: inline-flex; align-items: center; gap: 8px; min-width: 0; } .kh .kh-rider.is-mine > span:nth-child(2) { color: var(--kn-gold); }
.kh .kh-dare { display: grid; gap: 10px; } .kh .kn-body .kh-dare h2 + * { margin-top: 0; } .kh :is(.kh-hat-news, .kh-talk) { margin-bottom: 12px; } .kh .kn-body .kh-talk > div > * { margin-top: 0; }
.kh .kh-result { display: grid; gap: 12px; margin-bottom: 12px; } .kh .kh-bill { margin-bottom: 12px; } .kh .kh-farewell { display: flex; align-items: center; gap: 24px; } .kh .kh-farewell canvas { width: min(38%, 260px); image-rendering: pixelated; flex: none; } .kh .kh-farewell div { display: grid; gap: 10px; } .kh .kh-bill ul { list-style: none; margin: 0; padding: 0; } .kh .kh-bill li { display: flex; justify-content: space-between; gap: 16px; padding: 4px 0; } .kh .kh-winnings { display: flex; flex-wrap: wrap; gap: 8px 24px; }

.kh .kh-pile { display: inline-flex; align-items: flex-end; height: 1em; } .kh .kh-pile .kh-coin + .kh-coin { margin-left: -.34em; } .kh .kh-pile .kh-coin:nth-child(even) { transform: translateY(-.16em); } .kh .kh-pile:empty { display: none; }

/* Coming home */
.kh .kh-homecoming { position: absolute; left: var(--kn-side-l); top: calc(58px + env(safe-area-inset-top, 0px)); width: max-content; max-width: min(340px, 40%); display: flex; align-items: center; gap: 12px; padding: 6px 6px 6px 14px; box-shadow: 0 3px 0 rgb(20 26 44 / .5); }
.kh .is-open .kh-homecoming, .kh .is-placing .kh-homecoming { display: none; }
.kh .kh-village:has(> .kh-homecoming.is-off:not([hidden])) :is(.kh-board-notice, .kn-thumbs) { display: none; }

/* The paper */
.kh .kh-paper { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 18px; } .kh .kh-paper > :is(.kh-lead, .kh-ads, .kh-elsewhere) { grid-column: 1 / -1; } .kh .kh-elsewhere { display: grid; gap: 4px; padding-top: 8px; border-top: 1px solid var(--kn-line); }
.kh :is(.kh-lead, .kh-story, .kh-supper) { display: flex; gap: 12px; } .kh .kh-supper { align-items: center; } .kh .kh-lead h2 { font-size: var(--kn-text-title); } .kh .kh-ads { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 18px; padding-top: 8px; border-top: 1px solid var(--kn-line); font-size: var(--kn-text-small); }
.kh .kh-names:empty { display: none; } .kh :is(.kh-supper, .kh-names, .kh-books) { margin-top: 12px; } .kh .kh-books ul { margin-top: 8px; display: grid; gap: 6px; } .kh .kh-books li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 14px; } .kh .kh-books .kh-learnt { justify-content: flex-start; }
.kh .kh-year { margin-bottom: 12px; } .kh .kh-year dl { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px 16px; } .kh .kh-year dt { font-size: var(--kn-text-small); color: var(--kn-soft); } .kh .kh-year dd { font: 400 var(--kn-text-title)/1 var(--kn-pixel); }
@media ${CALM_QUERY} { .kh :is(.kh-say, .kh-steward) { transition: none; } }
`;
