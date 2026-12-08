import {chromium} from 'playwright-core';
import {mkdir} from 'node:fs/promises';
import {geometryStudy} from './architecture-study.mjs';
import {architectureScene, architectureScenes} from './architecture-scenes.mjs';
import {fixture} from './fixtures.mjs';
import {blank,slot} from '../src/save.js';
import {installClock,manual} from './clock.mjs';
const address=process.env.GAME_URL||'http://127.0.0.1:3010/game_c/';
const dest=process.env.CAPTURE_DIR||'qa/frames';await mkdir(dest,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
try{
 const newPage=()=>browser.newPage({viewport:{width:Number(process.env.QA_WIDTH||1280),height:Number(process.env.QA_HEIGHT||720)},locale:'ru-RU'});
 const errors=[];
 const architecture=process.argv[2]==='architecture';
 for(const name of (architecture?(process.argv.length>3?process.argv.slice(3):architectureScenes):process.argv.slice(2).length?process.argv.slice(2):['menu','entry','fork','combat','altar','altar-choice','watch','boss-approach','boss-1','boss-2'])){
   const data=blank('ru');data.settings.quality=process.env.PRESET||'medium';data.settings.shadows=data.settings.quality!=='low';data.settings.effects=data.settings.quality!=='low';data.settings.scale=data.settings.quality==='low'?.85:1;if(name!=='menu')data.run=architecture?architectureScene(name,process.env.LAYOUT?Number(process.env.LAYOUT):undefined):fixture(name==='altar-choice'?'altar':name);
   const page=await newPage();page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});await installClock(page);await page.addInitScript(([slot,data])=>localStorage.setItem(slot,JSON.stringify(data)),[slot,data]);await page.goto(address);await page.waitForFunction(()=>window.__game?.view.texVersion>0);
   if(name!=='menu'){
    await manual(page);await page.locator('[data-act=continue]').focus();await page.keyboard.press('Enter');
    await page.evaluate(()=>{runClock.time=__game.last;runClock.advance(2);});
   }
   if(name==='altar-choice'){await page.keyboard.press('KeyE');await page.locator('[data-act=choose]').first().waitFor();}
   if(process.env.GEOMETRY_STUDY==='1')await geometryStudy(page,name);
   await page.screenshot({path:dest+'/'+name+'.jpg',quality:90});console.log(name);await page.close();
 }
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close();}

