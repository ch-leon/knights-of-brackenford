// Run from the target checkout with Vite serving on localhost. Uses disposable contexts only.
// GitHub Actions: BROWSERS=chromium,webkit node /path/to/recruit.cjs trimmed 54203
// Install the matching Playwright browsers first. Set CHARGE_ONLY=1 for the separate first-pass frames.
// fnm exec --using 22 node ../Brackenford-evidence/220/recruit.cjs combined 54201
const {execFileSync}=require('node:child_process'), assert=require('node:assert/strict'), os=require('node:os'), fs=require('node:fs'), path=require('node:path');
const pw=require(process.cwd()+'/node_modules/playwright-core'), label=process.argv[2],port=Number(process.argv[3]);
if(!label||!port) throw Error('usage: node recruit.cjs LABEL PORT');
const url='http://127.0.0.1:'+port+'/#house', viewport={width:844,height:390};
const text=(...args)=>{try{return execFileSync(args[0],args.slice(1),{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()}catch{return ''}};
const host={rev:text('git','rev-parse','HEAD'),changes:text('git','status','--porcelain','--untracked-files=no'),system:os.type()+' '+os.release(),macOS:process.platform==='darwin'?text('sw_vers','-productVersion'):undefined,model:process.platform==='darwin'?text('sysctl','-n','hw.model'):os.arch(),cpu:os.cpus()[0]?.model,viewport,dpr:1};
const name='Mabel';
async function run(kind,browser){
 const charge=process.env.CHARGE_ONLY==='1',dir=path.join(__dirname,label,(charge?'charge-':'recruit-')+kind);
 fs.mkdirSync(dir,{recursive:true});
 const p=await browser.newPage({viewport,deviceScaleFactor:1,reducedMotion:'no-preference'});
 p.setDefaultTimeout(process.env.CI?30000:12000);
 const report={...host,kind,browser:browser.version(),url,method:'Playwright screen captures with ordinary browser clock. Disposable week 10 house, tips pre-heard, muted, regular text.',errors:[],shots:[],passes:[]};
 p.on('pageerror',e=>report.errors.push(e.message));
 // Vite can stamp an already running server's imports. Observe the exact stage loaded by the UI.
 let stageModule;
 p.on('request',req=>{if(new URL(req.url()).pathname==='/src/labs/knights/villageStage.ts')stageModule=req.url()});
 const shot=async id=>{if(charge&&!id.startsWith('11-')&&id!=='failure')return;console.log(kind,id);await p.screenshot({path:path.join(dir,id+'.png')});report.shots.push(id)};
 const wait=ms=>p.waitForTimeout(ms);
 const see=selector=>p.locator(selector).first().waitFor({state:'visible'});
 let last=0;
 const tap=async(selector,re)=>{
   const b=(re?p.locator(selector).filter({hasText:re}):p.locator(selector)).first();
   await b.waitFor({state:'visible'});
   assert.notEqual(await b.getAttribute('aria-disabled'),'true','Blocked '+await b.textContent());
   await wait(Math.max(0,440-(Date.now()-last)));await b.click();last=Date.now();
 };
 const go=async re=>tap('button:visible',re);
 const snapshot=async()=>p.evaluate(async name=>{
   const {CHECKS}=await import('/src/knights/game/index.ts'),{decodeSave}=await import('/src/knights/save/envelope.ts');
   const data=['a','b'].map(copy=>localStorage.getItem('brackenford-save-1-'+copy)).filter(Boolean).map(t=>decodeSave(t,CHECKS)).filter(x=>x.status==='ok').map(x=>x.saved).sort((a,b)=>b.revision-a.revision)[0];
   const {house,hiring,competitions:c}=data.sections;
   const k=house.knights.find(k=>k.name===name),entry=c.running||c.ridden.find(r=>r.offer.id==='s1-w10-goose');
   return {revision:data.revision,season:house.season,week:house.week,crowns:house.crowns,renown:house.renown,beds:house.knights.length,
     stillForHire:hiring.candidates.some(c=>c.recruit.name===name),knight:k&&{id:k.id,name:k.name,title:k.title,order:k.order,look:k.look,mount:k.mount,traits:k.traits,record:k.record,xp:k.xp,stats:k.stats},
     entry:entry&&{id:entry.offer.id,mine:entry.mine,kit:entry.entrants.find(e=>e.id===k?.id)?.kit},result:c.finished.filter(o=>o.id==='s1-w10-goose')};
 },name);
 try {
   await p.goto(url);await see('.kh-title');
   report.recruit=await p.evaluate(async name=>{
     const {newGame,nextWeek,saveOf,CHECKS,LINES}=await import('/src/knights/game/index.ts');
     const {HouseSaves}=await import('/src/knights/save/index.ts');
     let g=newGame({seed:12,name:'House Finch',colours:'lastlight-teal'},{pattern:'halves',badge:'goose',motto:'Mostly Upright'});
     for(let w=1;w<10;w++)g=nextWeek(g);
     g.house.crowns=1500;g.steward.said=Object.keys(LINES);
     const r=g.hiring.candidates.find(c=>c.recruit.name===name).recruit;
     const s=await new HouseSaves({checks:CHECKS}).start(1,saveOf(g));if(!s.ok)throw Error(s.message);s.house.close();
     localStorage.setItem('brackenford-settings',JSON.stringify({muted:true,textSize:'normal'}));
     return {id:r.id,name:r.name,title:r.title,fee:r.fee,order:r.order,look:r.look,traits:r.traits,mount:r.mount};
   },name);
   await p.reload();await see('.kh-title');
   // Observe the current actor positions to find the same knight on the moving village canvas.
   assert.ok(stageModule,'No village stage module loaded');
   await p.evaluate(async moduleUrl=>{
     const {VillageStage}=await import(moduleUrl),{gridToScreen}=await import('/src/world/iso.ts');
     const draw=VillageStage.prototype.draw;
     VillageStage.prototype.draw=function(...args){const value=draw.apply(this,args);window.town=this;return value};
     window.actorAt=id=>{
       const s=window.town,a=s?.cast.actors.find(a=>a.id===id);
       if(!a||a.indoors)return null;
       const pt=gridToScreen(a.gx,a.gy),o=s.corner(),rect=s.canvas.getBoundingClientRect(),zoom=s.fit.zoom/s.box.dpr;
       const x=(pt.x-o.x)*zoom+rect.left,y=(pt.y-12-o.y)*zoom+rect.top;
       if(x<8||y<8||x>innerWidth-8||y>innerHeight-8||document.elementFromPoint(x,y)!==s.canvas)return null;
       return {x,y,id};
     };
   },stageModule);
   await go(/^Carry on/);await see('.kh-village');await wait(380);
   await shot('01-town');await go(/^Knights$/);await go(/^Hire a knight/);
   await see('[aria-label="Knights for hire"] .kh-pick');
   await tap('.kh-over .kh-pick',/^Mabel/);await wait(660);
   report.before=await snapshot();await shot('02-candidate');
   report.preview=!!(await p.locator('.kh-rehearse').count());
   if(report.preview){await tap('.kh-rehearse button',/^Mount$/);await wait(1700);await shot('03-mounted')}
   await tap('.kh-over .kn-main',/^Take on Mabel/);await see('.kh-knight h2');
   report.signed=await snapshot();const r=report.recruit,k=report.signed.knight;
   assert.ok(k);for(const key of ['id','title','order','look','traits','mount'])assert.deepEqual(k[key],r[key]);
   assert.equal(report.before.crowns-report.signed.crowns,r.fee);assert.equal(report.signed.stillForHire,false);
   await shot('04-signed');await tap('.kh-over .kn-head button');
   await p.locator('.kh-over .kn-screen').waitFor({state:'detached'});
   for(let i=0;i<45;i++){
     const at=await p.evaluate(id=>actorAt(id),r.id);
     if(at){
       await p.mouse.click(at.x,at.y);await wait(175);
       if(await p.locator('.kh-panel').isVisible()&&(await p.locator('.kh-panel h2').first().textContent())===name){report.town=at;await shot('05-town-recruit');break}
       if(await p.locator('.kh-panel').isVisible())await tap('.kh-panel header button');
     }
     await wait(125)
   }
   if(await p.locator('.kh-panel').isVisible())await tap('.kh-panel header button');
   if(!report.town){console.log('Actor not found');await shot('05-town-miss')}
   await go(/^Calendar$/);await see('.kh-offer');
   await p.locator('.kh-offer').filter({hasText:'Trial by Joust'}).first().locator('button').click();
   await see('.kh-over .kh-picks');
   await tap('.kh-over .kh-pick',/Mabel/);
   assert.equal(await p.locator('.kh-over .kh-pick').filter({hasText:'Mabel'}).first().getAttribute('aria-pressed'),'true');
   await wait(480);await shot('06-entry');await go(/^Get ready/);
   await see('.kh-mounted');assert.match(await p.locator('.kh-mounted').first().getAttribute('aria-label'),/Mabel/);
   await tap('[data-place=horse]');await shot('07-horses');await tap('.kh-choice',/Bramble/);
   report.loadout=await p.locator('.kh-slots-worn').textContent();assert.match(report.loadout,/Bramble/);
   await shot('08-equipped');await tap('.kh-over .kn-main',/^Ride/);
   await see('.kh-homecoming');await wait(680);await shot('09-ride-out');
   await p.locator('.jl,.kh-over .kn-screen .kn-main').first().waitFor({state:'visible',timeout:15000});
   if(!await p.locator('.jl').count())await tap('.kh-over .kn-main',/^Ride/);
   await see('[data-call=high]');await wait(480);await shot('10-lists');
   report.running=await snapshot();assert.deepEqual(report.running.entry.mine,[r.id]);
   assert.equal(await p.locator('.jl-left .jl-name').textContent(),r.name);
   for(let pass=1;pass<=8;pass++){
     await tap('[data-call=high]');
     if(charge){
       report.elapsedMs={};
       for(const t of [600,1050,2700]){
         await wait(Math.max(0,t-(Date.now()-last)));
         report.elapsedMs[t]=Date.now()-last;
         await shot('11-'+t);
       }
       assert.deepEqual(report.errors,[]);assert.ok(report.town);return;
     }
     if(pass===1){await wait(1040);await shot('11-charge')}
     await see('.jl-after');await wait(480);await shot('12-verdict-'+pass);
     const call=await p.locator('.jl-caller').textContent();
     report.passes.push({pass,call,score:await p.locator('.jl-score').allTextContents()});
     if(await p.locator('.jl-after button:visible').filter({hasText:'Carry on'}).count()){await tap('.jl-after button:visible',/^Carry on/);break}
     await tap('.jl-after .jl-go:visible');await see('[data-call=high]');
   }
   await see('.kh-result');report.paid=await snapshot();assert.equal(report.paid.result.length,1);
   const settled=report.paid.result[0];assert.equal(settled.finishes[0].knightId,r.id);
   assert.equal(report.paid.crowns-report.running.crowns,settled.crowns);
   await p.waitForFunction(n=>document.querySelector('.kh-crowns .kh-pile + span')?.textContent===String(n),settled.crowns);
   await shot('13-prizes');
   await go(/^Home$/);await see('.kh-homecoming');
   report.homecoming=await p.locator('.kh-homecoming p').textContent();assert.match(report.homecoming,/Mabel/);
   // Follow the actual mud-covered walker. A fixed delay can show an empty road if the phone has panned.
   await p.evaluate(async id=>{
     const {TOWN}=await import('/src/art/knights/village/layout.ts');
     const stage=window.town,drawParty=stage.company;
     stage.company=function(...args){
       const party=drawParty.apply(this,args),walker=party.away.has(id)&&party.critters.find(c=>c.shadow===7);
       if(walker)window.returnAt={id,gx:walker.gx-TOWN.gx,gy:walker.gy-TOWN.gy};
       return party;
     };
   },r.id);
   report.returnAt=[];
   for(const [frame,gy] of [['14-return',9.6],['15-return',6.6]]){
     await p.waitForFunction(y=>window.returnAt?.gy<=y,gy,{timeout:18000});
     report.returnAt.push(await p.evaluate(()=>window.returnAt));await shot(frame);
   }
   await p.locator('.kh-homecoming').waitFor({state:'hidden'});
   await p.reload();await go(/^Carry on/);await see('.kh-village');await go(/^Knights$/);
   await tap('.kh-over .kh-pick',/Mabel/);await p.locator('.kh-knight h2').scrollIntoViewIfNeeded();await shot('16-reloaded');
   report.reload=await snapshot();assert.equal(report.reload.knight.id,r.id);assert.deepEqual(report.reload.result,report.paid.result);
   assert.deepEqual(report.reload.knight.record,report.paid.knight.record);assert.equal(report.reload.beds,report.signed.beds);
   assert.ok(report.town,'Missing playable knight in town');assert.deepEqual(report.reload.knight,report.paid.knight);assert.deepEqual(report.errors,[]);console.log(kind,report.homecoming,report.passes,report.paid.result);
 }catch(e){report.failure=e.message;console.error(e);await shot('failure');console.error((await p.locator('body').innerText()).slice(-550));process.exitCode=1}
 finally{fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2));await p.close()}
}
(async()=>{for(const kind of (process.env.BROWSERS||(process.env.CI?'chromium':'chrome,webkit')).split(',')){
 assert.ok(['chrome','chromium','webkit'].includes(kind),'Unknown browser '+kind);
 const b=kind==='chrome'?await pw.chromium.launch({channel:'chrome'}):await pw[kind].launch();
 try{await run(kind,b)}finally{await b.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
