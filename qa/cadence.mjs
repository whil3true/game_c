import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {writeFile} from 'node:fs/promises';
import {installClock,manual} from './clock.mjs';
const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const result=[];
try{
 for(const hz of [144,30,10,2]){
  const page=await b.newPage({viewport:{width:720,height:405}});await installClock(page,[73]);await page.goto(process.env.GAME_URL||'http://127.0.0.1:3010/game_c/');await manual(page);
  await page.locator('[data-act=new]').focus();await page.keyboard.press('Enter');await page.keyboard.down('KeyW');
  const end=await page.evaluate(hz=>{const a=__game,g=a.g,start=a.last;a.audio.pause();a.view.render=()=>{};a.view.event=()=>{};
   for(let f=1;f<=hz*4;f++){const time=start+f*1000/hz;for(const cb of runClock.queue.splice(0))cb(time);}
   return {hz,time:g.s.time,x:g.s.p.x,z:g.s.p.z,hp:g.s.p.hp,sites:g.s.seen};},hz);
  result.push(end);await page.close();
 }
 for(const v of result){assert.ok(Math.abs(v.time-4)<=1/60+.00001);assert.ok(Math.hypot(v.x-result[0].x,v.z-result[0].z)<.08);assert.equal(v.hp,result[0].hp);}
 await writeFile('qa/results/cadence.json',JSON.stringify(result,null,2)+'\n');console.log(result);
}finally{await b.close();}

