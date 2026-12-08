import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {generate} from '../src/world.js';
import {newRun} from '../src/game.js';
import {blank,slot} from '../src/save.js';
import {installClock,manual} from './clock.mjs';

const w=generate(81917), browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const rows=[],errors=[];
try{
  for(const room of ['battle','boss']){
    const data=blank('en'), s=newRun(w,data.meta),n=w.nodes.find(v=>v.type===room);
    data.run=s;s.entered=true;s.seen.push(n.id);s.now=n.id;
    Object.assign(s.p,{x:n.x,z:n.z+(room==='boss'?16:0),yaw:0,face:0});
    const page=await browser.newPage({viewport:{width:800,height:540}});
    await installClock(page);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.addInitScript(([k,d])=>localStorage.setItem(k,JSON.stringify(d)),[slot,data]);
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:3010/game_c/');
    await page.waitForFunction(()=>window.__game?.view.texVersion>0);await manual(page);
    await page.locator('[data-act=continue]').focus();await page.keyboard.press('Enter');
    for(const sealed of [false,true]){
      if(sealed)await page.evaluate(()=>{runClock.time=__game.last;runClock.advance(2);});
      for(const preset of ['low','medium','high'])for(const brightness of [.65,1.65]){
        const record=await page.evaluate(({preset,brightness})=>{
          const {g,view:v,data}=__game,p=g.s.p;
          Object.assign(data.settings,{quality:preset,brightness,shadows:preset!=='low',scale:preset==='low'?.85:1});v.configure();
          // Measure the real textured floor. The two overhead cameras see the same
          // world points. Only this test controls the camera, with no lighting override.
          const observe=(cameraOffset)=>{
            v.positionCamera=()=>{
              v.camera.position.set(p.x+cameraOffset,12,p.z+2.7);v.camera.lookAt(p.x+2.5,0,p.z);
              v.camera.updateMatrixWorld(true);
            };
            v.render(g,0);
            const gl=v.r.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
            return [2,3,4,4.6,5.25,6.5,8].map(radius=>{
              const rgb=[];
              for(const dz of [-.24,0,.24]){
                const sample=v.camera.position.clone().set(p.x+radius,.012,p.z+dz).project(v.camera);
                const x=Math.floor((sample.x+1)*w/2),y=Math.floor((sample.y+1)*h/2);
                if(x<2||y<2||x>=w-2||y>=h-2)throw Error('Floor sample outside camera');
                const pixels=new Uint8Array(100);gl.readPixels(x-2,y-2,5,5,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
                for(let i=0;i<100;i+=4)rgb.push(Math.max(pixels[i],pixels[i+1],pixels[i+2]));
              }
              return {radius,median:rgb.sort((a,b)=>a-b)[37],max:rgb.at(-1)};
            });
          };
          return {seal:g.s.seal,range:v.lantern.distance,samples:observe(0),shifted:observe(-3.6)};
        },{preset,brightness});
        const entry={room,sealed,preset,brightness,...record};rows.push(entry);
        assert.equal(record.seal!==null,sealed);assert.equal(record.range,5);
        for(const samples of [entry.samples,entry.shifted]){
          assert.ok(samples[0].median>=25&&samples[1].median>=20,JSON.stringify(entry));
          assert.ok(samples[2].median<samples[1].median&&samples[3].median<samples[2].median,JSON.stringify(entry));
          assert.ok(samples.slice(4).every(s=>s.max<=1),JSON.stringify(entry));
        }
      }
    }
    await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log(rows.length+' room, seal, preset and brightness combinations verified from two cameras.');
}finally{
  await writeFile('qa/phase-01/darkness.json',JSON.stringify({browser:browser.version(),unit:'sRGB channel, 0–255; median and maximum of 75 floor pixels',rows,errors},null,2)+'\n');
  await browser.close();
}
