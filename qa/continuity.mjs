import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {installClock,manual} from './clock.mjs';
import {episode} from './episodes.js';
import {fixture} from './fixtures.mjs';
import {blank,slot} from '../src/save.js';
import {generate} from '../src/world.js';
import {context,tick,metaNew} from '../src/game.js';
import {price} from '../src/content.js';

const url=process.env.GAME_URL||'http://127.0.0.1:3010/game_c/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report={},errors=[];
async function open(data){
  const page=await browser.newPage({viewport:{width:960,height:540},locale:'en-US'});await installClock(page);
  page.on('pageerror',e=>errors.push(e.message));
  data.settings.quality='low';data.settings.scale=.85;data.settings.shadows=false;
  await page.addInitScript(([k,initial])=>{
    if(!sessionStorage.getItem('prepared')){localStorage.setItem(k,JSON.stringify(initial));sessionStorage.setItem('prepared','1');}
  },[slot,data]);
  await page.goto(url);await page.locator('[data-act=new]').waitFor();return page;
}
const saved=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),slot);
async function pressButton(page,selector){
  await page.locator(selector).focus();await page.keyboard.press('Enter');
}
async function quit(page){
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  await pressButton(page,'[data-act=quit]');
}
try{
  for(const name of ['sealed-room','active-hunt']){
    const data=blank('en');
    if(name==='sealed-room')data.run=fixture('combat');
    else{
      const {s}=episode('hunt-rescue'),g=context(generate(s.seed),s,metaNew());
      for(let f=0;f<360;f++)tick(g,1/60);
      assert.ok(['search','chase'].includes(s.hunt.stage));data.run=s;
    }
    const page=await open(data);await manual(page);await pressButton(page,'[data-act=continue]');
    await page.evaluate(()=>{runClock.time=__game.last;runClock.advance(4);});await quit(page);
    const before=(await saved(page)).run;
    if(name==='sealed-room')assert.notEqual(before.seal,null);
    else assert.ok(before.hunt.left>0&&before.enemies.some(e=>e.type==='guardian'));
    await page.reload();await page.locator('[data-act=continue]').waitFor();
    assert.deepEqual((await saved(page)).run,before);
    await manual(page);await pressButton(page,'[data-act=continue]');
    const restored=await page.evaluate(()=>__game.g.s);
    assert.deepEqual(restored,before);
    report[name]={seed:restored.seed,seal:restored.seal,hunt:restored.hunt.stage,secondsRemaining:restored.hunt.left,hp:restored.p.hp,matchingSavedState:true};
    await page.close();
  }
  const clean=blank('en');
  const cycle=JSON.parse(await readFile('qa/results/browser-cycle.json','utf8'));
  clean.meta=cycle.runs[0].finalMeta;
  const page=await open(clean),before=clean.meta.shards;
  await page.locator('[data-act=archive]').click();await page.locator('[data-act=buy][data-id=fang]').click();
  assert.equal((await saved(page)).meta.shards,before-price('fang'));
  await page.reload();await page.locator('[data-act=new]').click();
  const next=await saved(page);
  assert.deepEqual(next.meta.unlocked,['fang']);assert.ok(next.run.lootPool.includes('fang'));
  assert.ok(!next.run.p.gear.includes('fang'));
  report.archive={shardsBefore:before,shardsAfter:next.meta.shards,paid:price('fang'),unlocked:'fang',inNextPool:true,inStartingGear:false};
  await page.close();assert.deepEqual(errors,[]);
  await writeFile('qa/results/continuity.json',JSON.stringify(report,null,2)+'\n');console.log(report);
}finally{await browser.close();}
