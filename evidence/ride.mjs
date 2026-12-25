import { chromium, webkit } from 'playwright-core'
import fs from 'node:fs'
const [port='54203',prefix='204/base',mode='perf',engine='chrome']=process.argv.slice(2);
const b=engine==='chrome'?await chromium.launch():await webkit.launch()
const cases=['torra bram 2','iri aldous 2 stranger','iri aldous 15 bridge','torra bram 1 grand','torra bram 67 pigfair']
try {
for(const calm of [false,true]) for(const c of cases){
const [l,r,n,field]=c.split(' '), key=prefix+'-'+(field||'tilt')+(calm?'-calm':'')
const p=await b.newPage({viewport:{width:844,height:390}, reducedMotion:calm?'reduce':'no-preference'})
p.on('pageerror',e=>console.log('err',e.message))
await p.route('**/src/knights/joust/scene.ts*',async route=>{
const res=await route.fetch();const src=(await res.text()).replace('play(m) {','play(m) { window.scene=this; (window.runs??=[]).push({hud:[this.top,this.foot],match:structuredClone(m),frames:[]});').replace('draw() {','draw() { if(this.script && window.runs) window.runs.at(-1).frames.push([this.t,performance.now()]);').replace('tick(ms, real) {','tick(ms, real) {if (this.script && window.stopAt!=null) ms=Math.min(1000/60,Math.max(0,window.stopAt-this.t));')
await route.fulfill({response:res,body:src})})
await p.goto('http://127.0.0.1:'+port+'/#joustlab?left='+l+'&right='+r+'&seed='+n+(field?'&field='+field:''))
await p.waitForSelector('[data-call=high]')
if(mode!=='perf')await p.evaluate(()=>window.stopAt=0)
await p.click('[data-call=high]')
const end=await p.evaluate(()=>window.scene.script.length)
const clip=mode==='clip'&&!field
if(clip)fs.mkdirSync(key,{recursive:true})
for(const t of clip?Array.from({length:Math.ceil(end/50)},(_,i)=>i*50):[600,1050,2700,calm?3340:4560]){
if(t>end)continue;
if (prefix.includes('204-after') || prefix.includes('206-')) await p.evaluate(t=>{window.stopAt=t;document.querySelector('.jl').film.seek(t)},t)
else await p.evaluate(t=>window.stopAt=t,t)
await p.waitForFunction(()=>window.scene.t>=window.stopAt)
await p.screenshot({path:clip?key+'/'+String(t/50).padStart(3,'0')+'.png':key+'-'+t+'.png'})
}
console.log(key,end)
await p.close()
}
}finally{await b.close()}
