import test from 'node:test';
import assert from 'node:assert/strict';
import {generate} from '../src/world.js';
import {items,pool,unlocks} from '../src/content.js';
import {newRun,metaNew,buy,context,grant,harm,attackSpec,choose,interact,tick,barriers} from '../src/game.js';
import {blank,readSave,writeSave,closeRun,slot} from '../src/save.js';
function setup(){const w=generate(74),data=blank();data.run=newRun(w,data.meta);return {w,data,g:context(w,data.run,data.meta)};}
test('catalog and metaprogression persist without giving newly unlocked gear to an existing run',()=>{
 const {data,g}=setup();const count=k=>Object.values(items).filter(i=>i.kind===k).length;
 assert.deepEqual(['weapon','shield','spell','relic','use'].map(count),[12,2,4,26,6]);assert.equal(unlocks.length,15);
 data.meta.shards=90;assert.ok(buy(data.meta,'fang'));assert.ok(!buy(data.meta,'fang'));assert.ok(!g.s.lootPool.includes('fang'));assert.ok(pool(data.meta.unlocked).includes('fang'));assert.ok(!g.s.p.gear.includes('fang'));
});
test('atomic save preserves active encounter, hunt time, claimed loot and meta; terminal state closes run',()=>{
 const {g,data}=setup(),s=g.s;
 const room=g.w.nodes.find(n=>n.type==='battle');Object.assign(s.p,{x:room.x,z:room.z});tick(g,1/60);
 assert.equal(s.seal,room.id);s.hunt.left=34.125;
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 assert.ok(writeSave(storage,data));assert.deepEqual(readSave(storage).data.run,s);
 harm(g,s.p,5000);closeRun(data,s);writeSave(storage,data);assert.equal(readSave(storage).data.run,null);assert.equal(data.last.outcome,'loss');assert.equal(data.meta.runs,1);
 storage.setItem(slot,'{');assert.ok(readSave(storage).issue);assert.equal(storage.getItem(slot),'{');
});
test('reward is chosen once; weapon families have different strike profiles',()=>{
 const {g}=setup(),n=g.w.nodes.find(n=>n.type==='treasure');Object.assign(g.s.p,{x:n.x,z:n.z});g.s.now=n.id;assert.equal(interact(g),'loot');
 const choice=g.s.rooms[n.id].options[0];assert.ok(choose(g,choice));assert.ok(!choose(g,choice));
 const angles=[];for(const id of ['vigil','twins','slab','hammer','lance','cleaver']){grant(g.s,id);g.s.p.weapon=id;angles.push(attackSpec(g.s.p,false).arc);}assert.equal(new Set(angles).size,6);
});

