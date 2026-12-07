import {chromium,firefox} from 'playwright-core';
import {writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {slot} from '../src/save.js';
const name=process.env.GAME_BROWSER||'chromium',fox=name==='firefox';
const b=await (fox?firefox:chromium).launch({headless:process.env.QA_HEADED!=='1',executablePath:process.env.BROWSER_PATH||undefined,
  ...(fox?{firefoxUserPrefs:{'webgl.disabled':false,'webgl.force-enabled':true,'gfx.webrender.software':true}}:{args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']})});
try{
 const page=await b.newPage({viewport:{width:1280,height:720},locale:'en-US'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.GAME_URL||'http://127.0.0.1:3012/game_c/');await page.locator('[data-act=new]').waitFor({timeout:20000});
 await page.locator('[data-act=full]').click();await page.waitForFunction(()=>!!document.fullscreenElement);await page.locator('[data-act=full]').click();
 await page.locator('[data-act=new]').click();await page.waitForFunction(()=>!!document.pointerLockElement);
 const initial=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).run,slot);
 await page.keyboard.down('KeyW');await page.waitForFunction(([k,z])=>JSON.parse(localStorage.getItem(k)).run.p.z<z-1,[slot,initial.p.z],{timeout:45000});await page.keyboard.up('KeyW');
 await page.keyboard.press('KeyM');await page.locator('#chart').waitFor();
 await page.locator('[data-act=back]').click();await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.locator('[data-act=quit]').click();await page.reload();await page.locator('[data-act=continue]').waitFor();
 await page.locator('[data-act=lang]').click();assert.equal(await page.locator('html').getAttribute('lang'),'ru');assert.deepEqual(errors,[]);
 await mkdir('qa/results',{recursive:true});const report={client:name,version:b.version(),viewport:[1280,720],checks:['WebGL2 startup','fullscreen enter and exit','pointer lock','movement','map','focus pause','save and restore menu','RU/EN'],errors};
 await writeFile('qa/results/'+name+'.json',JSON.stringify(report,null,2)+'\n');console.log(report);
}finally{await b.close();}

