import {generate, bearing, dist} from '../src/world.js';
import {newRun, metaNew, context, tick, strike} from '../src/game.js';

export const architectureScenes = ['gate', 'corridor', 'arch', 'hall', 'fight', 'emergence', 'eyes', 'lamp', 'heart'];
// The same seed, named sites, camera controls and combat poses run in both client versions.
export function architectureScene(name, layout) {
  const w = generate(81917, layout), meta = metaNew(), s = newRun(w, meta), g = context(w,s,meta);
  const p = s.p, gate = w.nodes[w.gate], hall = w.nodes[gate.links.find(id=>w.nodes[id].type==='battle')];
  const offset = (at, angle, forward, right=0) => ({
    x: at.x + Math.sin(angle)*forward + Math.cos(angle)*right,
    z: at.z + Math.cos(angle)*forward - Math.sin(angle)*right
  });
  const place = (node, at, yaw, pitch) => {
    Object.assign(p, at, {face:yaw, yaw, pitch});
    s.now=node.id;
    if (!s.seen.includes(node.id)) s.seen.push(node.id);
  };
  if (name==='gate') { p.z=w.nodes[w.start].z+4.6; p.pitch=-.20; return s; }
  s.entered=true; s.goal='heart'; s.time=92; s.hint='fork';
  if (name==='heart') {
    const n=w.nodes[w.boss], yaw=bearing(n.doors[0].mid,n);
    place(n,offset(n,yaw,-4.1),yaw-.18,-.21);
    tick(g,1/60);
    Object.assign(s.enemies.find(e=>e.type==='boss'),{state:'wind',mode:1,wind:1.16,timer:.47,face:yaw+Math.PI});
  } else if (name==='corridor') {
    const a=w.nodes[146], b=w.nodes[147], door=a.doors.find(d=>d.id===b.id);
    const yaw=bearing(a,b), mid={x:(door.mid.x+b.doors.find(d=>d.id===a.id).mid.x)/2,z:(door.mid.z+b.doors.find(d=>d.id===a.id).mid.z)/2};
    place(a,offset(mid,yaw,-3,dist(door.left,door.right)/2-1.6),yaw+.10,.12);
  } else if (name==='arch') {
    const d=hall.doors[0],yaw=bearing(d.mid,hall);
    place(w.nodes[d.id],offset(d.mid,yaw,-8.6,.6),yaw+.11,-.20);
  } else if (name==='lamp') {
    const n=w.nodes[gate.links.find(id=>w.nodes[id].type==='altar')],yaw=bearing(n.doors[0].mid,n);
    place(n,offset(n,yaw,-9.6),yaw+.24,.08);
  } else if (name==='eyes'||name==='emergence') {
    const n=w.nodes[146],yaw=bearing(n,w.nodes[147]);
    place(n,offset(n,yaw,-1.7),yaw+.32,.10);
    const foe=s.enemies.find(e=>e.type==='cult'&&e.roam);
    const distance=name==='eyes'?7.6:3.85;
    Object.assign(foe,offset(p,yaw,distance),{home:n.id,face:yaw+Math.PI,state:'idle',alert:4});
  } else {
    const d=hall.doors.find(d=>d.id===gate.id),yaw=bearing(d.mid,hall);
    if (name==='hall') {
      const wall=hall.walls.reduce((best,s)=>dist(s.a,s.b)>dist(best.a,best.b)?s:best);
      const shrine={x:(wall.a.x+wall.b.x)/2,z:(wall.a.z+wall.b.z)/2};
      const entrance=hall.doors.reduce((far,d)=>dist(d.mid,shrine)>dist(far.mid,shrine)?d:far);
      const at=offset(entrance.mid,bearing(entrance.mid,hall),2.6,.8);
      place(hall,at,bearing(at,shrine)+.16,.07);
      s.rooms[hall.id].status='clear';s.rooms[hall.id].claimed=true;
    } else {
      place(hall,offset(d.mid,yaw,3),yaw+.32,.12);
      tick(g,1/60);
      const foe=s.enemies.find(e=>e.home===hall.id&&!e.roam);
      Object.assign(foe,offset(p,yaw-.43,2.1),{type:'cult',state:'wind',mode:0,wind:.81,timer:.39,
        face:yaw-.43+Math.PI,aim:yaw-.43+Math.PI});
      strike(g); p.act.t=p.act.wind*.9;
    }
  }
  s.dirty=false;
  return s;
}
