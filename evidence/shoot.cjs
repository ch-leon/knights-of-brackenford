const {chromium}=require(process.cwd()+'/node_modules/playwright-core'),fs=require('fs');
const base='frames/214-'+process.argv[2];fs.mkdirSync(base,{recursive:true});
(async()=>{
const browser=await chromium.launch();let seq=0;
try{
for(const [knight,seed,stand,n,calm,movie,gen] of [
 ['cael',12,'near',1,0,1],['cael',12,'middle',1,0,1],['cael',12,'far',1,0,1],['bram',10,'far',4,0,1],['cael',129,'far',4,0,1],['cael',12,'middle',1,1,1],
 ['cael',2,'near',1],['cael',10,'near',4],['cael',12,'middle',3],['cael',17,'middle',5],['cael',129,'far',4,1],['bram',12,'near',1],['bram',6,'middle',1],
 ...['near','middle','far'].flatMap((stand,i)=>[['cael',12,stand,1,0,0,77],['cael',[10,17,129][i],stand,[4,5,4][i],0,0,77]])
]){
 const name=[knight,seed,stand,n,calm?'calm':'normal',gen||''].filter(Boolean).join('-');if(process.argv[3]&&!name.includes(process.argv[3]))continue;
 const p=await browser.newPage({viewport:{width:844,height:390},reducedMotion:calm?'reduce':'no-preference'});
 p.on('pageerror',e=>console.log(e));
 await p.addInitScript(()=>{let time=0,id=1,q=new Map();window.requestAnimationFrame=fn=>{q.set(id,fn);return id++};window.cancelAnimationFrame=i=>q.delete(i);performance.now=()=>time;window.step=ms=>{time+=ms;const fns=Array.from(q.values());q.clear();for(const fn of fns)fn(time)}});
 await p.goto('http://127.0.0.1:54203/#popinjaylab?knight='+knight+'&seed='+seed);
 await p.waitForSelector('.pj',{state:'attached',timeout:8000});
 const info=await p.evaluate(async({knight,seed,stand,n,gen,calm})=>{
  const {open}=await import('/src/labs/knights/popinjay/state.ts'),{shoot,skipTo,feathersLeft}=await import('/src/knights/archery/index.ts'),{filmOf}=await import('/src/knights/popinjay/film.ts');
  const {game,figures}=open({seed,knight});if(gen){document.body.replaceChildren();const {openPopinjay}=await import('/src/knights/popinjay/index.ts');figures[knight]=(await import('/src/knights/people/index.ts')).makeRecruit(gen);openPopinjay(document.body,{game,figures,me:knight,onCall:(s,g)=>skipTo(shoot(g,s),knight),endings:[{label:'Continue',act:()=>{}}]});}
  await document.fonts.ready;window.step(0);
  const skip=()=>document.querySelector('.pj-buttons button')?.click();skip();let g=game;
  for(let i=1;i<n;i++){document.querySelector('[data-stand='+stand+']').click();g=skipTo(shoot(g,stand),knight);skip();}
  window.step(0);const shot=shoot(g,stand).shots.at(-1),f=filmOf(shot,g.shots.length,!!calm);
  document.querySelector('[data-stand='+stand+']').click();window.step(0);return {before:feathersLeft(g),...f};
 },{knight,seed,stand,n,gen,calm});
 await p.waitForTimeout(125);
 const ts=new Map();if(movie)for(let t=0;t<info.strike+1000;t+=50)ts.set(t,'frame-'+String(seq++).padStart(5,'0'));
 let last=0;const stills={draw:info.loose-230,hold:info.loose-1,loose:info.loose,flight:info.loose+65,before:info.strike-1,strike:info.strike,burst:info.strike+165,settle:info.strike+700};
 for(const [label,t] of Object.entries(stills))ts.set(t,label);
 for(const [t,label] of [...ts].sort(([a],[b])=>a-b)){
 const text=await p.evaluate(ms=>{while(ms>100){window.step(100);ms-=100}window.step(ms);return [document.querySelector('.pj-tag b').innerText,document.querySelector('.pj-caller').innerText]},t-last);last=t;
 if(parseInt(text[0])!==info.before-(t>=info.strike?info.shot.feathers:0))throw Error([name,t,text]);
 const png=await p.screenshot();if(movie&&Number.isInteger(t/50)){const fn='frame-'+String(seq-Math.ceil((info.strike+1000)/50)+t/50).padStart(5,'0'); fs.writeFileSync(base+'/'+fn+'.png',png);}
 for(const [key,time] of Object.entries(stills))if(t===time)fs.writeFileSync(base+'/'+name+'-'+key+'.png',png);
 }
 console.log(name,info.before,info.shot.feathers,info.shot.headline);
 await p.close();
}
}finally{await browser.close()}
})()
