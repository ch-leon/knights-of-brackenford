// Playwright fixture for the real #house shell. Each fresh context uses its own disposable save.
async function setup(browser,base,calm=false,larger=false){
 const page=await browser.newPage({viewport:{width:844,height:390},reducedMotion:calm?'reduce':'no-preference'});
 page.on('pageerror',err=>{throw err});
 page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())})
 await page.addInitScript(()=>{
   let t=1000,seq=0;const q=new Map();
   performance.now=()=>t;
   window.requestAnimationFrame=f=>{q.set(++seq,f);return seq};
   window.cancelAnimationFrame=k=>q.delete(k);
   window.frame=(ms=50)=>{t+=ms;for(const [k,f] of [...q])if(q.delete(k))f(t)};
   window.pending=()=>[...q.values()].filter(f=>String(f).includes('tryoutAt')).length;
   let saves=0;const set=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){if(k.startsWith('brackenford-'))saves++;return set.call(this,k,v)};
   window.saves=()=>saves;
 });
 await page.goto(base+'#house');
 await page.waitForSelector('.kh-title',{state:'attached'});
 const cast=await page.evaluate(async larger=>{
   const {newGame,nextWeek,saveOf,CHECKS,LINES,asksFor}=await import('/src/knights/game/index.ts');
   const {HouseSaves}=await import('/src/knights/save/index.ts');
   const {cast,stateFromHash}=await import('/src/labs/knights/recruits/state.ts');
   let g=newGame({seed:12,name:'House Finch',colours:'lastlight-teal'},{pattern:'halves',badge:'goose',motto:'Mostly Upright'});
   for(let n=1;n<(larger?14:8);n++)g=nextWeek(g);
   const crowd=cast(stateFromHash('#recruitlab?view=gallery&seed=12'));
   const picks=[0,13,3,4,10];
   g.hiring.candidates=picks.map(i=>({recruit:crowd[i],weeksLeft:3,since:g.hiring.week}));
   if(larger){
     const {hiredKnight}=await import('/src/knights/house/knight.ts');
     g.house.knights.push(...crowd.slice(18,18+11-g.house.knights.length).map(r=>hiredKnight(r,13)));
     g.house.waiting=[crowd[30]];
   }
   g.house.crowns=150;
   g.steward.said=Object.keys(LINES);
   const saved=await new HouseSaves({checks:CHECKS}).start(1,saveOf(g));
   if(!saved.ok)throw Error(JSON.stringify(saved));
   saved.house.close();
   localStorage.setItem('brackenford-settings',JSON.stringify({textSize:larger?'larger':'normal',muted:true}));
   return picks.map(i=>crowd[i]).map((r,i)=>[i,r.name,r.order,r.look.face.headgear,r.look.build,r.mount.coat,r.fee,asksFor(g,r)?.id].join(' '));
 },larger);
 console.log(cast);
 await page.reload();
 const click=async re=>{const button=page.locator('button').filter({hasText:re}).first();await button.waitFor({state:'attached',timeout:20000});await button.evaluate(b=>b.click())};
 await click(/^Carry on/); await click(/^Knights$/);await click(/^Hire a knight/);
 await page.waitForSelector('[aria-label="Knights for hire"] .kh-pick',{state:'attached',timeout:20000});await page.evaluate(async()=>{await document.fonts.ready;frame(0)});
 return page;
}

