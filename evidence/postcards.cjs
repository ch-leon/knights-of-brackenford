// Run from a checkout with Vite serving on PORT. The stepper only drives the gallery's rAF.
const { chromium,webkit } = require(process.cwd() + '/node_modules/playwright-core');
const assert=require('node:assert/strict'), fs=require('node:fs'), cp=require('node:child_process');
const name=process.argv[2], out=process.argv[3]||'proof', port=process.env.PORT||54203;
fs.mkdirSync(out,{recursive:true});
(async()=>{
const b=process.env.WK?await webkit.launch():await chromium.launch();
try{
for(const calm of [false,true]){
const p=await b.newPage({viewport:{width:844,height:390},reducedMotion:calm?'reduce':'no-preference'});
const errs=[];p.on('pageerror',e=>errs.push(e.message))
const dir=out+'/'+name+(calm?'-calm':'')
fs.mkdirSync(dir,{recursive:true});
await p.addInitScript(()=>{
  let t=0,n=0;const fns=new Map();
  window.requestAnimationFrame=f=>{fns.set(++n,f);return n};
  window.cancelAnimationFrame=id=>fns.delete(id);
  window.step=()=>{const q=Array.from(fns.values());fns.clear();q.forEach(f=>f(t));t+=50;return fns.size}
});
await p.goto('http://127.0.0.1:'+port+'/#questlab?view=postcards');
await p.waitForSelector('.pc-board canvas',{state:'attached'});
await p.evaluate(async()=>{await document.fonts.ready;window.step()});
const pick=(id)=>p.evaluate(id=>{const btn=document.querySelector('[data-pick="'+id+'"]');btn.scrollIntoView({block:'nearest'});btn.click()},id);
for(let i=0;i<21;i++)await pick(['serpent','geese','dragonWedding'][i%3]);
let n=0, hashes={};
for(const quest of ['serpent','geese','dragonWedding'])for(const ending of ['away','won','lost']){
  await pick(quest);await pick(ending);
  const hashesSeen=new Set();let last, snap;
  for(let k=0;k<34;k++){
    const [hash,loops,count]=await p.evaluate(()=>{
      const loops=window.step(), cs=document.querySelectorAll('.pc-board canvas'),c=cs[0],data=new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer);
      let h=0;for(const v of data)h=(Math.imul(h,31)+v)|0;return [h,loops,cs.length]
    })
    assert.equal(count,1);assert.ok(loops<=1)
    const key=quest+'-'+ending;
    if(!k)hashes[key]=hash;
    hashesSeen.add(hash);
    if(k===33){assert.equal(hash,hashes[key]);assert.equal(loops,0)}
    if(process.env.SMOKE || (calm&&k>0))continue
    const file=dir+'/'+String(n++).padStart(3,'0')+'.png';
    if(hash!==last){snap=await p.screenshot();last=hash}
    fs.writeFileSync(file,snap);
  }
  console.log(name,quest,ending,calm,hashesSeen.size,hashes[quest+'-'+ending]);
  if(name==='after'&&!calm)assert.ok(hashesSeen.size>=8);else assert.equal(hashesSeen.size,1)
}
assert.deepEqual(errs,[]);
fs.writeFileSync(dir+'.json',JSON.stringify(hashes));
if(!process.env.SMOKE)cp.execFileSync('ffmpeg',['-nostdin','-loglevel','error','-y','-framerate',calm?'2':'20','-i',dir+'/%03d.png','-c:v','libx264','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',dir+'.mp4']);
await p.close();
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
