import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {generate,dist,move} from '../src/world.js';
import {newRun,metaNew,context,tick,barriers} from '../src/game.js';
import {Sound} from '../src/audio.js';
import {blank,readSave} from '../src/save.js';

test('old six- and eight-ring saves retain their stone, collision, IDs and occupant coordinates',()=>{
  // Digests from the published generator at 7bf690f, including ordered wall endpoints and piers.
  const hashes=['ca3265eab7da286ed97865b0599fcd768b8a623e14910f450d7bd0bd0eca929c','64daa9c5d3ca8a9c19db6f7aa0853527dead699d7f3efa6ef1f3a966ff2033ca'];
  for(const layout of [1,2]){
    const world=generate(81917,layout),data=blank();
    assert.equal(createHash('sha256').update(JSON.stringify([world.nodes,world.edges,world.walls])).digest('hex'),hashes[layout-1]);
    data.run=newRun(world,data.meta);
    if(layout===1)delete data.run.layout;
    data.meta.shards=53;
    const loaded=readSave({getItem:()=>JSON.stringify(data)});
    assert.equal(loaded.issue,null);assert.deepEqual(loaded.data,data);
  }
});

test('titan jambs, chamber openings and opposite portal faces admit moving bodies across each link',()=>{
  for(let seed=1;seed<=24;seed++){
    const w=generate(seed);
    assert.equal(w.lastRing,7);assert.equal(w.layout,3);
    assert.ok(w.nodes[w.boss].radius*2>=60&&w.nodes[w.boss].radius*2<=80);
    for(const n of w.nodes){
      if(['battle','elite'].includes(n.type))assert.ok(n.radius*2>=30&&n.radius*2<=50);
      for(const s of n.walls){
        assert.ok(s.thickness>=4&&s.thickness<=8);
        if(n.type!=='outside')assert.ok(s.height>=25&&s.height<=40);
        assert.ok(Number.isFinite(s.outerA.x)&&Number.isFinite(s.outerB.z));
      }
      for(const a of n.arches)assert.ok(a.height>=15&&a.height<=25);
    }
    for(const pass of w.passages){
      const a=w.nodes[pass.a],b=w.nodes[pass.b];
      const da=a.doors.find(d=>d.id===b.id),db=b.doors.find(d=>d.id===a.id);
      const width=dist(da.left,da.right),len=dist(a,b),ux=(b.x-a.x)/len,uz=(b.z-a.z)/len;
      assert.ok(width>=8&&width<=12.000001);assert.ok(Math.abs(width-dist(db.left,db.right))<1e-8);
      for(const side of [-2.7,0,2.7]){
        const player={x:da.mid.x-ux*.9+uz*side,z:da.mid.z-uz*.9-ux*side};
        const goal={x:db.mid.x+ux*.9+uz*side,z:db.mid.z+uz*.9-ux*side};
        move(w,player,goal.x-player.x,goal.z-player.z,.47);
        assert.ok(dist(player,goal)<.04,`seed ${seed}, ${a.id} → ${b.id}, lane ${side}`);
      }
    }
  }
});

test('a sealed 70 m arena keeps a distant boss moving toward the player',()=>{
  const w=generate(74),s=newRun(w,metaNew()),g=context(w,s,metaNew()),n=w.nodes[w.boss];
  s.entered=true;s.seal=n.id;s.now=n.id;s.rooms[n.id].status='sealed';
  Object.assign(s.p,{x:n.x+27,z:n.z});
  const boss=s.enemies.find(e=>e.type==='boss');
  Object.assign(boss,{x:n.x-27,z:n.z,state:'idle'});
  const before=dist(boss,s.p);
  for(let i=0;i<120;i++)tick(g,1/60);
  assert.ok(dist(boss,s.p)<before-3);
  assert.ok(barriers(w,s).includes(n.doors[0].bar));
});

test('out-of-light movement plays on the spatial effects bus on the corresponding side',()=>{
  const sound=new Sound({}),tones=[];
  sound.on=true;sound.ctx={currentTime:1};sound.next=20;sound.tone=(...args)=>tones.push(args);
  const foe={x:8,z:0,move:2.8,hp:50,type:'knight'};
  const g={s:{p:{x:0,z:0,yaw:0,step:0},enemies:[foe]}};
  sound.update(g);assert.ok(tones.length>=2&&tones.every(t=>t[5]<-.9));
  tones.length=0;sound.ctx.currentTime+=1;g.s.p.yaw=Math.PI;
  sound.update(g);assert.ok(tones.every(t=>t[5]>.9));
  tones.length=0;foe.move=0;sound.ctx.currentTime+=1;sound.update(g);assert.equal(tones.length,0);
});
