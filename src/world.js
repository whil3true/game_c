export const TAU = Math.PI * 2;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const bearing = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
export const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
export function random(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let v = Math.imul(s ^ s >>> 15, 1 | s);
    v = v + Math.imul(v ^ v >>> 7, 61 | v) ^ v;
    return ((v ^ v >>> 14) >>> 0) / 4294967296;
  };
}
export function shuffle(items, rng) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function paths(world, start, allowed = () => true) {
  const keys = [start], prev = new Map([[start, -1]]), steps = new Map([[start, 0]]);
  for (let i = 0; i < keys.length; i++) {
    for (const id of world.nodes[keys[i]].links) {
      if (prev.has(id) || !allowed(id)) continue;
      prev.set(id, keys[i]); steps.set(id, steps.get(keys[i]) + 1); keys.push(id);
    }
  }
  return {keys, prev, steps};
}
export function route(world, a, b, allowed) {
  if (a === b) return [a];
  const {prev} = paths(world, a, allowed);
  if (!prev.has(b)) return [];
  const result = [b];
  while (result.at(-1) !== a) result.push(prev.get(result.at(-1)));
  return result.reverse();
}
export const sealedType = t => t === 'battle' || t === 'elite' || t === 'boss';
export const protectedType = t => ['haven','treasure','boss','outside'].includes(t);
const firstLayout=[10,14,18,22,26,30];
const extendedLayout=[...firstLayout,34,38];
export const siteCount=layout=>(layout===1?firstLayout:extendedLayout).reduce((a,b)=>a+b,2);
function plan(seed,layout) {
  const counts=layout===1?firstLayout:extendedLayout,lastRing=counts.length-1;
  const rng = random(seed), nodes = [], rings = [], edges = [];
  const add = (x,z,ring,type) => {
    const n = {id:nodes.length,x,z,ring,depth:ring < 0 ? 3 : ring >= Math.floor(counts.length*.68) ? 0 : ring >= 2 ? 1 : 2,type,links:[]};
    nodes.push(n); return n;
  };
  const boss = add(0,0,-1,'boss');
  function join(a,b) {if (a.links.includes(b.id)) return; a.links.push(b.id); b.links.push(a.id); edges.push([a.id,b.id]);}
  for (let r=0; r<counts.length; r++) {
    const ring=[], radius=39+r*33, phase=r===lastRing ? 0 : (rng()-.5)*.4;
    for(let i=0;i<counts[r];i++) {
      const angle=(i+(i===0&&r===lastRing ? 0 : (rng()-.5)*.25))*TAU/counts[r]+phase;
      ring.push(add(Math.sin(angle)*radius,Math.cos(angle)*radius,r,'junction'));
    }
    rings.push(ring);
  }
  const gate=rings.at(-1)[0], outside=add(0,gate.z+24,lastRing,'outside'); gate.type='gate';
  const world={seed,layout,lastRing,nodes,edges,boss:boss.id,gate:gate.id,start:outside.id};
  const candidates=[];
  for(const [r,ring] of rings.entries()) {
    for(const [i,n] of ring.entries()) {
      candidates.push({a:n,b:ring[(i+1)%ring.length],weight:rng()*.93});
      if(r+1<rings.length) {
        const near=rings[r+1].reduce((a,b)=>dist(n,a)<dist(n,b)?a:b);
        candidates.push({a:n,b:near,weight:rng()+.29});
      }
    }
  }
  const group=nodes.map(n=>n.id);
  const root=i=>group[i]===i ? i : group[i]=root(group[i]);
  function connect(a,b) {if(root(a.id)===root(b.id)) return false;group[root(a.id)]=root(b.id);join(a,b);return true;}
  connect(gate,rings[lastRing][1]);connect(gate,rings[lastRing].at(-1));join(gate,outside);
  const unused=[];
  for(const c of candidates.sort((a,b)=>a.weight-b.weight)) if(!connect(c.a,c.b)&&!c.a.links.includes(c.b.id)) unused.push(c);
  for(const {a,b} of shuffle(unused,rng).slice(0,layout===1?7:11)) join(a,b);
  const steps=paths(world,gate.id).steps;
  const heartEntry=rings[0].reduce((a,b)=>steps.get(a.id)>steps.get(b.id)?a:b);
  join(heartEntry,boss);
  const path=route(world,gate.id,boss.id);
  const first=rings[lastRing][1]; first.type='battle'; rings[lastRing].at(-1).type='altar';
  const bag=shuffle(nodes.filter(n=>n.type==='junction'),rng);
  for(const [t,count] of [['secret',5],['haven',5],['treasure',9],['altar',8],['elite',7],['battle',19]]) {
    let used=0;
    for(const n of bag) {
      if(n.type!=='junction'||(t==='secret'&&n.links.length!==1)||(t==='elite'&&n.ring===lastRing)) continue;
      n.type=t;if(++used>=Math.round(count*(layout===1?1:1.60))) break;
    }
  }
  // Alternate required fights and quieter discoveries along the long route.
  for(let i=4;i<path.length-2;i+=5) if(nodes[path[i]].type==='junction') nodes[path[i]].type='battle';
  for(const n of nodes) {
    n.variant=Math.floor(rng()*10000);
    n.radius=({boss:23,outside:10,gate:8,battle:10.4,elite:10.1,altar:7.7,haven:8.2,treasure:8.3,secret:6.4})[n.type]??6.3;
  }
  // Keep the seeded graph and content rolls independent of the metric floor plan.
  if (layout===3) {
    for (const n of nodes) {
      if (n.type==='outside') { n.z=gate.z+33; continue; }
      if (n.ring<0) continue;
      const scale=(76+38*n.ring)/(39+33*n.ring);
      n.x*=scale; n.z*=scale;
    }
    for (const n of nodes) {
      const roomSize={boss:35, outside:11.5, gate:12, battle:17+n.variant%4,
        elite:19+n.variant%3, altar:13.6, haven:14.5, treasure:13.4, secret:11.2};
      const closest=Math.min(...nodes.filter(v=>v!==n).map(v=>dist(n,v)));
      n.radius=Math.min(roomSize[n.type]??(15+n.variant%3*.55), closest*.5-2);
    }
  }
  return world;
}
const point=(n,r,a)=>({x:n.x+r*Math.cos(a),z:n.z+r*Math.sin(a)});
function halfPassage(world,a,b) {
  const types=[a.type,b.type];
  if (world.layout!==3) return types.includes('outside')?3.25:2.75;
  if (types.includes('outside')) return 6;
  if (types.includes('boss')||types.includes('elite')) return 5.6;
  return 5;
}

