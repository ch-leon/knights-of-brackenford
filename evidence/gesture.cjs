// From the checked-out project with Vite running, node capture.cjs before|after [baseURL]
const { chromium } = require(process.cwd() + '/node_modules/playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const revision = process.argv[2] || 'after', base = process.argv[3] || 'http://127.0.0.1:54203/';
const out = path.join(__dirname, 'frames', revision);
fs.mkdirSync(out, {recursive:true});
(async () => {
  const browser = await chromium.launch();
  for (const calm of [false, true]) {
    const page = await browser.newPage({viewport:{width:844,height:390}, reducedMotion:calm?'reduce':'no-preference'});
    page.on('pageerror',err=>{throw err});
    await page.addInitScript(() => {
      let t=1000,q=[]; performance.now=()=>t;
      window.requestAnimationFrame=f=>q.push(f);
      window.frame=(ms)=>{t+=ms;q.splice(0).forEach(f=>f(t))};
    });
    const take = (name) => page.screenshot({path:path.join(out,(calm?'calm-':'')+name+'.png')});
    await page.goto(base+'#joustlab?left=torra&right=bram&seed=2&words=1');
    await page.waitForSelector('[data-call=high]',{state:'attached'});
    await page.evaluate(async()=>{await document.fonts.ready;frame(0)});await page.waitForTimeout(180);
    for(let k=0;k<38;k++){
      await page.evaluate(()=>frame(50));
      await take('start-'+String(k).padStart(2,'0'));
    }
    console.log('Tell',await page.locator('.jl-caller').textContent());
    const played=await page.evaluate(()=>{
      document.querySelector('[data-call=high]').click();
      let ms=0; while(document.querySelector('.jl-after').hidden && ms<10000) {frame(50);ms+=50}
      return {ms,score:[...document.querySelectorAll('.jl-score')].map(el=>el.textContent),result:document.querySelector('.jl-caller').textContent}
    });
    console.log(played);
    for(let k=0;k<26;k++){
      await take('finish-'+String(k).padStart(2,'0'));
      await page.evaluate(()=>frame(50));
    }
    await page.evaluate(()=>{document.querySelector('.jl-after button').click();for(let k=0;k<7;k++)frame(100)});
    await take('replay');
    if (revision==='after') for (const mode of ['foot','mounted']) for (const sheet of ['prepare','victory','defeat']) {
      await page.goto('about:blank');
      await page.goto(base+'#knightslab?view=roster&sheet='+sheet+'&mode='+mode+'&frame=4');
      await page.waitForSelector('.kl-gestures',{state:'attached'});
      await page.evaluate(async()=>{await document.fonts.ready;frame(0)});
      await take(mode+'-'+sheet);
    }
    await page.close();
  }
  await browser.close();
})().catch(err=>{console.error(err);process.exit(1)})
