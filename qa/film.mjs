import {chromium} from 'playwright-core';
import {mkdir,writeFile} from 'node:fs/promises';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {installClock,attachInput,manual,realtime} from './clock.mjs';
import {episode} from './episodes.js';
import {blank,slot} from '../src/save.js';
// Capture actual game frames plus the production Web Audio mix at the same simulation times.
const cuts={
 gate:[[0,5],[6,10],[11.5,16],[21,26],[28.5,31],[42,47]],shield:[[1,6],[14,20]],maul:[[1,9]],daggers:[[2,10]],
 'hunt-rescue':[[0,5.5],[10.5,19.5],[24,29]],'hunt-hide':[[16,24],[53,59]],heart:[[0,5],[7,11],[19,25],[36,45]]
};
const fps=10,frameSteps=60/fps,base=process.env.GAME_URL||'http://127.0.0.1:3010/game_c/';
const clips=process.env.FILM_DIR||'qa/clips',traces=process.env.FILM_RESULTS||'qa/results/film';
await mkdir(clips,{recursive:true});await mkdir(traces,{recursive:true});await mkdir('work/film',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
try{
 for(const name of (process.argv.slice(2).length?process.argv.slice(2):Object.keys(cuts))){
  const windows=cuts[name],seconds=windows.at(-1)[1],setup=episode(name),data=blank('ru');data.settings.quality='low';data.settings.scale=.85;data.settings.shadows=false;data.run=setup.s;
  const page=await browser.newPage({viewport:{width:896,height:504},locale:'ru-RU'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await installClock(page,[],seconds+2);await page.addInitScript(([k,d])=>localStorage.setItem(k,JSON.stringify(d)),[slot,data]);
  await page.goto(base);await attachInput(page);await page.waitForFunction(()=>__game.view.texVersion>0);await manual(page);
  await page.locator('[data-act=continue]').focus();await page.keyboard.press('Enter');
  await page.evaluate(([name,config])=>{
   const a=__game,g=a.g;runClock.time=a.last;runClock.ai=testInput.director(g,name,config);runClock.showReward=name==='gate';runClock.trace=[];runClock.stages=[];runClock.f=0;
   const sink=a.view.event.bind(a.view);a.view.event=(e,ctx)=>{if(['warning','hunter','gate','safe','seal','clear','loot','phase','end','block','death','step'].includes(e.type))runClock.trace.push([+(runClock.f/60).toFixed(2),e.type]);sink(e,ctx);};
   const render=a.view.render.bind(a.view),draw=a.view.r.render.bind(a.view.r);let lag=0;
   a.view.render=(ctx,dt,menu)=>{lag+=dt;if(!runClock.sample)return;if(!runClock.paint)a.view.r.render=()=>{};render(ctx,lag,menu);a.view.r.render=draw;lag=0;};
  },[name,{destination:setup.destination,start:setup.start}]);
  const cdp=await page.context().newCDPSession(page);
  const video='work/film/'+name+'-silent.mp4';
  const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate',String(fps),'-i','pipe:0','-an','-c:v','libx264','-preset','veryfast','-crf','24','-pix_fmt','yuv420p',video],{stdio:['pipe','ignore','inherit']});
  let frames=0;
  for(let n=0;n<seconds*fps;n++){
    const t=n/fps,keep=windows.some(([a,b])=>t>=a&&t<b);
    await page.evaluate(([steps,paint])=>{
     const a=__game,c=runClock;
     for(let i=0;i<steps;i++){
       c.filmTime=c.f/60;c.sample=i===steps-1;c.paint=paint;
       if(a.mode==='play'&&c.f%3===0)testInput.drive(c.ai(),c.showReward);
       if(a.mode==='loot'&&c.showReward){
         c.rewardFrame??=c.f;
         if(c.f-c.rewardFrame>=78){testInput.claimReward();c.rewardFrame=null;}
       }
       c.advance();c.f++;const stage=a.g.s.hunt.stage;if(c.stages.at(-1)?.[1]!==stage)c.stages.push([+(c.f/60).toFixed(2),stage]);
     }
    },[frameSteps,keep]);
    if(keep){const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:81,captureBeyondViewport:false});if(!ff.stdin.write(Buffer.from(data,'base64')))await once(ff.stdin,'drain');frames++;}
  }
  const done=once(ff,'exit');ff.stdin.end();const [rc]=await done;if(rc!==0)throw Error('ffmpeg video '+rc);
  const audio=await page.evaluate(async()=>{
    const buf=await runClock.offline.startRendering(),count=buf.length,channels=2,bytes=new Uint8Array(44+count*channels*2),view=new DataView(bytes.buffer);
    const word=(offset,s)=>{for(let i=0;i<s.length;i++)bytes[offset+i]=s.charCodeAt(i);};
    word(0,'RIFF');view.setUint32(4,bytes.length-8,true);word(8,'WAVE');word(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,2,true);view.setUint32(24,44100,true);view.setUint32(28,176400,true);view.setUint16(32,4,true);view.setUint16(34,16,true);word(36,'data');view.setUint32(40,bytes.length-44,true);
    const left=buf.getChannelData(0),right=buf.getChannelData(1);let peak=0;
    for(let i=0;i<count;i++){for(let k=0;k<2;k++){const v=(k?right:left)[i];peak=Math.max(peak,Math.abs(v));view.setInt16(44+(i*2+k)*2,Math.max(-32767,Math.min(32767,Math.round(v*32767))),true);}}
    let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
    return {base64:btoa(binary),peak,trace:runClock.trace,stages:runClock.stages,result:__game.g.s.outcome,phase:__game.g.s.enemies.find(e=>e.type==='boss')?.phase};
  });
  const wav='work/film/'+name+'.wav';await writeFile(wav,Buffer.from(audio.base64,'base64'));
  const pieces=windows.map(([a,b],i)=>'[1:a]atrim=start='+a+':end='+b+',asetpts=PTS-STARTPTS[a'+i+']');
  const filter=pieces.join(';')+';'+windows.map((_,i)=>'[a'+i+']').join('')+'concat=n='+windows.length+':v=0:a=1[a]';
  execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',video,'-i',wav,'-filter_complex',filter,'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','96k','-movflags','+faststart',clips+'/'+name+'.mp4']);
  const {base64,...report}=audio;if(errors.length||!(report.peak>.001))throw Error(JSON.stringify({errors,peak:report.peak}));
  if(name==='gate'&&(report.trace.filter(e=>e[1]==='loot').length<2||!report.trace.some(e=>e[1]==='clear')))throw Error('The route must reach both the cleared room reward and the altar.');
  if(name==='heart'&&(report.result!=='win'||!report.trace.some(e=>e[1]==='phase')))throw Error('The arena film must reach phase two and the exit.');
  await writeFile(traces+'/'+name+'.json',JSON.stringify({name,seed:setup.s.seed,layout:setup.s.layout,windows,fps,frames,...report},null,2)+'\n');console.log(name,frames,report.peak,report.result);
  await page.close();
 }
}finally{await browser.close();}

