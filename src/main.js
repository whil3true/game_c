import {generate,clamp} from './world.js';
import {newRun,context,barriers,tick,strike,dodge,cast,consume,equip,interact,choose,buy} from './game.js';
import {readSave,slot,closeRun} from './save.js';
import {View} from './view.js';
import {Sound} from './audio.js';
import {UI} from './ui.js';
const canvas=document.querySelector('#world'),notice=document.querySelector('#notice');
const stored=(()=>{try{return window.localStorage;}catch{return null;}})();
const systemLang=navigator.language?.startsWith('en')?'en':'ru',loaded=readSave(stored,systemLang);
class App{
 constructor(){
  this.data=loaded.data;this.lastStored=loaded.raw;this.storageFault=!!loaded.issue;this.mode='menu';this.parent='menu';this.down=new Set();this.ui=new UI(this);
  this.view=new View(canvas,this.data.settings);this.audio=new Sound(this.data.settings);this.attract();this.ui.draw();this.listen();this.last=performance.now();this.acc=0;this.nextSave=0;this.hudClock=0;this.startLoop();
  if(this.storageFault)this.storageWarning();
 }
 attract(){const w=generate(81917);this.g=context(w,newRun(w,{unlocked:[]}),this.data.meta);this.g.s.p.pitch=-.14;}
 storageWarning(){notice.textContent=this.ui.t('Локальное сохранение недоступно или повреждено. Этот сеанс работает в памяти.','Local save is unavailable or damaged. This session uses memory.');}
 save(){
  if(this.storageFault){this.storageWarning();return false;}
  try{
    if(stored.getItem(slot)!==this.lastStored){this.syncStorage();return false;}
    const raw=JSON.stringify(this.data);stored.setItem(slot,raw);this.lastStored=raw;return true;
  }catch{this.storageFault=true;this.storageWarning();return false;}
 }
 syncStorage(){
  const current=readSave(stored,systemLang);
  if(current.issue){this.storageFault=true;this.storageWarning();return;}
  if(current.raw===this.lastStored)return;
  this.mode='menu';this.parent='menu';this.down.clear();this.audio.pause();if(document.pointerLockElement)document.exitPointerLock();
  this.data=current.data;this.lastStored=current.raw;this.view.settings=this.audio.s=this.data.settings;this.view.configure();this.attract();this.ui.draw();
  notice.textContent=this.ui.t('Сохранение обновлено в другой вкладке. Открыта актуальная запись.','Another tab updated the save. The latest record is loaded.');
 }
 seed(){const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0];}
 start(fresh){
  if(fresh){const w=generate(this.seed());this.data.run=newRun(w,this.data.meta);this.g=context(w,this.data.run,this.data.meta);}
  else{if(!this.data.run)return;const w=generate(this.data.run.seed,this.data.run.layout??1);this.g=context(w,this.data.run,this.data.meta);}
  this.nextSave=this.g.s.time+2;this.save();this.resume();
 }
 show(mode,parent=this.mode){
  this.down.clear();this.ui.keyPick=null;this.parent=parent;this.mode=mode;this.g.s.p.blocking=false;
  if(document.pointerLockElement)document.exitPointerLock();this.audio.pause();
  if(this.data.run===this.g.s)this.save();this.ui.draw();
 }
 resume(){
  this.mode='play';if(!this.storageFault)notice.textContent='';this.down.clear();this.ui.keyPick=null;this.acc=0;this.last=performance.now();this.ui.draw();this.audio.start();
  try{const req=canvas.requestPointerLock?.();if(req?.catch)req.catch(()=>{this.dragLook=true;});}catch{this.dragLook=true;}
 }
 back(){const f=this.mode;
  if(f==='pause'){this.resume();return;}
  if(['settings','guide','inventory','map'].includes(f)&&this.parent==='pause'){this.show('pause','play');return;}
  if((['inventory','map','loot'].includes(f)||this.parent==='play')&&this.data.run===this.g.s){this.resume();return;}
  this.show('menu','menu');
 }
 action(act,id){
  const d=this.data,g=this.g;
  switch(act){
   case 'lang':d.settings.lang=d.settings.lang==='ru'?'en':'ru';this.save();this.ui.draw();break;
   case 'full':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});break;
   case 'menu':this.show('menu','menu');break;
   case 'new':if(d.run)this.show('replace','menu');else this.start(true);break;
   case 'confirmnew':this.start(true);break;
   case 'continue':this.start(false);break;
   case 'quit':this.save();this.attract();this.show('menu','menu');break;
   case 'resume':this.resume();break;
   case 'back':this.back();break;
   case 'tab':this.ui.tab=id;this.ui.draw();break;
   case 'equip':equip(g,id);this.save();this.ui.draw();break;
   case 'buy':if(buy(d.meta,id)){this.save();this.ui.draw();}break;
   case 'choose':if(choose(g,id)){this.save();this.resume();}break;
   case 'rebind':this.ui.keyPick=id;this.ui.draw();break;
   default:if(['pause','guide','settings','map','inventory','archive'].includes(act))this.show(act);
  }
 }
 bind(code){const key=this.ui.keyPick;if(!key)return false;const keys=this.data.settings.keys,conflict=Object.keys(keys).find(k=>keys[k]===code&&k!==key);if(conflict)keys[conflict]=keys[key];keys[key]=code;this.ui.keyPick=null;this.save();this.ui.draw();return true;}
 input(){const keys=this.data.settings.keys,held=k=>this.down.has(keys[k]);return {x:Number(held('right'))-Number(held('left')),z:Number(held('forward'))-Number(held('back')),run:held('run'),block:held('block')};}
 press(code){
  const key=Object.keys(this.data.settings.keys).find(k=>this.data.settings.keys[k]===code);
  if(this.mode!=='play'){
    if(this.mode!=='menu'&&(code==='Escape'||key==='pause'||key===this.mode)){this.back();return true;}return false;
  }
  this.down.add(code);if(!key)return false;
  switch(key){case 'light':strike(this.g);break;case 'heavy':strike(this.g,true);break;case 'roll':dodge(this.g,this.input());break;case 'cast':cast(this.g);break;case 'heal':consume(this.g,'flask');break;case 'use':consume(this.g,this.g.s.p.quick);break;
    case 'interact':{const v=interact(this.g);if(v==='loot')this.show('loot','play');break;}
    case 'inventory':case 'map':case 'pause':this.show(key,'play');break;}
  return true;
 }
 listen(){
  this.ui.el.addEventListener('click',ev=>{const b=ev.target.closest('button[data-act]');if(!b||b.disabled)return;this.action(b.dataset.act,b.dataset.id);});
  this.ui.el.addEventListener('input',ev=>{const el=ev.target,k=el.dataset.set;if(!k)return;
    const s=this.data.settings;if(el.type==='range'){s[k]=Number(el.value);el.nextElementSibling.textContent=Math.round(s[k]*100)+'%';}
    else if(el.type==='checkbox')s[k]=el.checked;else s[k]=el.value;
    if(k==='quality'){s.shadows=s.quality!=='low';s.effects=s.quality!=='low';s.scale=s.quality==='low'?.85:1;}
    this.audio.levels();this.view.configure();this.save();if(k==='lang'||k==='quality')this.ui.draw();
  });
  document.addEventListener('keydown',e=>{if(this.ui.keyPick){e.preventDefault();this.bind(e.code);return;}if(e.repeat){if(this.mode==='play')e.preventDefault();return;}if(this.press(e.code))e.preventDefault();});
  document.addEventListener('keyup',e=>this.down.delete(e.code));
  document.addEventListener('mousedown',e=>{if(this.ui.keyPick){e.preventDefault();e.stopPropagation();this.bind('Mouse'+e.button);return;}if(this.mode==='play'){e.preventDefault();this.press('Mouse'+e.button);if(!document.pointerLockElement&&canvas.requestPointerLock)canvas.requestPointerLock()?.catch?.(()=>{});}},true);
  document.addEventListener('mouseup',e=>this.down.delete('Mouse'+e.button));
  document.addEventListener('mousemove',e=>{if(this.mode!=='play'||!document.pointerLockElement&&!e.buttons)return;const p=this.g.s.p,f=this.data.settings.sensitivity*.0026;p.yaw-=e.movementX*f;p.pitch=clamp(p.pitch+e.movementY*f*.75,-.21,.87);});
  window.addEventListener('contextmenu',e=>e.preventDefault());
  document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement&&this.mode!=='play'){this.hadLock=false;document.exitPointerLock();return;}if(!document.pointerLockElement&&this.mode==='play'&&this.hadLock)this.show('pause','play');this.hadLock=!!document.pointerLockElement;});
  window.addEventListener('storage',e=>{if(e.key===slot||e.key===null)this.syncStorage();});
  const hide=()=>{if(this.mode==='play')this.show('pause','play');};
  window.addEventListener('blur',hide);document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();});window.addEventListener('pagehide',()=>{if(this.data.run===this.g.s){if(this.g.s.outcome)closeRun(this.data,this.g.s);this.save();}});
  window.addEventListener('resize',()=>{this.view.resize();if(this.mode==='map')this.ui.map();});
 }
 startLoop(){
  const loop=now=>{
    const elapsed=Math.max(0,(now-this.last)/1000),dt=Math.min(elapsed,.24);this.last=now;
    if(elapsed>8&&this.mode==='play')this.show('pause','play');
    const play=this.mode==='play',g=this.g;
    if(play){
      this.acc+=elapsed;const input=this.input();while(this.acc>=1/60&&!g.s.outcome){tick(g,1/60,input);this.acc-=1/60;}
      for(const e of g.events){this.view.event(e,g);this.audio.event(e,g);}g.events.length=0;this.audio.update(g);
      if(g.s.outcome){closeRun(this.data,g.s);this.save();this.show('result','menu');}
      else{
        if(g.s.dirty||g.s.time>=this.nextSave){g.s.dirty=false;this.nextSave=g.s.time+2;this.save();}
        this.hudClock-=dt;if(this.hudClock<=0){this.ui.refresh();this.hudClock=.085;}
      }
    }
    const menu=this.mode==='menu'||this.mode==='replace'||(this.parent==='menu'&&['guide','settings','archive'].includes(this.mode));
    // Paused screens reuse the last image. Repaint on camera/setting changes and resize.
    const visualKey=[this.mode,this.view.texVersion,innerWidth,innerHeight,this.data.settings.quality,this.data.settings.brightness,this.data.settings.scale,this.data.settings.shadows].join('/');
    if(play||this.lastVisual!==visualKey){this.view.render(g,play?dt:0,menu);this.lastVisual=visualKey;}
    document.querySelector('#wound').style.opacity=this.view.flash>0&&this.data.settings.post?String(this.view.flash*1.7):'0';
    requestAnimationFrame(loop);
  };requestAnimationFrame(loop);
 }
}
try{const app=new App();if(__GAME_QA__)window.__game=app;}
catch(e){console.error(e);document.querySelector('#ui').innerHTML='<div class="fatal"><h1>Game C</h1><p>Для запуска нужен WebGL 2. Проверьте аппаратное ускорение браузера.</p><p>WebGL 2 is required. Check your browser’s hardware acceleration.</p></div>';}

