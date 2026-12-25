// From each checkout, with Vite running, PORT=54203 node /path/to/capture.cjs before /output/dir
// Then repeat with after in the second checkout. ffmpeg is required on PATH.
const {chromium}=require(process.cwd()+'/node_modules/playwright-core');
const fs=require('node:fs'), path=require('node:path'), {execFileSync}=require('node:child_process');
const stage=process.argv[2]||'after', out=path.resolve(process.argv[3]||__dirname), port=process.env.PORT||54203;
const dir=path.join(out,stage), tmp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'fall-208-'));
fs.mkdirSync(dir,{recursive:true});
const ff=(dest,...args)=>execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args,'-pix_fmt','yuv420p','-c:v','libx264','-crf','17','-movflags','+faststart',dest]);
const shots=[
 ['bram',2,'torra','bram','quarterday','right',1],
 ['water-left',15,'iri','aldous','bridge','left',1],
 ['calm',2,'torra','bram','quarterday','right',1,true],
 ['water-right',2,'iri','aldous','bridge','right',2],
 ['flour',2,'iri','aldous','stranger','right',0],
 ['hood',2,'torra','cael','quarterday','right',0],
 ['recruit',2,'torra','r1z-solid-Archer','quarterday','right',0],
 ['grand',1,'torra','bram','grand',null,0],
 ['pigfair',67,'torra','bram','pigfair',null,0],
 ['side',2,'torra','bram','quarterday','right',0,false,'side']
];
(async()=>{let seq=0;const browser=await chromium.launch();
const meta={browser:browser.version(),revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),shots:[]};
try{
for(const [key,seed,left,right,field,expected,movie,calm=false,view='iso'] of shots){
 if(process.env.ONLY&&process.env.ONLY!==key)continue;
 const speed=movie||1, hash='#joustlab?left='+left+'&right='+right+'&seed='+seed+'&field='+field+'&view='+view+'&speed='+speed;
 const p=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,reducedMotion:calm?'reduce':'no-preference'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:'+port+'/'+hash);await p.click('[data-call=high]');
 const info=await p.evaluate(()=>{const f=document.querySelector('.jl').film;f.seek(0);const {pass,stop,contact,length}=f.script;return {header:document.querySelector('.jl-top').getBoundingClientRect().toJSON(),outcome:pass.outcome,fall:pass.fallen,stop,contact,length,land:f.landing,match:JSON.stringify(f.match())}});
 const {stop,contact,land,match,length}=info;
 if(info.fall!==expected||expected&&land!==(calm?3340:4560))throw Error(key+' '+JSON.stringify(info));
 fs.writeFileSync(path.join(dir,key+'.json'),match);delete info.match;
 const labels={horse:600,exchange:1050,impact:contact,release:contact+stop+1};
 const start=contact+stop;
 if(land)Object.assign(labels,{peak:Math.round(start+(land-start)*33/144),turn:Math.round((start+land)/2),reach:land-(calm?60:160),last:land-1,land,bounce:land+(calm?100:235),stars:land+(calm?250:510),rest:land+(calm?1350:1720)});
 else labels.standing=length;
 const times=new Set(Object.values(labels));
 const end=calm?4800:6400;
 if(movie)for(let t=2600;t<end;t+=40*speed)times.add(t);
 for(const t of [...times].sort((a,b)=>a-b)){
  await p.evaluate(t=>document.querySelector('.jl').film.seek(t),t);
  const png=await p.screenshot({animations:'disabled'});
  for(const [name,v] of Object.entries(labels))if(v===t)fs.writeFileSync(path.join(dir,key+'-'+name+'.png'),png);
  if(movie&&t>=2600&&t<end&&(t-2600)%(40*speed)===0)fs.writeFileSync(path.join(tmp,'f'+String(seq++).padStart(5,'0')+'.png'),png);
 }
 if(errors.length)throw Error(errors.join('\n'));
 const record={key,hash,calm,labels,...info};
 meta.shots.push(record);console.log(key,info.outcome,info.fall,land,hash);
 await p.close();
}
}finally{await browser.close()}
fs.writeFileSync(path.join(dir,'meta.json'),JSON.stringify(meta,null,2));
if(seq)ff(path.join(out,stage+'.mp4'),'-framerate','25','-i',path.join(tmp,'f%05d.png'));
fs.rmSync(tmp,{recursive:true,force:true});
if(stage==='after'&&!process.env.ONLY&&fs.existsSync(path.join(out,'before.mp4'))){
 for(const [key] of shots)if(!fs.readFileSync(path.join(dir,key+'.json')).equals(fs.readFileSync(path.join(out,'before',key+'.json'))))throw Error('Match changed: '+key);
 ff(path.join(out,'comparison.mp4'),'-i',path.join(out,'before.mp4'),'-i',path.join(out,'after.mp4'),'-filter_complex','[0:v][1:v]vstack=inputs=2');
}
})().catch(e=>{console.error(e);process.exitCode=1});
