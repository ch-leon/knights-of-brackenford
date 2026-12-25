const {chromium}=require(process.cwd()+'/node_modules/playwright-core'), fs=require('node:fs');
const base='frames/207-'+process.argv[2];fs.mkdirSync(base,{recursive:true});let seq=0;
(async()=>{const b=await chromium.launch();try{
const a='heavy.plate2.tower.oak1.low',z='fast.light.small.long.high';
for (const [key,seed,left='torra',right='bram',field='quarterday',gear='',calm=false,view='iso',speed=1] of [
 ['miss',67],['glance',12],['shatter',1],['crack',3],['unhorse',2],['both',4],['kit',7,'torra','bram','quarterday',a+'~'+z,false,'iso',2],
 ['swap',43,'torra','bram','quarterday',z+'~'+a],['calm',7,'torra','bram','quarterday',a+'~'+z,true,'iso',2],
 ['midnight',2,'iri','aldous','stranger'],['bridge',15,'iri','aldous','bridge'],['grand',1,'torra','bram','grand'],['pigfair',67,'torra','bram','pigfair'],
 ['side',4,'torra','bram','quarterday','','','side']
]){
if(process.argv[3]&&!key.includes(process.argv[3]))continue;
const p=await b.newPage({viewport:{width:844,height:390},reducedMotion:calm?'reduce':'no-preference'});p.on('pageerror',e=>console.log(e));
const hash='#joustlab?left='+left+'&right='+right+'&seed='+seed+'&field='+field+'&gear='+gear+'&view='+view+'&speed='+speed;
await p.goto('http://127.0.0.1:54203/'+hash);await p.waitForSelector('[data-call=high]');await p.click('[data-call=high]');await p.waitForTimeout(150);
const info=await p.evaluate(()=>{const f=document.querySelector('.jl').film;f.seek(2450);const {pass,stop,contact}=f.script;return {left:pass.strikes.left.outcome,right:pass.strikes.right.outcome,outcome:pass.outcome,fall:pass.fallen,stop,contact,land:f.landing,match:JSON.stringify(f.match())}});
const {stop,contact,land,match,...out}=info;console.log(key,JSON.stringify(out),stop,hash);fs.writeFileSync(base+'/'+key+'.json',match);
const labels={before:contact-1,impact:contact,during:contact+Math.max(1,Math.round(stop/2)),release:contact+stop+1,after:contact+stop+110,settle:contact+stop+300};if(land)labels.landing=land;
const ts=new Set(Object.values(labels));const movie=['miss','glance','shatter','crack','unhorse','both','kit','swap','calm'].includes(key);
if(movie)for(let t=2400;t<3450;t+=40)ts.add(t);
for(const t of [...ts].sort((a,b)=>a-b)){
 await p.evaluate(t=>document.querySelector('.jl').film.seek(t),t);
 const png=await p.screenshot();
 if(movie&&t>=2400&&t<3450&&t%40===0)fs.writeFileSync(base+'/frame-'+String(seq++).padStart(5,'0')+'.png',png);
 for(const [k,v] of Object.entries(labels))if(v===t)fs.writeFileSync(base+'/'+key+'-'+k+'.png',png);
}
await p.close();
}
}finally{await b.close()}})()
