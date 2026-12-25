const {chromium}=require(process.cwd()+'/node_modules/playwright-core'),fs=require('fs');
const base='frames/215-'+process.argv[2];fs.mkdirSync(base,{recursive:true});let seq=0;
(async()=>{const b=await chromium.launch();try{
for(const [seed,place,calm,green,beats] of [[12,'ffsb',0,0,[1,2,3,4]],[3,'ffsb',0,1,[1]],[12,'fbsf',0,0,[1]],[1,'ffsb',0,0,[3]],[12,'ffsb',1,0,[1,2]],[12,'ffff',0,0,[]]]){
 const name=place+'-'+seed+(green?'-green':'')+(calm?'-calm':'');if(process.argv[3]&&!name.includes(process.argv[3]))continue;
 const p=await b.newPage({viewport:{width:844,height:390},reducedMotion:calm?'reduce':'no-preference'});p.on('pageerror',e=>console.log(e));
 await p.addInitScript(()=>{let time=0,id=1,q=new Map();window.requestAnimationFrame=fn=>{q.set(id,fn);return id++};window.cancelAnimationFrame=i=>q.delete(i);performance.now=()=>time;window.step=ms=>{time+=ms;const fns=Array.from(q.values());q.clear();for(const fn of fns)fn(time)}});
 await p.goto('http://127.0.0.1:54203/#meleelab?place='+place+'&seed='+seed);await p.waitForSelector('.ml-horn',{state:'attached',timeout:10000});
 const meta=await p.evaluate(async green=>{
  const {musterFor,boutFromHash}=await import('/src/labs/knights/melee/state.ts'),{musterCall,placingCall}=await import('/src/knights/melee/index.ts'),{filmFor}=await import('/src/knights/melee/screen/film.ts');
  const s=boutFromHash(location.hash,1),setup=musterFor(s);if(green){document.body.replaceChildren();const {openMelee}=await import('/src/knights/melee/screen/index.ts'),{KNIGHTS}=await import('/src/art/knights/index.ts');
  for(const k of [...setup.yours,...setup.theirs])k.house='emerald';openMelee(document.body,{muster:setup,placing:s.placing,figures:KNIGHTS,onCall:(call,m)=>musterCall(m,call),endings:[{label:'Finish',act:()=>{}}]});}
  let m=musterCall(setup,placingCall(s.placing)),films=[];while(!m.melee.verdict&&films.length<4){const after=musterCall(m,'wait'),f=filmFor(m.melee,after.melee);films.push({length:f.length,beat:f.beat.number,events:f.hits.map(h=>[h.at,h.blow.by,h.blow.on,h.blow.kind,h.blow.landed,h.late,h.blow.floored]),pull:f.beat.pull,headline:f.beat.headline});m=after;}
  await document.fonts.ready;window.step(0);return films;
 },green);
 await p.waitForTimeout(160);await p.evaluate(()=>window.step(0));await p.screenshot({path:base+'/'+name+'-place.png'});
 await p.evaluate(()=>{document.querySelector('.ml-horn').click();window.step(0)});
 for(const f of meta){if(f.beat>Math.max(...beats,1))break;
  const labels={};if(beats.includes(f.beat)||!beats.length) {
  for(const [t,by,on,kind,hit,late,down] of f.events){
   labels[t]=(labels[t]||'')+'-'+by+'-'+on+'-'+(late?'late':down?'down':hit?'hit':'miss');
   if(kind==='arrow'){labels[t-381]='-'+by+'-draw';labels[t-380]='-'+by+'-release';labels[t-185]='-'+by+'-flight';}
  }labels[280]='-rise';labels[1710]='-exchange';labels[f.length-150]='-result';}
  const ts=new Set([f.length]);for(const t of Object.keys(labels))if(Number(t)<f.length)ts.add(Number(t));if(beats.includes(f.beat))for(let t=0;t<f.length;t+=50)ts.add(t);
  let prev=0;for(const t of [...ts].sort((a,b)=>a-b)){
    const report=await p.evaluate(ms=>{while(ms>100){window.step(100);ms-=100}window.step(ms);return [document.querySelector('.ml-caller').innerText,document.querySelector('.ml-stage canvas').getAttribute('aria-label')]},t-prev);prev=t;if(t===f.length)break;
    const png=await p.screenshot();if(beats.includes(f.beat)&&t%50===0)fs.writeFileSync(base+'/frame-'+String(seq++).padStart(5,'0')+'.png',png);if(labels[t])fs.writeFileSync(base+'/'+name+'-'+f.beat+'-'+t+labels[t]+'.png',png);
  }
  console.log(name,JSON.stringify(f))
 }
 await p.close();
}
}finally{await b.close()}})()
