import {chromium} from 'playwright-core';
import {writeFile,mkdir} from 'node:fs/promises';
import {cpus,totalmem,platform} from 'node:os';
import {fixture} from './fixtures.mjs';
import {blank,slot} from '../src/save.js';
const seconds=Number(process.env.BENCH_SECONDS||60),preset=process.env.PRESET||'low',native=process.env.GAME_GPU==='hardware';
const width=Number(process.env.QA_WIDTH||1280),height=Number(process.env.QA_HEIGHT||720);
const address=process.env.GAME_URL||'http://127.0.0.1:3010/game_c/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:!native,args:native?[]:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report={browser:browser.version(),platform:platform(),cpu:cpus()[0]?.model,logicalCPUs:cpus().length,memoryGiB:Math.round(totalmem()/2**30),width,height,preset,seconds,scenes:[]};
try{
 for(const name of (process.argv.slice(2).length?process.argv.slice(2):['fork','combat','watch','boss-1','boss-2'])){
  const page=await browser.newPage({viewport:{width,height},locale:'en-US'}),data=blank('en');data.settings.quality=preset;data.settings.scale=preset==='low'?.85:1;data.settings.shadows=preset!=='low';data.settings.effects=preset!=='low';data.run=fixture(name);
  await page.addInitScript(([k,d])=>localStorage.setItem(k,JSON.stringify(d)),[slot,data]);await page.goto(address);await page.locator('[data-act=continue]').click();await page.waitForFunction(()=>__game.mode==='play'&&__game.view.lastWorld===__game.g.w);
  await page.mouse.down({button:'right'});
  const metrics=await page.evaluate(async seconds=>{
    const gl=__game.view.r.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info'),gpu=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));const commands=__game.view.r.info.render;
    const initial=structuredClone(__game.g.s),held=new Set();let repeats=0;
    function hold(code,on){if(on===held.has(code))return;document.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}));if(on)held.add(code);else held.delete(code);}
    await frame();await frame();let prev=await frame(),start=prev,frames=[],i=0;
    while(prev-start<seconds*1000&&__game.mode==='play'){
      const now=await frame();frames.push(now-prev);prev=now;i++;
      const g=__game.g,age=g.s.time-initial.time;
      if(age>=6.5||g.s.p.hp<42){g.s=structuredClone(initial);__game.data.run=g.s;__game.view.cameraReady=false;repeats++;}
      const t=g.s.time-initial.time;
      hold('KeyW',t<1.6);hold('KeyD',t>=1.6&&t<2.6);hold('KeyS',t>=2.6&&t<4.2);hold('KeyA',t>=4.2&&t<5.2);
      const x=Math.round(Math.sin(i*.22)*4);document.dispatchEvent(new MouseEvent('mousemove',{movementX:x,bubbles:true}));
      if(i%16===3)document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF',bubbles:true}));
      if(i%16===4)document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyF',bubbles:true}));
    }
    const sorted=frames.toSorted((a,b)=>a-b),q=f=>sorted[Math.min(sorted.length-1,Math.ceil(f*sorted.length)-1)];
    for(const code of [...held])hold(code,false);
    return {gpu,repeats,calls:commands.calls,triangles:commands.triangles,internal:[gl.drawingBufferWidth,gl.drawingBufferHeight],n:frames.length,elapsedMs:Math.round(prev-start),fps:+(frames.length*1000/(prev-start)).toFixed(2),p95Ms:+q(.95).toFixed(2),p99Ms:+q(.99).toFixed(2),maxMs:+q(1).toFixed(2),stage:__game.mode};
  },seconds);
  report.scenes.push({name,...metrics});console.log(name,metrics.fps,metrics.p95Ms,metrics.gpu);
  if(metrics.elapsedMs<seconds*1000||metrics.n<2)throw Error('Incomplete scene '+name);await page.close();
 }
}finally{await browser.close();await mkdir('qa/results',{recursive:true});await writeFile(process.env.BENCH_OUT||'qa/results/benchmark-'+preset+'.json',JSON.stringify(report,null,2)+'\n');
 if(process.env.GITHUB_ACTIONS)console.log('::notice file=qa/benchmark.mjs,line=1,title=Frame times::'+JSON.stringify(report));
}

