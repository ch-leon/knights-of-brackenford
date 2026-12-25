const {chromium}=require(process.cwd()+'/node_modules/playwright-core');
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
const stage=process.argv[2],out=process.argv[3]||'proof',port=process.env.PORT||54203;
const dir=out+'/'+stage;
fs.mkdirSync(dir,{recursive:true});
(async()=>{
const browser=await chromium.launch();
try{
const fields=['quarterday','grand','stranger','pigfair','bridge','ogre','goose','garden','neighbours','novices','heavies','grudge','banners','cheese'];
for(const calm of [false,true]){
 const meta={},folder=dir+(calm?'-calm':'')+'-frames';fs.mkdirSync(folder,{recursive:true});let n=0;
 for(const field of fields.slice(0,calm?3:fields.length)){
  const p=await browser.newPage({viewport:{width:844,height:390},reducedMotion:calm?'reduce':'no-preference'});
  const err=[];p.on('pageerror',e=>err.push(e.message));
  const pair=field==='stranger'||field==='bridge'?'iri&right=aldous':'torra&right=bram';
  const seed=({grand:1,pigfair:67,bridge:15})[field]||2;
  const hash='#joustlab?left='+pair+'&seed='+seed+'&field='+field;
  await p.goto('http://127.0.0.1:'+port+'/'+hash);await p.click('[data-call=high]');
  const info=await p.evaluate(()=>{const f=document.querySelector('.jl').film;f.seek(0);return {match:f.match(),landing:f.landing,result:f.script.pass.outcome}});
  console.log(field,calm,info.result,info.landing);meta[field]={hash,...info};
  const ranges=calm?[[2600,4000]]:({quarterday:[[350,1300],[4350,5900]],grand:[[2450,4000]],stranger:[[1450,2750],[4350,5700]],pigfair:[[2450,3450]]})[field]||[];
  const labels={exchange:1050,both:2250,contact:2700,settle:info.landing?info.landing+500:3400};
  const times=new Set(Object.values(labels));
  for(const [a,b] of ranges)for(let t=a;t<b;t+=50)times.add(t);
  for(const t of [...times].sort((a,b)=>a-b)){
    await p.evaluate(t=>document.querySelector('.jl').film.seek(t),t);
    const png=await p.screenshot({animations:'disabled'});
    for(const [key,value] of Object.entries(labels))if(value===t)fs.writeFileSync(dir+'/'+field+(calm?'-calm':'')+'-'+key+'.png',png);
    if(ranges.some(([a,b])=>t>=a&&t<b&&(t-a)%50===0))fs.writeFileSync(folder+'/'+String(n++).padStart(3,'0')+'.png',png);
  }
  assert.deepEqual(err,[]);await p.close()
 }
 const file=dir+(calm?'-calm':'');fs.writeFileSync(file+'.json',JSON.stringify(meta));
 cp.execFileSync('ffmpeg',['-loglevel','error','-nostdin','-y','-framerate','20','-i',folder+'/%03d.png','-vcodec','libx264','-threads','2','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',file+'.mp4']);
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
