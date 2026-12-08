import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,dist,bearing} from '../src/world.js';
import {newRun,metaNew,context,tick,grant,consume,strike,dodge,harm,interact,choose,lampStrength,sensedSecrets} from '../src/game.js';
import {itemTier} from '../src/content.js';
function arena(ids=[]){
 const w=generate(12),s=newRun(w,metaNew()),g=context(w,s,metaNew()),n=w.nodes.find(n=>n.type==='junction'),p=s.p;
 Object.assign(p,{x:n.x,z:n.z,face:0,yaw:0,pitch:0});s.now=n.id;s.entered=true;s.hunt.eligible=false;
 const e=s.enemies.find(v=>v.type==='soldier');Object.assign(e,{home:n.id,x:n.x,z:n.z+1.6,state:'idle',roam:false,root:50,hp:2000,max:2000});s.enemies=[e];
 for(const id of ids)grant(s,id);return {w,s,g,n,p,e};
}
const run=(g,k,input={})=>{for(let i=0;i<k;i++)tick(g,1/60,input);};
function damage(ids,{heavy=false,finisher=false,low=false}={}){
 const {g,p,e}=arena(ids);if(low)p.hp=18;if(finisher){p.combo=1;p.chain=.5;}strike(g,heavy);
 run(g,Math.ceil((p.act.wind+.10)*60));return {total:2000-e.hp,burn:e.fire};
}
test('finisher, glass, low-health, cursed, heavy and burning modifiers match their conditions',()=>{
 const base=damage([]).total;
 assert.ok(Math.abs(damage(['thorn']).total/base-1.3)<.001);
 assert.ok(Math.abs(damage(['bite'],{low:true}).total/base-1.3)<.001);assert.equal(damage(['bite']).total,base);
 assert.ok(Math.abs(damage(['chain'],{finisher:true}).total/damage([],{finisher:true}).total-1.4)<.001);
 assert.ok(Math.abs(damage(['anvil'],{heavy:true}).total/damage([],{heavy:true}).total-1.28)<.001);
 assert.equal(damage(['coal']).burn,0);assert.ok(damage(['coal'],{heavy:true}).burn>0);
 const burn=ids=>{const {g,e}=arena(ids);e.fire=3;run(g,60);return 2000-e.hp;};assert.ok(Math.abs(burn(['salt'])/burn([])-1.7)<.001);
});
test('light, hidden niches, detection, defense, dodge, movement and healing relics alter the actual simulation',()=>{
 const {g,w,p,e}=arena();const strength=lampStrength(p);grant(g.s,'wick');assert.equal(lampStrength(p),strength*1.55);
 Object.assign(p,{x:w.secrets[0].x+3,z:w.secrets[0].z});assert.equal(sensedSecrets(w,p).length,0);grant(g.s,'chalk');assert.ok(sensedSecrets(w,p).includes(w.secrets[0]));
 const sight=ids=>{const a=arena(ids);const link=a.w.nodes[a.n.links[0]],angle=bearing(a.n,link);Object.assign(a.e,{root:0,roam:true,x:a.p.x+12*Math.sin(angle),z:a.p.z+12*Math.cos(angle),alert:0});run(a.g,1);return a.e.alert;};
 assert.ok(sight([])>0);assert.equal(sight(['ash']),0);
 const st=(ids,input)=>{const a=arena(ids);a.p.st=input.run?95:30;run(a.g,45,input);return a.p.st;};
 assert.ok(st(['spring'],{})>st([],{}));assert.ok(st(['sandal'],{run:true,z:1})>st([],{run:true,z:1}));
 const roll=ids=>{const a=arena(ids);dodge(a.g);a.p.act.t=.35;harm(a.g,a.e,10);return [a.p.st,a.p.hp];};
 assert.ok(roll(['moth'])[0]>roll([])[0]);assert.equal(roll(['feather'])[1],100);assert.equal(roll([])[1],90);
 const armor=arena(['scale']);harm(armor.g,armor.e,20);assert.equal(armor.p.hp,83);
 const vial=arena(['vial']);vial.p.hp=10;consume(vial.g,'flask');assert.equal(vial.p.hp,60);
});
test('room currency is unique, river coin adds two, and deeper reliquaries favour higher tiers',()=>{
 const clear=ids=>{const a=arena(ids),n=a.w.nodes.find(n=>n.type==='battle');a.s.seal=n.id;a.s.rooms[n.id].status='sealed';run(a.g,1);const value=a.g.meta.shards;run(a.g,2);assert.equal(a.g.meta.shards,value);return value;};assert.equal(clear(['river'])-clear([]),2);
 let shallow=0,deep=0;const a=arena(),r=a.w.nodes.find(n=>n.type==='treasure');a.s.now=r.id;a.s.p.x=r.x;a.s.p.z=r.z;
 for(let seed=0;seed<180;seed++){
  a.s.seed=seed;let outer;
  for(const d of [0,2]){r.depth=d;a.s.rooms[r.id].options=[];interact(a.g);const value=a.s.rooms[r.id].options.reduce((v,id)=>v+itemTier(id),0);if(d){assert.ok(value>=outer);deep+=value;}else{outer=value;shallow+=value;}}
 }
 assert.ok(deep>shallow,JSON.stringify({deep,shallow}));
});

