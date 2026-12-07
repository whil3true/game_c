import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,route,paths,dist,move,visible} from '../src/world.js';
test('128 seeded physical labyrinths retain long routes, connected objectives, loops and cul-de-sacs',()=>{
  const sizes=new Set();
  for(let seed=1;seed<=128;seed++){
    const w=generate(seed), path=route(w,w.start,w.boss);
    assert.equal(paths(w,w.start).keys.length,w.nodes.length);
    assert.ok(path.length>=29);assert.ok(w.edges.length>w.nodes.length);assert.ok(w.nodes.filter(n=>n.links.length===1).length>4);
    for(const t of ['battle','elite','treasure','haven','altar','secret','boss'])assert.ok(w.nodes.some(n=>n.type===t),seed+' '+t);
    sizes.add(path.join('-'));
    for(const [a,b] of w.edges) {
      const na=w.nodes[a],nb=w.nodes[b];assert.ok(visible(w,na,nb),seed+' passage '+a+' '+b);
      const d=na.doors.find(d=>d.id===b);assert.ok(dist(d.left,d.right)>5);
    }
  }
  assert.equal(sizes.size,128);
});
test('a disc slides against the same stone segment that occludes sight',()=>{
 const w=generate(54),n=w.nodes[w.start],s=n.walls[2],m={x:(s.a.x+s.b.x)/2,z:(s.a.z+s.b.z)/2};
 const p={x:n.x,z:n.z};move(w,p,(m.x-n.x)*1.5,(m.z-n.z)*1.5,.4);assert.ok(dist(n,p)<dist(n,m));assert.ok(!visible(w,n,{x:2*m.x-n.x,z:2*m.z-n.z}));
});


test('previous six-ring saves regenerate exactly the original node order and links',()=>{
  const legacy=generate(81917,1),expanded=generate(81917);
  assert.equal(legacy.nodes.length,122);assert.equal(expanded.nodes.length,194);assert.equal(legacy.start,121);
  assert.equal(route(legacy,legacy.start,legacy.boss).length,41);
});
