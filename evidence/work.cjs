// From each checkout with Vite running, node PATH/capture.cjs before 54203 or ... after 54203
const {chromium}=require(process.cwd()+'/node_modules/playwright-core'),fs=require('node:fs'),cp=require('node:child_process');
const [name='before',port='54203']=process.argv.slice(2),dir=__dirname+'/'+name;
const host='http://127.0.0.1:'+port,sites=['archeryButts','smithy','stables','sparringRing'];
(async()=>{const b=await chromium.launch(),errors=[];fs.mkdirSync(dir,{recursive:true});
async function world(week,hour,still,seed=1,town='full',folk='hired'){
const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:still?'reduce':'no-preference'});
p.on('pageerror',err=>{console.error(err);errors.push(String(err))});
await p.addInitScript(()=>{let q=[];window.requestAnimationFrame=fn=>q.push(fn);window.boot=()=>q.splice(0).forEach(fn=>fn(0))});
await p.route('**/src/labs/knights/villageView.ts*',async r=>{const response=await r.fetch(),text=await response.text();await r.fulfill({response,body:text.replace('this.stage = new VillageStage','window.vm=this; window.sim=advance; window.fresh=startTown; this.stage = new VillageStage')})});
await p.goto(host+'/#knightslab?view=village&town='+town+'&folk='+folk+'&week='+week+'&hour='+hour+'&seed='+seed);
await p.waitForFunction(()=>window.vm,undefined,{polling:50,timeout:14000});
await p.evaluate(async()=>{await document.fonts.ready;boot();vm.resize(1);vm.home();window.step=t=>vm.frame(t);
for(let i=0;i<100;i++)step(0);});
return p;
}
try{
const routes=[['stables',4,2400,2],['smithy',4,4600,2],['sparringRing',6,11600,2],['archeryButts',3,12500,2],['solo',1,17500,1]];
const inspect=name.startsWith('inspect'),summary=[];
async function record(label,rate,weeks,still=false){
const folder=dir+'/'+label;fs.mkdirSync(folder,{recursive:true});let n=0;
for(const [j,[site,seed,start,count]] of routes.entries()){
const week=weeks[j],id=site==='solo'?'sparringRing':site,hour=week===12?'night':'day';
const p=await world(week,hour,still,seed);
const info=await p.evaluate(({start,rate,id,still})=>{
const stage=vm.stage,lot=vm.v.buildings.find(b=>b.id===id);
if(still&&vm.pace!==0)throw Error('Expected paused start');
window.speed=n=>document.querySelector('.kv-speeds [aria-label="'+(n?n+' times speed':'Pause')+'"]').click();
speed(1);if(vm.ms!==0)throw Error('clock '+vm.ms);
for(let left=start;left>0;left-=100)step(Math.min(left,100));
stage.glide=null;stage.at=stage.clamped(stage.middleOf(lot));
speed(0);const t=vm.ms;step(100);if(vm.ms!==t)throw Error('pause');
if(!still)stage.zoom(1);
for(let i=0;i<12;i++)step(0);
speed(rate);
const actors=stage.cast.actors.filter(a=>a.at===lot.uid);
return {id,seed:vm.seed,week:vm.week,start,rate,still,actors:actors.map(a=>[a.id,a.spot,a.state,a.asleep])};
},{start,rate,id,still});
console.log(label,JSON.stringify(info));summary.push(info);
if(info.actors.length<count)throw Error('no visitor');
const length=inspect?10:still?18:rate===3?24:58;
for(let frame=0;frame<length;frame++){
 await p.screenshot({path:folder+'/'+String(n++).padStart(4,'0')+'.png',timeout:10000});
 await p.evaluate(dt=>step(dt),inspect?225:50);
}
const end=await p.evaluate(()=>{
const check=fresh(vm.town,vm.seed,vm.folk);sim(check,vm.ms/100);
if(JSON.stringify(check)!==JSON.stringify(vm.v))throw Error('simulation changed');
return {tick:vm.ms/100,state:vm.v};
});
fs.writeFileSync(folder+'/'+site+'.json',JSON.stringify(end));
await p.close();
}
if(!inspect)cp.execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','20','-i',folder+'/%04d.png','-pix_fmt','yuv420p','-crf','14','-threads','2',dir+'/'+label+'.mp4']);
}
await record('activities',1,[5,5,5,5,12]);
if(!inspect){await record('fast',3,[1,8,12,5,5]);await record('reduced',1,[12,5,1,8,5],true);}
if(errors.length)throw Error(errors.join(','));
fs.writeFileSync(dir+'/summary.json',JSON.stringify(summary,null,2));
}finally{await b.close()}
})()
