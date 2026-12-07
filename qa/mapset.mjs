import {chromium} from 'playwright-core';
import {mkdir,writeFile} from 'node:fs/promises';
import {installClock,attachInput,manual} from './clock.mjs';
const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report=[];
try{
 await mkdir('qa/frames/maps',{recursive:true});
 for(const seed of [7,24,29,74,81917]){
  const page=await b.newPage({viewport:{width:960,height:540},locale:'ru-RU'});await installClock(page,[seed]);await page.goto(process.env.GAME_URL||'http://127.0.0.1:3010/game_c/');await attachInput(page);await manual(page);
  await page.locator('[data-act=new]').focus();await page.keyboard.press('Enter');
  const log=await page.evaluate(()=>{
    const a=__game,g=a.g,bot=testInput.startPilot();runClock.time=a.last;a.audio.pause();
    const render=a.view.render,fx=a.view.event;a.view.render=()=>{};a.view.event=()=>{};
    for(let i=0;i<5000&&g.s.seen.length<11&&a.mode==='play';i++){testInput.drive(bot.step());runClock.advance(3);}
    a.view.render=render;a.view.event=fx;testInput.reset();testInput.tap('map');
    const chart=document.querySelector('#chart');if(!chart)throw Error('Survey map did not open');
    return {seed:g.s.seed,layout:g.s.layout,sites:g.w.nodes.length,visited:g.s.seen,discoveredEdges:g.s.edges,time:g.s.time,roomTypes:g.s.seen.map(id=>g.w.nodes[id].type)};
  });report.push(log);await page.screenshot({path:'qa/frames/maps/'+seed+'.jpg',type:'jpeg',quality:84});await page.close();
 }
 if(new Set(report.map(r=>r.discoveredEdges.join('/'))).size!==report.length)throw Error('Duplicated surveys');
 await writeFile('qa/results/five-worlds.json',JSON.stringify(report,null,2)+'\n');console.log(report.map(v=>[v.seed,v.visited.length,v.discoveredEdges.length]));
}finally{await b.close();}

