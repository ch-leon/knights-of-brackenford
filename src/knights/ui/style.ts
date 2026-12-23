// src/knights/ui/style.ts — the shared stylesheet for the house screens. For a phone on its side
// (844×390) first. Text is in rem through the --kn-text-… steps: never write a px font size here
// or in a screen of your own (rules.ts finds them).
import font from '../../art/knights/assets/type/jersey-10.woff2?url';
import { listenForPress } from '../../ui/dom';
import { CALM_QUERY } from './motion';
import { SIZE, SURFACES, TEXT, type Surface } from './tokens';

const vars = (prefix: string, all: Readonly<Record<string, string | number>>, unit = ''): string =>
  Object.entries(all).map(([k, v]) => `--kn-${prefix}${k}: ${v}${unit};`).join(' ');
const surface = (s: Surface): string => vars('', SURFACES[s]);

export const HOUSE_CSS = `
@font-face { font-family: "Jersey 10"; src: url("${font}") format("woff2"); font-display: swap; }
.kn {
  ${surface('night')}
  ${vars('text-', TEXT, 'rem')}
  ${vars('size-', SIZE, 'px')}
  --kn-pixel: "Jersey 10", "Inter", sans-serif;
  --kn-side-l: max(var(--kn-size-edge), env(safe-area-inset-left, 0px)); --kn-side-r: max(var(--kn-size-edge), env(safe-area-inset-right, 0px));
  --kn-press: .96;
  box-sizing: border-box; pointer-events: auto; color: var(--kn-text);
  font: 500 var(--kn-text-body)/1.4 "Inter", system-ui, sans-serif; -webkit-tap-highlight-color: transparent;
}
.kn *, .kn *::before { box-sizing: border-box; }
.kn [hidden] { display: none !important; }
.kn :is(h1, h2, h3, p, ul, dl, dd) { margin: 0; padding: 0; }
.kn ul { list-style: none; }
.kn :is(h1, h2, h3) { font: 400 var(--kn-text-name)/1.05 var(--kn-pixel); overflow-wrap: anywhere; }
.kn h1 { font-size: var(--kn-text-title); }
.kn small, .kn .kn-soft { font-size: var(--kn-text-small); line-height: 1.3; color: var(--kn-soft); }
.kn .kn-big { font: 400 var(--kn-text-big)/1 var(--kn-pixel); font-variant-numeric: tabular-nums; }
.kn :is(input, select) { min-height: var(--kn-size-tap); padding: 0 12px; border: 1px solid var(--kn-edge); border-radius: 8px; background: var(--kn-raised); color: var(--kn-text); font: 500 var(--kn-text-button)/1.2 "Inter", system-ui, sans-serif; }
.kn .kn-spoken { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

/* A card. On paper every colour changes under the same name, so what is inside needs no rules of its own. */
.kn .kn-card { position: relative; min-width: 0; padding: 10px 12px; border: 1px solid var(--kn-line); border-radius: 10px; background: var(--kn-panel); color: var(--kn-text); }
.kn .kn-paper, .kn.kn-paper { ${surface('paper')} color: var(--kn-text); }

.kn .kn-btn {
  position: relative; min-width: var(--kn-size-tap); min-height: var(--kn-size-tap); padding: 6px 14px; border: 1px solid var(--kn-edge); border-radius: 10px;
  background: var(--kn-raised); color: var(--kn-text); font: 600 var(--kn-text-button)/1.15 "Inter", system-ui, sans-serif;
  display: inline-flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; text-align: center; cursor: pointer;
  touch-action: manipulation; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; transition: transform 120ms cubic-bezier(.23, 1, .32, 1);
}
.kn .kn-label { display: inline-flex; align-items: center; justify-content: center; gap: .35em; }
.kn .kn-main { min-width: 112px; min-height: var(--kn-size-thumb); padding: 6px 20px; border-color: var(--kn-onGold); background: var(--kn-gold); color: var(--kn-onGold); font-family: var(--kn-pixel); font-weight: 400; font-size: var(--kn-text-title); line-height: 1; }
.kn .kn-main small { font-family: "Inter", system-ui, sans-serif; font-weight: 600; color: inherit; }
.kn .kn-careful { border: 2px dashed var(--kn-bad); }
.kn .kn-icon { width: var(--kn-size-tap); padding: 0; font-size: var(--kn-text-title); }
.kn .kn-icon img { width: 28px; height: 28px; object-fit: contain; image-rendering: pixelated; }
.kn .kn-btn:active:not([aria-disabled="true"]) { transform: scale(var(--kn-press)); }
.kn .kn-btn:focus-visible { outline: 3px solid var(--kn-text); outline-offset: 2px; }
/* Can't be pressed: flat and dashed with a padlock, and still full-strength words. */
.kn .kn-btn[aria-disabled="true"] { background: var(--kn-panel); border: 1px dashed var(--kn-edge); color: var(--kn-soft); cursor: default; }
.kn .kn-btn[aria-pressed="true"] { background: var(--kn-gold); border-color: var(--kn-gold); color: var(--kn-onGold); }
.kn .kn-btn[aria-pressed="false"] .kn-mark { display: none; }
@media (hover: hover) and (pointer: fine) { .kn .kn-btn:not([aria-disabled="true"]):hover { border-color: var(--kn-text); } }
.kn .kn-picker { display: flex; flex-wrap: wrap; gap: var(--kn-size-gap); }

.kn .kn-mark { flex: none; width: .8em; height: .8em; fill: currentColor; fill-rule: evenodd; }
.kn .kn-toned { position: relative; display: inline-flex; align-items: baseline; gap: .4em; }
.kn .kn-toned[data-tone] .kn-mark { transform: translateY(.05em); }
.kn [data-tone="good"] { color: var(--kn-good); } .kn [data-tone="bad"] { color: var(--kn-bad); } .kn [data-tone="mixed"] { color: var(--kn-mixed); }

.kn-screen { position: absolute; inset: 0; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; overflow: hidden; background: var(--kn-ink); }
.kn-head { display: flex; align-items: center; gap: 12px; min-width: 0; padding: calc(4px + env(safe-area-inset-top, 0px)) var(--kn-side-r) 4px var(--kn-side-l); background: var(--kn-panel); }
.kn-head h1 { min-width: 0; } .kn-head .kn-status { margin-left: auto; display: flex; align-items: center; gap: 14px; }
.kn-body { min-height: 0; overflow: hidden auto; overscroll-behavior: contain; padding: 10px var(--kn-side-r) 10px var(--kn-side-l); }
.kn-body:focus { outline: none; }
/* hintScroll's cue (src/ui/dom.ts): the foot fades while there is more below. */
.kn-body.nrl-scroll-more { -webkit-mask-image: linear-gradient(#000 calc(100% - 28px), transparent); mask-image: linear-gradient(#000 calc(100% - 28px), transparent); }

/* Buttons in the bottom corners, clear of the notch and the home bar. The middle is left empty: no thumb reaches it. */
.kn-thumbs { display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; padding: 6px var(--kn-side-r) calc(6px + env(safe-area-inset-bottom, 0px)) var(--kn-side-l); background: var(--kn-panel); }
.kn-thumbs > div { display: flex; flex-wrap: wrap; align-items: flex-end; gap: var(--kn-size-gap); min-width: 0; } .kn-thumbs > div:last-child { justify-content: flex-end; margin-left: auto; }
.kn-thumbs.kn-float { position: absolute; inset: auto 0 0; background: none; pointer-events: none; } .kn-thumbs.kn-float .kn-btn { pointer-events: auto; }

.kn-flash { position: absolute; inset: 0; border-radius: inherit; background: #fff; opacity: 0; pointer-events: none; }
@media ${CALM_QUERY} { .kn { --kn-press: 1; } .kn .kn-btn { transition: none; } }
`;

const STYLE_ID = 'kn-ui-styles';
/** Put the stylesheet on the page. Safe to call from every screen. */
export function ensureHouseStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = HOUSE_CSS;
  document.head.append(style);
  listenForPress();
}
