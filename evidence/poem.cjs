const {chromium}=require(process.cwd()+'/node_modules/playwright-core');
const fs=require('fs');
const rows=['poetry','hats'].flatMap((contest,i)=>['safe','solid','bold'].flatMap((move,j)=>[12,[[16,16,24],[105,9,6]][i][j]].map(seed=>({contest,knight:i?'cael':'pip',move,seed}))));
let seq=0;
const out='frames/218-'+process.argv[2];fs.mkdirSync(out,{recursive:true});
(async()=>{
const b=await chromium.launch(); 
for(const calm of [false,true]){seq=0;
 const p=await b.newPage({viewport:{width:844,height:390},reducedMotion:calm?'reduce':'no-preference'});
 p.on('pageerror',err=>{console.error(err);process.exit(1)});
 for(const v of rows){
 if(calm&&v.seed!==12)continue;
 const {contest,knight,seed,move}=v;
 const prefix=contest+'-'+move+'-'+seed+(calm?'-calm':'');
 await p.goto('about:blank');await p.goto('http://127.0.0.1:54203/#contestlab?contest='+contest+'&knight='+knight+'&seed='+seed);
 await p.waitForSelector('.cl-go');
 await p.evaluate(async()=>{await document.fonts.ready; let t=performance.now()+50,q=[];window.requestAnimationFrame=f=>q.push(f);document.querySelector('.cl-go').click(); window.frame=(ms)=>{t+=ms;q.splice(0).forEach(f=>f(t))};frame(0)});
 await p.waitForTimeout(75);
 await p.evaluate(move=>{frame(50);document.querySelector('[data-move="'+move+'"]').click();frame(0)},move);
 const lineNow=await p.locator('.oc-caller').textContent();
 const line=lineNow;
 const duration=700+line.length*15; const dir=out+(calm?'-calm':'');fs.mkdirSync(dir,{recursive:true});
 for(let k=0;k<Math.ceil(duration/50);k++){
 if(k)await p.evaluate(()=>frame(50));
 await p.screenshot({path:dir+'/frame-'+String(seq++).padStart(5,'0')+'.png'});
 }
 console.log(prefix,duration,line);
 }
 await p.close();
}await b.close();
})().catch(err=>{console.log(err);process.exit(1)})
