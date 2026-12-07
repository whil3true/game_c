import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {mkdir,writeFile} from 'node:fs/promises';
import {installClock,attachInput,manual,realtime} from './clock.mjs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},locale:'en-US'}),errors=[],runs=[];
 page.on('pageerror',e=>errors.push(e.message));
 await installClock(page,[7,81917,45013]);await page.goto(process.env.GAME_URL||'http://127.0.0.1:3010/game_c/');await attachInput(page);
 for(const outcome of ['win','loss']){
  await manual(page);
  await page.locator('[data-act=new]').focus();await page.keyboard.press('Enter');
  await page.waitForFunction(()=>__game.mode==='play',null,{polling:35});
  await page.evaluate(()=>{runClock.time=__game.last;});
  const record=await page.evaluate(outcome=>{
   const a=__game,s=a.g.s,bot=testInput.startPilot(),before={meta:structuredClone(a.data.meta),items:[...s.p.gear],hp:s.p.hp,seed:s.seed};
   const render=a.view.render,fx=a.view.event,seen=new Set();let decisions=0;
   // Accelerate the simulation clock and decouple drawing. Menu, input, saves, damage and loot run normally.
   a.audio.pause();a.view.render=()=>{};a.view.event=(e)=>{seen.add(e.type);};
   for(let i=0;i<20000&&a.mode==='play';i++){
     let d=bot.step();
     if(outcome==='loss'){
       const w=a.g.w,gate=w.nodes[w.gate],fight=w.nodes[gate.links.find(id=>w.nodes[id].type==='battle')];
       const foe=s.enemies.filter(e=>e.hp>0&&e.type!=='boss'&&testInput.dist(e,s.p)<6).sort((a,b)=>testInput.dist(a,s.p)-testInput.dist(b,s.p))[0];
       const target=foe||(s.entered?fight:gate);
       d={aim:testInput.bearing(s.p,target),input:{z:testInput.dist(s.p,target)>1.3?1:0},act:''};
     }
     testInput.drive(d);runClock.advance(3);decisions++;
   }
   a.view.render=render;a.view.event=fx;testInput.reset();a.lastVisual='';
   return {before,mode:a.mode,last:a.data.last,active:!!a.data.run,finalMeta:structuredClone(a.data.meta),simulatedSeconds:s.time,decisions,events:[...seen]};
  },outcome);
  await realtime(page);assert.equal(record.mode,'result',JSON.stringify(record));assert.equal(record.last.outcome,outcome,JSON.stringify(record));assert.equal(record.active,false);
  await page.locator('[data-act=new]').waitFor();await mkdir('qa/frames',{recursive:true});await page.screenshot({path:'qa/frames/'+outcome+'.jpg',quality:88});
  runs.push(record);console.log(outcome,record.last.time,record.last.stats,record.events);
 }
 await page.locator('[data-act=new]').click();await page.waitForFunction(()=>__game.mode==='play');const next=await page.evaluate(()=>({seed:__game.g.s.seed,gear:__game.g.s.p.gear,meta:__game.data.meta}));assert.equal(next.seed,45013);
 assert.deepEqual(next.gear,['vigil','buckler','cinder']);assert.equal(next.meta.wins,1);assert.equal(next.meta.runs,2);assert.deepEqual(errors,[]);
 await mkdir('qa/results',{recursive:true});await writeFile('qa/results/browser-cycle.json',JSON.stringify({browser:browser.version(),protocol:'Fresh profile. Deterministic seeds, accelerated 60 Hz simulation. DOM keyboard/mouse actions and real menu buttons. Intermediate world draws omitted. No player or encounter state assigned.',runs,next,errors},null,2)+'\n');
}finally{await browser.close();}

