import {pilot} from './pilot.js';
import {turn,bearing,dist} from '../src/world.js';
import {items} from '../src/content.js';
const app=()=>window.__game;
const held=new Set();
function event(code,down){
 const src=code.startsWith('Mouse')?new MouseEvent(down?'mousedown':'mouseup',{button:Number(code.slice(5)),bubbles:true}):new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true});
 document.dispatchEvent(src);
}
export function hold(k,needed){const code=app().data.settings.keys[k];if(needed===held.has(code))return;event(code,needed);if(needed)held.add(code);else held.delete(code);}
export function tap(k){const code=app().data.settings.keys[k];event(code,true);event(code,false);}
export function reset(){for(const code of held)event(code,false);held.clear();}
export function look(angle){
 const a=app(),diff=turn(angle-a.g.s.p.yaw),unit=a.data.settings.sensitivity*.0026,move=Math.round(-diff/unit);
 if(move)document.dispatchEvent(new MouseEvent('mousemove',{movementX:move,buttons:1,bubbles:true}));
}
export function drive(dec,pauseAtReward=false){
 const a=app(),i=dec.input;look(dec.aim);
 for(const [k,on] of [['forward',i.z>0],['back',i.z<0],['right',i.x>0],['left',i.x<0],['run',!!i.run],['block',!!i.block]])hold(k,on);
 if(!dec.act)return;
 tap(dec.act==='interact'?'interact':dec.act);
 if(dec.act==='interact'&&a.mode==='loot'&&dec.reward==='auto'&&!pauseAtReward)claimReward();
}
export function claimReward(){
   const a=app(),s=a.g.s,p=s.p,opts=s.rooms[s.now].options;
   const id=(p.hp<75&&opts.includes('heal')?'heal':null)||(['slab','lance','hammer','flask','scale','briar','anvil','root'].find(v=>opts.includes(v)))||opts[0];
   document.querySelector('[data-act=choose][data-id='+id+']').click();reset();
   if(['slab','hammer','lance'].includes(id)){
      tap('inventory');document.querySelector('[data-act=tab][data-id=weapon]').click();document.querySelector('[data-act=equip][data-id='+id+']').click();document.querySelector('[data-act=back]').click();
   }
   window.runClock.time=a.last;
}
export function startPilot(){return pilot(app().g);}
export {dist,bearing};

export {director} from './episodes.js';
