// The tutorial runs in the house shell only. Start a throwaway first week.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    await page.addInitScript(() => {
      let seed=21245;
      Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
    });
    await page.goto('http://127.0.0.1:54203/#house');
    for (const name of ['New house','Lastlight Teal','Move in','3×']) {
      await page.getByRole('button',{name,exact:true}).first().click();
    }
    await page.getByRole('button',{name:'Trial by Joust'}).click({timeout:90000});
    await page.getByRole('button',{name:'Ride',exact:true}).click();
    await page.waitForSelector('[data-call=high]');
    await page.waitForTimeout(350);
    const tip = await page.locator('.kh-steward.is-on').boundingBox();
    const portrait = await page.locator('.jl-salutes canvas:visible').first().boundingBox();
    assert.ok(tip && portrait && tip.x >= portrait.x+portrait.width+7 && tip.x+tip.width <= 844);
    await page.screenshot({path:'proof/first-week.png'});
  } finally { await browser.close(); }
})();
