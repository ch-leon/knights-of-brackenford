// The house game (#house) as an iPhone has it: the first day at 844×390 with the notch's insets, then the same
// first pages at 568×320 with Larger text. Each check is something Safari's engine broke, or could.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { BASE, IPHONE_UA, NO_INSETS, OUT_ROOT, log } from '../common.mjs';

const RUNS = [
  { w: 844, h: 390, safe: { l: 47, t: 0, r: 47, b: 21 }, text: 'normal', whole: true },
  { w: 568, h: 320, safe: NO_INSETS, text: 'larger', whole: false },
];

/** Before the page's own code. */
function likeAPhone({ safe, text }) {
  if (!localStorage.getItem('brackenford-settings')) localStorage.setItem('brackenford-settings', JSON.stringify({ textSize: text }));
  // WebKit on Linux reports no safe areas, so write the iPhone's into each stylesheet as it lands.
  const sizes = { left: safe.l, top: safe.t, right: safe.r, bottom: safe.b };
  const fit = (n) => {
    if (n.nodeName === 'STYLE' && /env\(safe-area/.test(n.textContent)) n.textContent = n.textContent.replace(/env\(safe-area-inset-(\w+)(?:,\s*0px)?\)/g, (_, side) => `${sizes[side]}px`);
  };
  new MutationObserver((all) => { for (const { addedNodes } of all) for (const n of addedNodes) { fit(n); n.querySelectorAll?.('style').forEach(fit); } }).observe(document, { childList: true, subtree: true });
  // Nor does it hold sound back until a tap. An iPhone does, and only the end of a tap counts.
  const Real = window.AudioContext;
  window.__sounds = [];
  window.AudioContext = class extends Real {
    constructor() { super(); this.woken = false; void super.suspend(); window.__sounds.push(this); }
    get state() { return this.woken ? super.state : 'suspended'; }
    resume() {
      if (['touchend', 'click'].includes(window.event?.type)) this.woken = true;
      return this.woken ? super.resume() : Promise.reject(new Error('not in a tap'));
    }
  };
}

/** Buttons too small for a finger, under the notch, or under something else, and words cut off inside them. */
const faults = (page, safe) => page.evaluate((safe) => {
  const out = [], W = innerWidth, H = innerHeight;
  const scrolls = (e) => { for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1) return true; return false; };
  for (const e of document.querySelectorAll('.kh :is(.kn-card, .kn-body, .kh-panel-body)')) if (e.clientWidth && e.scrollWidth > e.clientWidth + 1) out.push(`${e.className} scrolls sideways`);
  for (const b of document.querySelectorAll('.kh :is(button, input)')) {
    if (!b.getClientRects().length || b.closest('[inert]') || getComputedStyle(b).visibility === 'hidden') continue;
    const r = b.getBoundingClientRect(), name = (b.getAttribute('aria-label') || b.textContent).trim();
    if (r.width < 43.9 || r.height < 43.9) out.push(`"${name}" is ${Math.round(r.width)}×${Math.round(r.height)}`);
    // What is in a list can be scrolled clear.
    if (scrolls(b)) continue;
    if (r.left < safe.l - 1 || r.right > W - safe.r + 1 || r.top < safe.t - 1 || r.bottom > H - safe.b + 1) out.push(`"${name}" is off the safe part of the screen`);
    const hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
    if (!hit || !b.contains(hit)) out.push(`"${name}" is covered by ${hit?.className || hit?.tagName}`);
  }
  return out;
}, safe);

/** How many of the two failed. */
export async function runHouse(browser) {
  let failed = 0;
  for (const { w, h, safe, text, whole } of RUNS) {
    const tag = `house ${w}×${h} ${text}`, dir = join(OUT_ROOT, 'webkit', `house-${w}x${h}`);
    mkdirSync(dir, { recursive: true });
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: IPHONE_UA });
    await context.addInitScript(likeAPhone, { safe, text });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.setDefaultTimeout(15000);
    // A second tap within 400ms in the same place is taken for a double tap and ignored (src/knights/ui/oneTap.ts).
    const tap = async (name) => { await page.waitForTimeout(450); await page.getByRole('button', { name, exact: true }).first().tap(); };
    const look = async (name) => {
      await page.waitForTimeout(300); // Buttons spring back after a tap.
      await page.screenshot({ path: join(dir, `${name}.png`) });
      assert.deepEqual(await faults(page, safe), [], `${tag}, ${name}`);
    };
    const sound = () => page.evaluate(() => window.__sounds.map((s) => s.state));
    try {
      await page.goto(`${BASE}#house`);
      await page.locator('.kh-slots').waitFor();
      await look('title');
      assert.deepEqual(await sound(), ['suspended'], `${tag}: one sound context, asleep until a tap`);
      await tap('New house');
      await page.waitForFunction(() => window.__sounds.every((s) => s.state === 'running'), null, { timeout: 5000 });
      await look('new-house');
      await tap('Move in');
      await tap('Build');
      await look('placing');
      await tap('Place');
      await page.locator('.kh-board-notice button').first().waitFor();
      await look('village');
      await page.locator('.kh-board-notice button').first().tap();
      await page.locator('.kh-picks').waitFor();
      assert.equal(await page.locator('.kh-say.is-on').count(), 0, `${tag}: what was said in the village stays there`);
      await look('entry');
      if (!whole) { assert.deepEqual(errors, [], tag); log(`ok  ${tag}`); continue; }

      await tap('Ride');
      await page.locator('.jl-calls').waitFor();
      await look('joust');
      const clear = await page.evaluate(() => {
        const [a, b] = ['.kh-steward.is-on', '.jl-caller'].map((s) => document.querySelector(s).getBoundingClientRect());
        return a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
      });
      assert.ok(clear, `${tag}: the steward's line is clear of the rival's tell`);

      // Closing the game in the middle of a pass, three times over. This killed the page in WebKit 26.0 while
      // the house kept its spare step for Back with history.pushState.
      await page.locator('.jl-call').first().tap();
      await page.locator('.jl-ride').waitFor();
      for (let i = 0; i < 3; i++) {
        await page.reload();
        await tap('Carry on');
        await page.locator('.kh-board-notice h3', { hasText: 'Waiting for you' }).waitFor();
      }
      await page.locator('.kh-board-notice button').first().tap();
      await page.locator('.jl-calls, .kh-result').first().waitFor();
      if (await page.locator('.jl').count()) assert.equal(await page.locator('.jl-badge').textContent(), 'Pass 2 of 3', `${tag}: the pass that was called still counts`);

      // Back closes the page on top, then the house, and never leaves the game while there is something to close.
      await page.goBack();
      await page.locator('.kh-village:not([inert])').waitFor();
      await page.goBack();
      await page.locator('.kh-slots').waitFor();
      await look('title-again');

      await page.setViewportSize({ width: h, height: w });
      await page.locator('.nrl-rotate').waitFor();
      assert.match(await page.locator('.nrl-rotate').innerText(), /In Knights of Brackenford/, `${tag}: the card for a phone held upright names this game`);
      await page.screenshot({ path: join(dir, 'upright.png') });
      assert.deepEqual(errors, [], tag);
      log(`ok  ${tag}`);
    } catch (error) {
      failed++;
      await page.screenshot({ path: join(dir, 'failure.png') }).catch(() => {});
      log(`FAIL ${tag}: ${error.stack}`);
    } finally {
      await context.close();
    }
  }
  return failed;
}
