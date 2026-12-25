// Use from each checkout, with its Vite already serving. No game files changed.
// fnm exec --using 22 node ../Brackenford-evidence/220/joust.cjs baseline 54220
// fnm exec --using 22 node ../Brackenford-evidence/220/joust.cjs combined 54201
const fs=require('node:fs'), path=require('node:path'), os=require('node:os'), {execFileSync}=require('node:child_process');
const pw=require(process.cwd()+'/node_modules/playwright-core');
const label=process.argv[2],port=Number(process.argv[3]);if(!label||!port)throw Error('usage: node joust.cjs LABEL PORT');
// Vite can append a hot-reload timestamp to the scene import after a merge.
const sceneURL=execFileSync('curl',['-fsS','http://127.0.0.1:'+port+'/src/knights/joust/screen.ts'],{encoding:'utf8'}).match(/from ["'](\/src\/knights\/joust\/scene\.ts[^"']*)["']/)[1];
const root=path.join(__dirname,label), viewport={width:844,height:390};
fs.mkdirSync(root,{recursive:true});
const cmd=(...args)=>{try{return execFileSync(args[0],args.slice(1),{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()}catch{return ''}};
const host={rev:cmd('git','rev-parse','HEAD'),changes:cmd('git','status','--porcelain','--untracked-files=no'),system:os.type()+' '+os.release(),macOS:cmd('sw_vers','-productVersion'),model:cmd('sysctl','-n','hw.model'),cpu:os.cpus()[0].model,viewport,dpr:1};
const cases=[
 ['tiltyard','torra','bram',2,'quarterday','unhorse','right'],
 ['midnight','iri','aldous',2,'stranger','unhorse','right'],
 ['bridge','iri','aldous',15,'bridge','unhorse','left'],
 ['grand','torra','bram',1,'grand','shatter',null],
 ['pigfair','torra','bram',67,'pigfair','miss',null]
].map(([id,left,right,seed,field,result,fallen])=>({id,result,fallen,url:'http://127.0.0.1:'+port+'/#joustlab?left='+left+'&right='+right+'&seed='+seed+(field==='quarterday'?'':'&field='+field)}));
function stats(samples){
 const sorted=[...samples].sort((a,b)=>a-b);
 const pct=p=>+sorted[Math.ceil(samples.length*p)-1].toFixed(2);
 return {n:samples.length,median:pct(.5),p95:pct(.95),max:pct(1),over33:sorted.filter(x=>x>33.5).length,over50:sorted.filter(x=>x>50.1).length};
}
async function load(p,c){
 const start=performance.now();
 await p.goto(c.url,{waitUntil:'domcontentloaded'});
 await p.waitForSelector('[data-call=high]');
 const ready=performance.now()-start;
 await p.evaluate(async(sceneURL)=>{
  // Observe only, reading the active instance after a normal render.
  const {JoustScene}=await import(sceneURL);
  const draw=JoustScene.prototype.draw;
  JoustScene.prototype.draw=function(...args){const value=draw.apply(this,args);window.joustScene=this;return value};
  for(let i=0;i<12&&!window.joustScene;i++)await new Promise(r=>requestAnimationFrame(r));
  if(!window.joustScene)throw Error('Missing scene');
 },sceneURL);
 return +ready.toFixed(1);
}
async function timed(p,replay){
 const pass=await p.evaluate(async(replay)=>{
  const scene=window.joustScene,old=scene.time,raf=()=>new Promise(r=>requestAnimationFrame(r));
  const cache=()=>{
    const kept=scene.view.frames.kept, keys=[...kept.keys()], yard=scene.view.yard.kept;
    const shade=scene.view.shadows;
    const shadows=shade?[...kept.values()].map(art=>shade.get(art)).filter(Boolean):[];
    return {shadows:shadows.length,shadowBytes:shadows.reduce((a,b)=>a+b.width*b.height*4,0),sprites:kept.size,limit:scene.view.frames.limit,scenery:yard.size,
      fall:keys.filter(k=>k.startsWith('fall-')).length,helmets:keys.filter(k=>k.startsWith('helmet-')).length,
      bytes:[...kept.values()].reduce((a,b)=>a+b.width*b.height*4,0)};
  };
  const button=replay?[...document.querySelectorAll('button')].find(b=>b.innerText.trim()==='Replay'&&b.getClientRects().length):document.querySelector('[data-call=high]');
  if(!button)throw Error('Missing '+(replay?'Replay':'Aim high')+' at '+old);
  const initial=cache(),start=performance.now();button.click();
  let now=await raf();
  while(!scene.film||(replay&&scene.time>=old)){
   if(performance.now()-start>3000)throw Error('Failed to start replay');
   now=await raf();
  }
  const first=Math.max(0,performance.now()-start),frames=[],times=[];
  while(scene.time<scene.film.length){
   const next=await raf();
   frames.push(+(next-now).toFixed(3));times.push(+scene.time.toFixed(1));now=next;
   if(performance.now()-start>20000)throw Error('Stalled film');
  }
  const {pass,length,contact,stop}=scene.film;
  return {replay,first:+first.toFixed(2),initial,end:cache(),length,contact,stop,
    result:pass.outcome,fallen:pass.fallen,score:[...document.querySelectorAll('.jl-score')].map(el=>el.textContent).join('-'),
    hud:document.querySelector('.jl-top').getBoundingClientRect().toJSON(),
    intervals:frames,filmTimes:times};
 },replay);
 const st=stats(pass.intervals);
 pass.stats={...st,stallAtFilmMs:pass.filmTimes[pass.intervals.indexOf(Math.max(...pass.intervals))]};
 return pass;
}
async function timing(browser,kind,c){
 const page=await browser.newPage({viewport,deviceScaleFactor:1,reducedMotion:'no-preference'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  const ready=await load(page,c);
  const out={...host,kind,browser:browser.version(),...c,ready,start:new Date().toISOString(),passes:[],errors};
  const count=c.id==='tiltyard'?Number(process.env.COUNT||20):1;
  for(let i=0;i<=count;i++){
   const pass=await timed(page,i);
   if(pass.result!==c.result||pass.fallen!==c.fallen||i&&pass.score!==out.passes[0].score||errors.length)throw Error(JSON.stringify({errors,result:pass.result,fallen:pass.fallen,score:pass.score}));
   out.passes.push(pass);
   if(i)out.warm=stats(out.passes.slice(1).flatMap(x=>x.intervals));
   fs.writeFileSync(path.join(root,kind+'-'+c.id+'.json'),JSON.stringify(out));
   console.log(kind,c.id,i,pass.score,JSON.stringify(pass.stats),'cached',pass.end.sprites,pass.end.scenery);
  }
 }finally{await page.close()}
}
// A separate screenshot run with a Playwright clock. Never time these frames.
async function visuals(browser,kind,c,calm=false){
 const dir=path.join(root,'hud',kind);fs.mkdirSync(dir,{recursive:true});
 const p=await browser.newPage({viewport,deviceScaleFactor:1,reducedMotion:calm?'reduce':'no-preference'});
 try{
  p.on('pageerror',e=>console.error('visual error',e.message));
  const epoch=Date.UTC(2026,11,25,12);
  await p.clock.install({time:epoch});
  await p.clock.pauseAt(epoch+30000);
  await p.goto(c.url,{waitUntil:'load'});
  await p.waitForSelector('[data-call=high]',{state:'attached',timeout:15000});
  await p.evaluate(async(sceneURL)=>{
   const {JoustScene}=await import(sceneURL);
   const draw=JoustScene.prototype.draw;
   JoustScene.prototype.draw=function(...args){const value=draw.apply(this,args);window.joustScene=this;return value};
  },sceneURL);
  await p.clock.runFor(320);
  await p.evaluate(()=>document.querySelector('[data-call=high]').click());
  const id=c.id+(calm?'-calm':'');
  const marks={horse:600,exchange:1050,contact:2700,...(c.fallen?{peak:calm?2847:3327,landing:calm?3340:4560,rest:calm?4750:6280}:{outcome:3100})};
  let prev=0;const frames=[];
  for(const [key,ms] of Object.entries(marks)){
   const target=Math.ceil(ms/16)*16;
   // Keep real browser work in small batches while advancing the same 16 ms clock.
   while(prev<target){
    const dt=Math.min(target-prev,160);
    await p.clock.runFor(dt);prev+=dt;
    if(kind==='webkit')await p.waitForTimeout(30);
   }
   const mark=await p.evaluate(()=>{
    const scene=window.joustScene,pass=scene.film.pass;
    return {time:scene.time,view:scene.looking,fallen:pass.fallen,result:pass.outcome,score:[...document.querySelectorAll('.jl-score')].map(el=>el.textContent).join('-'),header:document.querySelector('.jl-top').getBoundingClientRect().toJSON(),foot:document.querySelector('.jl-foot').getBoundingClientRect().toJSON()};
   });
   if(mark.fallen!==c.fallen||mark.result!==c.result||Math.abs(mark.time-ms)>16.1)throw Error('Unexpected visual frame '+id+' '+key+' '+JSON.stringify(mark));
   await p.screenshot({path:path.join(dir,id+'-'+key+'.png')});
   frames.push({key,ms,...mark});
  }
  console.log('HUD',kind,id,frames.map(f=>f.time));
  fs.writeFileSync(path.join(dir,id+'.json'),JSON.stringify({...host,...c,browser:browser.version(),kind,calm,frames},null,2));
 }finally{await p.close()}
}

(async()=>{
 for(const kind of (process.env.BROWSERS||'chrome,webkit').split(',')){
  const browser=await (kind==='chrome'?pw.chromium.launch({channel:'chrome'}):pw.webkit.launch());
  try{
   for(const c of cases){
    if(process.env.ONLY&&process.env.ONLY!==c.id)continue;
    if(process.env.VISUAL){
      await visuals(browser,kind,c);
      if(c.id==='tiltyard'||c.id==='bridge')await visuals(browser,kind,c,true);
      continue;
    }
    if(process.env.RESUME&&fs.existsSync(path.join(root,kind+'-'+c.id+'.json'))&&JSON.parse(fs.readFileSync(path.join(root,kind+'-'+c.id+'.json'))).passes.length===(c.id==='tiltyard'?21:2))continue;
    await timing(browser,kind,c);
   }
  }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
