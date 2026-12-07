import {build} from 'esbuild';
export async function installClock(page,seeds=[],soundSeconds=0){
 await page.addInitScript(({seeds,soundSeconds})=>{
  const real=window.requestAnimationFrame.bind(window),clock=window.runClock={manual:false,time:0,queue:[],filmTime:0};
  window.requestAnimationFrame=f=>clock.manual?(clock.queue.push(f),0):real(f);
  clock.advance=(n=1)=>{for(let j=0;j<n;j++){clock.time+=1000/60;const pending=clock.queue.splice(0);for(const cb of pending)cb(clock.time);}};
  if(seeds.length){
    const original=crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues=a=>{if(a instanceof Uint32Array&&a.length===1&&seeds.length){a[0]=seeds.shift();return a;}return original(a);};
  }
  if(soundSeconds){
    const audio=new OfflineAudioContext(2,Math.ceil(soundSeconds*44100),44100);clock.offline=audio;
    window.AudioContext=function(){return new Proxy(audio,{get(target,key){
      if(key==='currentTime')return clock.filmTime;if(key==='state')return 'running';if(key==='resume'||key==='suspend')return ()=>Promise.resolve();
      const prop=Reflect.get(target,key,target);return typeof prop==='function'?prop.bind(target):prop;
    }});};
  }
 },{seeds,soundSeconds});
}
export async function attachInput(page){
 const out=await build({entryPoints:['qa/browser-input.js'],bundle:true,format:'iife',globalName:'testInput',write:false});
 await page.addScriptTag({content:out.outputFiles[0].text});
}
export async function manual(page){
 await page.evaluate(()=>{runClock.manual=true;});
 await page.waitForFunction(()=>runClock.queue.length>0,null,{polling:35});
 await page.evaluate(()=>{runClock.time=__game.last;});
}
export async function realtime(page){
 await page.evaluate(()=>{runClock.manual=false;__game.last=performance.now();for(const f of runClock.queue.splice(0))requestAnimationFrame(f);});
}

