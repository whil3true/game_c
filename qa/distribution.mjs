import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {networkInterfaces} from 'node:os';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {slot} from '../src/save.js';

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM||undefined,
  headless:true,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']
});
const prefix='/game_c/';
const lan=Object.values(networkInterfaces()).flat().find(i=>i.family==='IPv4'&&!i.internal);
assert.ok(lan,'A non-loopback network interface is required to exercise the Pages base path');
const origin='http://'+lan.address+':3175';
const fileURL=pathToFileURL(resolve('dist/offline/Game-C.html')).href;
const server=spawn(process.execPath,['tools/serve.mjs','dist','3175'],{stdio:['ignore','pipe','inherit']});
try{
  await once(server.stdout,'data');
  for(const format of ['standalone','pages']){
    const offline=format==='standalone',url=offline?fileURL:origin+prefix;
    const context=await browser.newContext({offline,viewport:{width:1280,height:720},locale:'en-US'});
    const page=await context.newPage(),errors=[],requests=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    page.on('request',r=>requests.push(r.url()));
    page.on('requestfailed',r=>errors.push(r.url()+' '+r.failure()?.errorText));
    if(!offline&&process.env.QA_LAN_TRANSPORT==='node'){
      // Cloud browsers may proxy LAN requests. Forward only to this test's own static server.
      await context.route(origin+'/**',async route=>{
        const local=await fetch(route.request().url());
        await route.fulfill({status:local.status,contentType:local.headers.get('content-type'),body:Buffer.from(await local.arrayBuffer())});
      });
    }
    const response=await page.goto(url);assert.ok(response.ok(),url+' returned '+response.status());
    await page.locator('[data-act=new]').click();
    await page.waitForFunction(()=>!!document.pointerLockElement);
    const start=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).run.p.z,slot);
    await page.keyboard.down('KeyW');
    await page.waitForFunction(([k,z])=>JSON.parse(localStorage.getItem(k)).run.p.z<z-1,[slot,start],{timeout:45000});
    await page.keyboard.up('KeyW');
    await page.keyboard.press('KeyM');await page.locator('#chart').waitFor();
    await page.keyboard.press('KeyM');await page.keyboard.press('Tab');
    await page.locator('[data-id=vigil]').first().waitFor();
    await page.waitForFunction(()=>{const icons=[...document.querySelectorAll('#ui img')];return icons.length>0&&icons.every(i=>i.complete&&i.naturalWidth>0);});
    await page.locator('[data-act=back]').click();
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
    await page.locator('[data-act=quit]').click();
    await page.reload();await page.locator('[data-act=continue]').waitFor();
    const external=requests.filter(u=>!u.startsWith('data:'));
    if(offline)assert.deepEqual([...new Set(external)],[fileURL]);
    else{
      assert.ok(external.every(u=>u.startsWith(origin+prefix)));
      assert.ok(external.some(u=>u.endsWith('/assets/flagstone.jpg')));
    }
    assert.deepEqual(errors,[]);
    console.log(format+': new game, movement, map, inventory images, save and reload; '+new Set(external).size+' distinct file requests.');
    await context.close();
  }
}finally{await browser.close();server.kill();}