const {chromium}=require(process.cwd()+'/node_modules/playwright-core');
const {execFileSync}=require('node:child_process'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const rev=process.argv[2],port=process.argv[3]||54203;
const base='http://'+(process.argv[3] && port!=54203?'localhost':'127.0.0.1')+':'+port+'/',proof=path.join(__dirname,'proof'),frames=path.join(__dirname,'frames');
const snap=(p,name)=>p.screenshot({path:path.join(proof,'211-'+rev+'-'+name+'.png')});
const step=(p,n=1)=>p.evaluate(n=>{for(let k=0;k<n;k++)frame(50)},n);
const pick=(p,i)=>p.evaluate(i=>document.querySelectorAll('.kh-pick')[i].click(),i);
const tap=(p,selector)=>p.locator(selector).first().evaluate(el=>el.click());
const field='.kh-sitting > canvas';
async function clip(b,calm){
 const p=await setup(b,base,calm);
 const tag='211-'+rev+(calm?'-calm':''),folder=path.join(frames,tag);
 fs.mkdirSync(folder,{recursive:true});
 const before=await p.evaluate(()=>[saves(),JSON.stringify(localStorage)]);
 let still=[];
 for(let k=0;k<80;k++){
   if(k===40){await pick(p,1);if(rev==='after')await tap(p,'.kh-rehearse button');still=[]}
   await step(p);
   await p.screenshot({path:path.join(folder,String(k).padStart(3,'0')+'.png')});
   if(rev==='after'){
     const data=await p.locator(field).evaluate(c=>c.toDataURL());
     still.push(data);
     if(k===39||k===79){
       if(calm)assert.equal(new Set(still).size,1);
       else assert.ok(new Set(still).size>=12);
       assert.equal(still[39],still[33]);
     }
   }
 }
 assert.deepEqual(await p.evaluate(()=>[saves(),JSON.stringify(localStorage)]),before);
 await p.close();
 execFileSync('ffmpeg',['-nostdin','-loglevel','error','-y','-framerate','20','-i',path.join(folder,'%03d.png'),'-frames:v','80','-c:v','libx264','-threads','2','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',path.join(proof,tag+'.mp4')]);
}
async function checks(b) {
 const p=await setup(b,base,false,true);
 await step(p,40);
 const atRest=await p.evaluate(()=>[pending(),saves(),JSON.stringify(localStorage)]);assert.equal(atRest[0],0);
 await snap(p,'larger');
 const term=async i=>p.evaluate(i=>document.querySelectorAll('.kh-over .kn-picker button')[i].click(),i);
 await term(2);console.log('term',await p.locator('.kh-over .kn-main').textContent());
 const show=async selector=>p.locator(selector).first().evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
 const draw=async()=>p.locator(field).evaluate(c=>c.toDataURL());
 await show('.kh-over .kn-picker');await snap(p,'terms');
 await show('.kh-oath');await snap(p,'oath');
 await pick(p,1);await step(p,40);await snap(p,'blocked');
 assert.ok(await p.locator('.kh-over .kn-main').getAttribute('aria-disabled'));
 await tap(p,'.kh-over .kn-main');
 await term(0);await show('.kh-over .kn-picker');await p.evaluate(()=>document.querySelector('.kh-knight').scrollTop-=18);await snap(p,'short');
 await tap(p,'.kh-rehearse button');
 const names=['Lovage','Wilkin','Yarrow','Borrin','Gosbert'];
 const rapid=await p.evaluate(names=>{
   const runs=[];
   for(let k=0;k<20;k++){
     const i=(k+2)%5;document.querySelectorAll('.kh-pick')[i].click();frame(50);
     const list=[...document.querySelectorAll('.kh-sitting > canvas')];
     if(list.length!==1||!list[0].getAttribute('aria-label').startsWith(names[i]+' on '))throw Error('stale candidate '+i);
     runs.push(pending());
   }
   return runs;
 },names);
 assert.ok(rapid.every(v=>v===atRest[0]+1),rapid.join());
 await step(p,40);
 assert.deepEqual(await p.evaluate(()=>[pending(),saves(),JSON.stringify(localStorage)]),atRest);
 await pick(p,2);await step(p,40);await snap(p,'squire');
 const signed=await draw();
 await tap(p,'.kh-rehearse button:last-child');assert.notEqual(await draw(),signed);
 await step(p,40);assert.equal(await draw(),signed);
 assert.deepEqual(await p.evaluate(()=>[pending(),saves(),JSON.stringify(localStorage)]),atRest);
 await show('.kh-knight [data-tone=bad]:last-of-type');await snap(p,'bed');
 await tap(p,'.kh-over .kn-main');
 await snap(p,'signed');
 assert.equal(await p.evaluate(()=>saves()),atRest[1]+1);
 assert.equal(await draw(),signed);
 console.log('After hire',await p.evaluate(()=>[document.querySelector('.kh-over .kn-status').textContent,document.querySelector('.kh-knight h2').textContent,saves()]));
 await show('.kh-promises button:nth-child(1)');await snap(p,'promise');
 await pick(p,0);await step(p,2);await tap(p,'.kh-over .kn-head button');await step(p,3);
 assert.equal(await p.locator(field).count(),0);
 assert.equal(await p.evaluate(()=>pending()),atRest[0]);
 await snap(p,'village');
 await p.close();
 const gallery=await b.newPage({viewport:{width:844,height:390}});
 await gallery.goto(base+'#recruitlab?view=gallery&seed=12');
 await gallery.waitForSelector('.rl-gallery');
 await gallery.evaluate(async()=>{await document.fonts.ready});
 await gallery.waitForTimeout(900);await snap(gallery,'gallery');await gallery.close();
}
(async()=>{
 const b=await chromium.launch();
 fs.mkdirSync(proof,{recursive:true});
 try{for(const calm of [false,true])await clip(b,calm);if(rev==='after')await checks(b)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)})
