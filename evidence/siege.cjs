// From the checkout under test, with Vite running: node ../Brackenford-evidence/216/capture.cjs before 54216
const fs=require('node:fs'),cp=require('node:child_process'), {chromium,webkit}=require(process.cwd()+'/node_modules/playwright-core');
const [label='before',port=54216,engine='chromium']=process.argv.slice(2), dir=__dirname+'/siege-'+label;
const cases=[
 ['mixed','rrbaf',12,'',false],
 ['all-ram','rrrrr',12,'heave',false],
 ['climb','bbfff',12,'',false],
 ['duck','rrbaf',12,'duck',false],
 ['reduced','rrbaf',12,'',true],
 ['no-ram','aaaaa',12,'',false],
];
(async()=>{const b=await(engine==='webkit'?webkit:chromium).launch();fs.mkdirSync(dir,{recursive:true});
try{for(const [id,jobs,seed,shout,still] of cases){
const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:still?'reduce':'no-preference'}),errors=[];
p.on('pageerror',e=>(errors.push(e.toString()),console.log(e.toString())));
await p.addInitScript(()=>{
 let queue=[],time=0;
 window.requestAnimationFrame=fn=>queue.push(fn);window.advance=(dt)=>{time+=dt;queue.splice(0).forEach(f=>f(time))};
});
const hash='#siegelab?jobs='+jobs+'&seed='+seed;
await p.route('**/src/knights/siege/screen/scene.ts*',async route=>{
 const response=await route.fetch(),js=await response.text();
 await route.fulfill({response,body:js.replace('this.film = filmFor','window.current=this; this.film = filmFor')});
});
await p.goto('http://127.0.0.1:'+port+'/'+hash);
await p.locator('.sg').waitFor({state:'attached',timeout:12000});
await p.evaluate(async (shout)=>{
await document.fonts.ready;window.advance(0); const button=t=>Array.from(document.querySelectorAll('button')).find(e=>e.textContent===t);
window.tap=button;
button('Sound the horn').click(); window.advance(0);
if(!window.current)throw Error('No live scene');
if(shout)document.querySelector('[data-shout="'+shout+'"]').click();
button('Pause').click();let t=window.current.t;window.advance(100);if(window.current.t!==t)throw Error('pause');
button('Play').click();
},shout);
let frames=0,beats=[];
const target=dir+'/'+id;fs.mkdirSync(target,{recursive:true});
let end;
for(let i=0;i<1500;i++){
 const info=await p.evaluate(()=>{
 const sc=window.current,f=sc.film;const pick={n:f.beat.number,t:sc.t,broke:f.beat.broke,shove:f.beat.blows.some(q=>q.kind==='shove'),climb:f.beat.moves.some(q=>q.from==='ladder'&&q.to==='yard')&&f.before.gate<1};
 if(sc.done&&f.after.verdict)return {...pick,end:f.after};
 return pick;
 });
 if(info.end){end=info.end;break;}
 const rec=engine==='chromium'&&((id==='mixed'&&(info.n===1||info.n===2||info.broke))||(id==='all-ram'&&(info.n===2||info.broke))||(id==='duck'||id==='reduced')&&info.n===2||id==='climb'&&(info.n===2||info.n===3));
 if(rec &&info.t%50===0){await p.screenshot({path:target+'/'+String(frames++).padStart(4,'0')+'.png',timeout:5000});beats.push(info);}
 await p.evaluate(()=>window.advance(50));
}
if(!end||errors.length)throw Error(id+' '+errors.join(','));
fs.writeFileSync(target+'.json',JSON.stringify({hash,shout,still,end},null,2));fs.writeFileSync(target+'/samples.json',JSON.stringify(beats));
console.log(id,frames,end.verdict.by,end.beats.map(b=>b.number+(b.broke?'G':'')+(b.blows.some(q=>q.kind==='shove')?'S':'')+(b.moves.some(q=>q.from==='ladder'&&q.to==='yard')?'C':'')+(b.slips.length?'X':'')).join(' '));
await p.close();
if(frames)cp.execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','20','-i',target+'/%04d.png','-pix_fmt','yuv420p','-crf','14','-threads','2',target+'.mp4']);
}}finally{await b.close();}})();
