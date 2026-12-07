import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {slot} from '../src/save.js';
const server=spawn(process.execPath,['tools/serve.mjs','dist','3174'],{stdio:['ignore','pipe','inherit']});
let browser;
try{
 await once(server.stdout,'data');
 browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1280,height:720},locale:'en-US'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
 const data=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),slot);
 await page.goto('http://127.0.0.1:3174/game_c/');
 await page.locator('[data-act=archive]').click();assert.equal(await page.locator('[data-act=buy]').count(),15);await page.locator('[data-act=menu]').click();
 await page.locator('[data-act=settings]').click();await page.locator('[data-set=quality]').selectOption('low');await page.locator('[data-set=lang]').selectOption('ru');
 await page.locator('[data-act=rebind][data-id=heavy]').click();await page.keyboard.press('KeyG');assert.equal((await data()).settings.keys.heavy,'KeyG');
 await page.locator('[data-act=back]').click();await page.locator('[data-act=new]').click();
 await page.waitForFunction(()=>!!document.pointerLockElement);
 const from=(await data()).run.p;
 await page.keyboard.down('KeyW');await page.waitForFunction(([k,z])=>JSON.parse(localStorage.getItem(k)).run.p.z<z-2,[slot,from.z],{timeout:30000});await page.keyboard.up('KeyW');
 await page.mouse.move(608,390);await page.mouse.down();await page.mouse.up();await page.keyboard.press('Space');
 const actionAt=(await data()).run.time;
 await page.waitForFunction(([k,t])=>{const r=JSON.parse(localStorage.getItem(k)).run;return r.time>t+.7&&r.p.act===null;},[slot,actionAt],{timeout:45000});
 await page.keyboard.press('KeyM');await page.locator('#chart').waitFor();
 await page.keyboard.press('KeyM');await page.keyboard.press('Tab');await page.locator('[data-act=tab][data-id=spell]').click();assert.equal(await page.locator('[data-id=cinder]').count(),1);
 await page.locator('[data-act=back]').click();await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.locator('[data-act=quit]').waitFor();
 const before=(await data()).run;await page.locator('[data-act=quit]').click();await page.reload();await page.locator('[data-act=continue]').waitFor();assert.deepEqual((await data()).run,before);
 await page.locator('[data-act=new]').click();await page.locator('[data-act=menu]').last().click();assert.equal((await data()).run.seed,before.seed);
 await page.locator('[data-act=continue]').click();await page.keyboard.press('KeyM');await page.locator('#chart').waitFor();await page.keyboard.press('KeyM');
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.locator('[data-act=quit]').click();const after=(await data()).run;
 assert.equal(after.seed,before.seed);assert.ok(Math.abs(after.p.z-before.p.z)<.1);assert.deepEqual(after.edges,before.edges);
 await page.setViewportSize({width:1920,height:1080});await page.locator('[data-act=lang]').click();assert.equal(await page.locator('html').getAttribute('lang'),'en');
 assert.deepEqual(errors,[]);console.log('Production /game_c/: new profile, RU/EN, archive, settings, rebinding, pointer lock, locomotion, map, inventory, blur pause, save/quit/continue and replacement cancellation passed.');
}finally{await browser?.close();server.kill();}

