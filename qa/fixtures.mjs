import {generate,bearing,dist,paths,visible} from '../src/world.js';
import {newRun,metaNew,context,tick,huntSite,grant,barriers} from '../src/game.js';
// QA-only: prepare reproducible encounter snapshots. Never linked by the production entry.
export function fixture(name,seed=81917){
 const w=generate(seed),s=newRun(w,metaNew()),g=context(w,s,metaNew()),p=s.p;
 const place=(n,x,z,face)=>{Object.assign(p,{x,z,yaw:face,face,pitch:.055});s.now=n.id;if(!s.seen.includes(n.id))s.seen.push(n.id);};
 if(name==='entry')return s;
 s.entered=true;s.goal='heart';s.time=92;s.hint='fork';
 const gate=w.nodes[w.gate],first=w.nodes[gate.links.find(id=>w.nodes[id].type==='battle')];
 if(name==='fork'){
   const inDoor=gate.doors.find(d=>d.id===w.start),out=gate.doors.find(d=>d.id===first.id);
   place(gate,inDoor.mid.x*.84+gate.x*.16,inDoor.mid.z*.84+gate.z*.16,bearing(inDoor.mid,{x:gate.x*.58+out.mid.x*.42,z:gate.z*.58+out.mid.z*.42}));
 }else if(name==='combat'||name==='block'||name==='roll'){
   const n=w.nodes.find(n=>n.type==='battle'&&n.depth===1&&n.links.length>=2),door=n.doors[0];
   place(n,n.x+(door.mid.x-n.x)*.79,n.z+(door.mid.z-n.z)*.79,bearing(door.mid,n));tick(g,1/60);
   const foes=s.enemies.filter(e=>e.home===n.id&&!e.roam);
   const target=foes[0];p.yaw=p.face=bearing(p,n);Object.assign(target,{face:bearing(target,p),aim:bearing(target,p),state:'wind',timer:.3,wind:.81});p.pitch=.085;
   if(name==='block')p.blocking=true;
 }else if(name==='altar'){
   const n=w.nodes[gate.links.find(id=>w.nodes[id].type==='altar')],door=n.doors[0],fac=bearing(door.mid,n);
   place(n,n.x-Math.sin(fac)*2.65,n.z-Math.cos(fac)*2.65,fac);p.pitch=.20;
 }else if(name==='watch'){
   const n=w.nodes.find(n=>n.type==='junction'&&n.depth===1&&n.links.some(id=>w.nodes[id].type==='junction'));
   const target=w.nodes[n.links.find(id=>w.nodes[id].type==='junction')],fac=bearing(n,target);
   place(n,n.x,n.z,fac);p.pitch=.025;
   const source=s.enemies.find(e=>e.roam);Object.assign(source,{type:'guardian',x:p.x+Math.sin(fac)*8,z:p.z+Math.cos(fac)*8,state:'idle',face:fac+Math.PI,hp:1,max:1,opacity:1});
   Object.assign(s.hunt,{eligible:true,stage:'chase',left:49,node:n.id,last:{x:p.x,z:p.z}});
 }else if(name.startsWith('boss')){
   const n=w.nodes[w.boss],door=n.doors[0],fac=bearing(door.mid,n),range=name==='boss-approach'?n.radius+2.6:name==='boss-1'?11.7:9.5;
   place(n,n.x-Math.sin(fac)*range,n.z-Math.cos(fac)*range,fac);p.pitch=-.068;
   if(name!=='boss-approach'){tick(g,1/60);const b=s.enemies.find(e=>e.type==='boss');Object.assign(b,{state:'wind',aim:bearing(b,p),face:bearing(b,p),wind:1.16,timer:.42});
     if(name==='boss-2'){b.phase=2;b.hp=b.max*.43;b.mode=2;b.attack=5;}}
 }
 s.dirty=false;return s;
}

