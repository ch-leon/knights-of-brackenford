import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {strict as assert} from 'node:assert'
const [rev='before',port=54203]=process.argv.slice(2)
const b=await chromium.launch({channel:'chrome'})
try{
for(const calm of [false,true]){
const prefix='203/'+rev+(calm?'-calm':'')
fs.mkdirSync(prefix,{recursive:true})
const p=await b.newPage({viewport:{width:844,height:390},reducedMotion:calm?'reduce':'no-preference'})
p.setDefaultTimeout(10000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.addInitScript(()=>{
let batch=new Map(),clock=0,id=0
window.requestAnimationFrame=f=>{batch.set(++id,f);return id}
window.cancelAnimationFrame=i=>batch.delete(i)
window.frame=(dt)=>{clock=clock===0?performance.now():clock+dt;const now=[...batch.values()];batch.clear();now.forEach(f=>f(clock))}
})
await p.goto('http://127.0.0.1:'+port+'/#joustlab?left=torra&right=bram&seed=2')
await p.waitForSelector('[data-call=high]',{state:'attached'})
await p.evaluate(async()=>{await document.fonts.ready;frame(0)})
await p.waitForTimeout(220)
for(let k=0;k<(calm?160:186);k++){
const info=await p.evaluate(k=>{
if(k===24){document.querySelector('[data-call=high]').click();frame(0)}
else{frame(16);frame(17);frame(17)}
return document.querySelector('.jl').film?.time
},k)
if(k>24&&info!==undefined)assert.ok(Math.abs((k-24)*50-info)<0.1,[k,info].join(' '))
await p.screenshot({path:prefix+'/'+String(k).padStart(3,'0')+'.png'})
}
console.log(prefix,await p.locator('.jl-caller').innerText())
assert.ok(await p.locator('.jl-after').isVisible())
assert.deepEqual(errors,[])
await p.close()
execFileSync('ffmpeg',['-y','-loglevel','error','-framerate','20','-i',prefix+'/%03d.png','-crf','15','-vcodec','libx264','-pix_fmt','yuv420p','-movflags','+faststart',prefix+'.mp4'])
}
}finally{await b.close()}
