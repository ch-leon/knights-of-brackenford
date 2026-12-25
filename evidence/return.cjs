// In each checkout with Vite running, node PATH/capture.cjs before 54203, and ... after 54203.
const {chromium}=require(process.cwd()+'/node_modules/playwright-core'),fs=require('node:fs'),cp=require('node:child_process');
const [name='before',port='54203']=process.argv.slice(2),dir=__dirname+'/'+name;fs.mkdirSync(dir,{recursive:true});
(async()=>{const b=await chromium.launch(),errors=[];
try{
const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
p.on('pageerror',e=>{console.log(String(e));errors.push(String(e))});
await p.route('**/src/knights/ui/screens/village.ts*',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace('const home = homecomings','window.stage=stage; const home = homecomings')})});
await p.goto('http://127.0.0.1:'+port+'/#house');
await p.waitForFunction(()=>document.title.includes('Brackenford'));
await p.evaluate(async()=>{
 const api=await import('/src/knights/game/index.ts'),{openVillage}=await import('/src/knights/ui/screens/village.ts'),{houseAudio}=await import('/src/knights/ui/settings.ts');
 const sound=houseAudio();window.fx=[];sound.playSfx=note=>window.fx.push(note);
 window.api=api;window.openVillage=openVillage;
 window.start=seed=>api.newGame({seed,name:'Hawthorne',colours:'lastlight-teal'});
 window.event=seed=>{
 let g=start(seed); const entered=api.enterCompetition(g,api.onThisWeek(g)[0].id,['torra']); if(!entered.ok)throw Error(entered.message);
 g=entered.game;while(!api.isOver(g.competitions.running))g=api.leaveThemToIt(g);
 return api.finish(g).game;
 };
 window.root=document.createElement('main');root.className='kn kh';document.body.replaceChildren(root);await document.fonts.ready;
});
await p.evaluate(()=>{
 window.fixture=(id)=>{
 if(['won','lost','hurt','reduced','gone','missing','middle'].includes(id)){
 const game=event(id==='lost'?3:id==='hurt'?47:1);
 if(id==='gone')game.house={...game.house,knights:game.house.knights.filter(k=>k.id!=='torra')};
 if(id==='missing')game.armoury={...game.armoury,things:game.armoury.things.filter(t=>t.id!==game.armoury.wearing.torra.horse)};
 if(id==='middle'){
 const o=game.competitions.calendar.find(o=>o.competition==='cheese');
 game.competitions={...game.competitions,finished:[{...game.competitions.finished[0],id:o.id,finishes:[{place:3,knightId:'torra',for:''}],crowns:10,renown:3}]};
 }
 return game;
 }
 if(id==='melee'){
 let game=start(1);for(let i=1;i<10;i++)game=api.nextWeek(game);
 game=api.enterCompetition(game,'s1-w10-melee',game.house.knights.slice(0,4).map(k=>k.id)).game;
 while(!api.isOver(game.competitions.running))game=api.leaveThemToIt(game);
 return api.finish(game).game;
 }
 if(id==='gear'){
 let game=start(2);for(let i=1;i<5;i++)game=api.nextWeek(game);
 game=api.sendParty(game,'toe-5',['torra']).game;
 while(game.quests.out.length)game=api.nextWeek(game);return game;
 }
 let g=start(1);g=api.enterCompetition(g,api.onThisWeek(g)[0].id,['torra']).game;
 if(id==='hosted')g.competitions.running.offer={...g.competitions.running.offer,hosted:true};
 return g;
 };
 window.viewFor=(id,repeat=false)=>{
 const g=fixture(id),from=repeat?g:{...g,competitions:{...g.competitions,running:null,finished:[]},quests:{...g.quests,news:[],out:[]}};
 let game=from,view=null;window.fx=[];window.next=[];
 const desk={game:()=>game,keep:n=>game=n,set:n=>{game=n;view.changed()},tell(){},say(){},go:x=>next.push(x),saveNow(){},nextWeek(){}};
 view=openVillage(desk);window.view=view;window.desk=desk;root.replaceChildren(view.node);
 window.frame=(dt=50)=>view.frame(dt);
 for(let i=0;i<100;i++)frame(0);
 view.cover(true);desk.set(g);view.cover(false);frame(0);
 window.skip=()=>document.querySelector('.kh-homecoming button').click();
 window.show=()=>!document.querySelector('.kh-homecoming').hidden;
 return {id,name:document.querySelector('.kh-homecoming p').textContent,shown:show(),party:api.ridesIn(g).map(r=>r.party),hurt:g.house.hurt};
 };
});
const inspect=name.startsWith('inspect');const summary=[];
for(const id of ['won','lost','hurt','melee','gear','missing','reduced','middle','gone','hosted','out']){
 await p.emulateMedia({reducedMotion:id==='reduced'?'reduce':'no-preference'});
 const info=await p.evaluate(id=>viewFor(id),id);console.log(JSON.stringify(info));
 const target=dir+'/'+id;fs.mkdirSync(target,{recursive:true});
 let frames=0;
 if(['middle','gone','hosted'].includes(id)&&info.shown)throw Error(id+' showed');
 if(!['middle','gone','hosted'].includes(id)&&!info.shown)throw Error(id+' hidden');
 const rec=['won','lost','hurt','melee','gear','missing','reduced'].includes(id);
 for(let i=0;i<300&&info.shown;i++){
  if(rec&&i%(inspect?10:2)===0)await p.screenshot({path:target+'/'+String(frames++).padStart(4,'0')+'.png',timeout:5000});
  const shown=await p.evaluate(()=>{frame();return show()});
  if(!shown){info.duration=(i+1)*50;break}
 }
 if(info.shown&&!info.duration)throw Error('unfinished');
 const end=await p.evaluate(()=>({game:api.saveOf(desk.game()).sections,fx:window.fx,next:window.next}));
 fs.writeFileSync(target+'.json',JSON.stringify(end.game));delete end.game;summary.push({...info,...end});
 if(frames&&!inspect)cp.execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','10','-i',target+'/%04d.png','-pix_fmt','yuv420p','-crf','14','-threads','2',target+'.mp4']);
}
fs.writeFileSync(dir+'/summary.json',JSON.stringify(summary,null,2));
if(errors.length)throw Error(errors.join(','));
}finally{await b.close()}
})()