// Offset the back of each wall into stone. Shared outer corners also close the
// return from a polygonal chamber into its straight corridor.
function backsOfWalls(segments) {
  const corners=new Map();
  for (const s of segments) {
    const sign=s.kind==='passage'?1:-1, len=dist(s.a,s.b);
    s.normal={x:sign*(s.a.z-s.b.z)/len,z:sign*(s.b.x-s.a.x)/len};
    for (const p of [s.a,s.b]) {
      if (!corners.has(p)) corners.set(p,[]);
      corners.get(p).push(s);
    }
  }
  for (const [p,[a,b]] of corners) {
    const u=a.normal,v=b.normal,det=u.x*v.z-u.z*v.x;
    const dx=Math.abs(det)>.001?(a.thickness*v.z-b.thickness*u.z)/det:u.x*a.thickness;
    const dz=Math.abs(det)>.001?(u.x*b.thickness-v.x*a.thickness)/det:u.z*a.thickness;
    const limit=Math.min(1,1.8*Math.max(a.thickness,b.thickness)/Math.hypot(dx,dz));
    const corner={x:p.x+dx*limit,z:p.z+dz*limit};
    for (const s of [a,b]) s[s.a===p?'outerA':'outerB']=corner;
  }
}
function titanStructure(world,passages,wall) {
  const solid=[];
  function masonry(segments,height,thickness) {
    for (const s of segments) { Object.assign(s,{height,thickness}); solid.push(s); }
  }
  function support(list,p,owner,radius,height,role) {
    const s=wall(p,p,owner,'pier',radius);
    Object.assign(s,{height,role}); list.push(s);
  }
  function arch(list,center,dx,dz,half,height,owner,role) {
    const r=role==='gate'?2.35:role==='heart'?1.85:1.45;
    const spring=height*(role==='gate'?.57:.62);
    for (const sign of [-1,1]) {
      const at=sign*(half+r-(role==='gate'?1.25:.90));
      support(list,{x:center.x+dx*at,z:center.z+dz*at},owner,r,spring,'jamb');
    }
    return {center,dx,dz,half,spring,height,role};
  }
  for (const n of world.nodes) {
    n.supports=[]; n.arches=[];
    const h=n.type==='outside'?1.35:n.type==='boss'?39:26+n.depth*3+n.variant%4;
    masonry(n.walls,h, n.type==='outside'?4:4.5+n.depth*.75);
    if (n.type==='outside') continue;
    for (const [i,s] of n.walls.entries()) {
      if ((i+n.variant)%3!==0||dist(s.a,s.b)<3.8) continue;
      support(n.supports,{x:(s.a.x+s.b.x)/2,z:(s.a.z+s.b.z)/2},n.id,1.45,h-.7,'buttress');
    }
    for (const d of n.doors) {
      const entry=n.type==='gate'&&d.id===world.start;
      if (!entry&&['gate','junction','secret'].includes(n.type)) continue;
      const len=dist(d.left,d.right),role=entry?'gate':n.type==='boss'?'heart':n.type;
      n.arches.push(arch(n.supports,d.mid,(d.right.x-d.left.x)/len,(d.right.z-d.left.z)/len,
        len/2,entry?24:role==='heart'?22:16+n.depth*1.5,n.id,role));
      d.bar.height=n.arches.at(-1).height;
    }
    if (['altar','haven','treasure','secret'].includes(n.type)) wall(n,n,n.id,'furniture',.82);
  }
  for (const pass of passages) {
    const a=world.nodes[pass.a],b=world.nodes[pass.b],ext=a.type==='outside'||b.type==='outside';
    const depth=Math.min(a.depth,b.depth),h=ext?1.35:26+depth*3;
    masonry(pass.walls,h,ext?4:4.5+depth*.75);
    pass.supports=[];pass.arches=[];
    const [left,right]=pass.walls, len=dist(left.a,left.b), width=dist(left.a,right.b);
    if (!ext&&len>=8) {
      const count=Math.max(1,Math.floor(len/12));
      for (let i=0;i<count;i++) {
        const t=(i+.5)/count;
        const center={x:(left.a.x+right.b.x)/2+(left.b.x-left.a.x)*t,
          z:(left.a.z+right.b.z)/2+(left.b.z-left.a.z)*t};
        pass.arches.push(arch(pass.supports,center,(left.a.x-right.b.x)/width,
          (left.a.z-right.b.z)/width,width/2,15+depth*1.5,a.id,'gallery'));
      }
    }
  }
  backsOfWalls(solid);
}
function construct(world) {
  const walls=[], passages=[], bucket=new Map();
  function wall(a,b,owner,kind='wall',radius=0) {
    const s={a,b,owner,kind,radius}; walls.push(s);
    for(let x=Math.floor((Math.min(a.x,b.x)-radius)/12);x<=Math.floor((Math.max(a.x,b.x)+radius)/12);x++)
      for(let z=Math.floor((Math.min(a.z,b.z)-radius)/12);z<=Math.floor((Math.max(a.z,b.z)+radius)/12);z++){
        const key=x+','+z;if(!bucket.has(key)) bucket.set(key,[]);bucket.get(key).push(s);
      }
    return s;
  }
  for(const n of world.nodes) {
    const doors=n.links.map(id=>({id,angle:(Math.atan2(world.nodes[id].z-n.z,world.nodes[id].x-n.x)+TAU)%TAU})).sort((a,b)=>a.angle-b.angle);
    if(doors.length>1){
      const gap=Math.min(...doors.map((d,i)=>(doors[(i+1)%doors.length].angle-d.angle+TAU)%TAU));
      const halfWidth=Math.max(...doors.map(d=>halfPassage(world,n,world.nodes[d.id])));
      n.radius=Math.max(n.radius,halfWidth/Math.sin(Math.min(1.45,gap*.47)));
    }
    n.doors=doors;n.rim=[];n.walls=[];
    for(const d of doors) {
      const w=halfPassage(world,n,world.nodes[d.id]);
      d.arc=Math.asin(w/n.radius);
      d.left=point(n,n.radius,d.angle-d.arc);d.right=point(n,n.radius,d.angle+d.arc);
      d.mid={x:(d.left.x+d.right.x)/2,z:(d.left.z+d.right.z)/2};
      d.bar={a:d.left,b:d.right,owner:n.id,kind:'seal'};
    }
    for(let i=0;i<doors.length;i++) {
      const d=doors[i],next=doors[(i+1)%doors.length],start=d.angle+d.arc;
      const span=(next.angle-next.arc-start+TAU)%TAU;
      n.rim.push(d.left,d.right);let last=d.right;
      const sections=Math.max(1,Math.ceil(span/(n.type==='boss'?.17:.60)));
      for(let j=1;j<=sections;j++) {
        const end=j===sections ? next.left : point(n,n.radius,start+span*j/sections);
        n.walls.push(wall(last,end,n.id)); if(j<sections)n.rim.push(end);last=end;
      }
    }
  }
  for(const [a,b] of world.edges) {
    const na=world.nodes[a],nb=world.nodes[b],da=na.doors.find(d=>d.id===b),db=nb.doors.find(d=>d.id===a);
    const rim=[da.left,da.right,db.left,db.right];
    passages.push({a,b,rim,walls:[wall(da.right,db.left,a,'passage'),wall(db.right,da.left,b,'passage')]});
  }
  if (world.layout===3) titanStructure(world,passages,wall);
  else legacySupports(world,passages,wall);
  // The exterior curtain is a continuous circular structure with one monumental breach.
  const outer=world.nodes.filter(n=>n.ring===world.lastRing&&n.type!=='outside').sort((a,b)=>(Math.atan2(a.x,a.z)+TAU)%TAU-(Math.atan2(b.x,b.z)+TAU)%TAU);
  for(let i=0;i<outer.length;i++){
    const n=outer[i],a=Math.atan2(n.x,n.z),left=turn(Math.atan2(outer[(i+outer.length-1)%outer.length].x,outer[(i+outer.length-1)%outer.length].z)-a)/2;
    const next=outer[(i+1)%outer.length],right=turn(Math.atan2(next.x,next.z)-a)/2;n.ramparts=[];
    const breach=world.layout===3?12.8/(world.nodes[world.gate].z+25):.061;
    const ranges=n.id===world.gate?[[a+left,-breach],[breach,a+right]]:[[a+left,a+right]];
    for(const [lo,hi] of ranges)for(let j=0;j<3;j++){
      const radius=world.nodes[world.gate].z+(world.layout===3?25:14);const pt=t=>({x:Math.sin(t)*radius,z:Math.cos(t)*radius});
      const s=wall(pt(lo+(hi-lo)*j/3),pt(lo+(hi-lo)*(j+1)/3),n.id,'curtain');
      n.ramparts.push(s);
      if(world.layout===3){
        const back=p=>({x:p.x*(radius-5)/radius,z:p.z*(radius-5)/radius});
        Object.assign(s,{height:32,thickness:5,outerA:back(s.a),outerB:back(s.b)});
        wall(s.outerA,s.outerB,n.id,'curtain');
        if(n.id===world.gate){
          if(j===0&&lo>0)wall(s.a,s.outerA,n.id,'curtain');
          if(j===2&&hi<0)wall(s.b,s.outerB,n.id,'curtain');
        }
      }
    }
  }
  const secrets=world.nodes.filter(n=>n.type==='secret');
  for(const n of secrets)n.hiddenWall={...n.doors[0].bar,kind:'secret'};
  const sightCells=new Map(world.nodes.map(n=>['n'+n.id,[]]));
  for(const [i,p] of passages.entries()){
    const corridor='c'+i;sightCells.set(corridor,[]);
    for(const [a,b] of [[p.a,p.b],[p.b,p.a]]){
      const door=world.nodes[a].doors.find(d=>d.id===b);
      sightCells.get('n'+a).push({key:corridor,door});
      sightCells.get(corridor).push({key:'n'+a,door});
    }
  }
  return Object.assign(world,{walls,passages,bucket,secrets,sightCells});
}
function legacySupports(world,passages,wall) {
  function pillar(s,t,offset,radius){
    const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z,len=Math.hypot(dx,dz);
    const pt={x:s.a.x+dx*t-dz*offset/len,z:s.a.z+dz*t+dx*offset/len};
    wall(pt,pt,s.owner,'pier',radius);
  }
  for(const n of world.nodes){
    for(const [i,s] of n.walls.entries())if(n.type!=='outside'&&(i+n.variant)%3===0&&dist(s.a,s.b)>2)pillar(s,.5,.36,.57);
    for(const d of n.doors)if(['battle','elite','boss','haven','treasure','altar'].includes(n.type)||n.type==='gate'&&d.id===world.start){
      const len=dist(d.left,d.right),side= n.type==='gate'?.88:.59;
      for(const delta of [-.42,len+.42])pillar(d.bar,delta/len,0,side);
    }
    if(['altar','haven','treasure','secret'].includes(n.type))wall(n,n,n.id,'furniture',.82);
  }
  for(const pass of passages)for(const s of pass.walls){
    const ext=world.nodes[pass.a].type==='outside'||world.nodes[pass.b].type==='outside';
    const count=Math.max(1,Math.floor(dist(s.a,s.b)/6.2));
    for(let i=0;i<count;i++)pillar(s,(i+.5)/count,ext?0:-.32,.64);
  }
}
export function generate(seed,layout=3) {
  // Retain loops while rejecting seeds that give the heart a short approach.
  let w;
  for(let salt=0;salt<48;salt++) {
    w=plan((seed+Math.imul(salt,104729))>>>0,layout);
    if(route(w,w.start,w.boss).length>=(layout===1?19:29))break;
  }
  w.seed=seed;return construct(w);
}
export function nearest(world,p) {
  let best=world.nodes[0],distance=Infinity;
  for(const n of world.nodes) {const d=(n.x-p.x)**2+(n.z-p.z)**2;if(d<distance){distance=d;best=n;}}
  return best;
}
export function nearWalls(world,p,r=1) {
  const out=new Set();
  for(let x=Math.floor((p.x-r)/12);x<=Math.floor((p.x+r)/12);x++)
    for(let z=Math.floor((p.z-r)/12);z<=Math.floor((p.z+r)/12);z++)
      for(const s of world.bucket.get(x+','+z)||[])out.add(s);
  return out;
}
export function nearestOn(s,p) {
  const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z;
  const t=clamp(((p.x-s.a.x)*dx+(p.z-s.a.z)*dz)/(dx*dx+dz*dz||1),0,1);
  return {x:s.a.x+dx*t,z:s.a.z+dz*t};
}
export function move(world,p,dx,dz,r=.4,bars=[]) {
  const parts=Math.max(1,Math.ceil(Math.hypot(dx,dz)/Math.max(.15,r*.75)));
  for(let k=0;k<parts;k++) {
    p.x+=dx/parts;p.z+=dz/parts;
    for(const s of [...nearWalls(world,p,r+.60),...bars]) {
      const q=nearestOn(s,p),vx=p.x-q.x,vz=p.z-q.z,d=Math.hypot(vx,vz);
      const limit=r+(s.radius||(s.kind==='wall'||s.kind==='passage'?.47:0));
      if(d<limit&&d>.000001){p.x+=vx*(limit-d)/d;p.z+=vz*(limit-d)/d;}
    }
  }
}
export function visible(world,a,b,bars=[]) {
  const dx=b.x-a.x,dz=b.z-a.z;
  const mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2};
  for(const s of [...nearWalls(world,mid,Math.max(Math.abs(dx),Math.abs(dz))*.5+.1),...bars]) {
    if(s.kind==='pier'){
      const length2=dx*dx+dz*dz,t=((s.a.x-a.x)*dx+(s.a.z-a.z)*dz)/(length2||1);
      if(t>.002&&t<.998&&Math.hypot(a.x+dx*t-s.a.x,a.z+dz*t-s.a.z)<s.radius)return false;
      continue;
    }
    const ex=s.b.x-s.a.x,ez=s.b.z-s.a.z,den=dx*ez-dz*ex;
    if(Math.abs(den)<.00001)continue;
    const px=s.a.x-a.x,pz=s.a.z-a.z,t=(px*ez-pz*ex)/den,u=(px*dz-pz*dx)/den;
    if(t>.002&&t<.998&&u>=0&&u<=1)return false;
  }
  return true;
}

