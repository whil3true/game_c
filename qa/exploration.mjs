import {generate,random,shuffle,route,dist} from '../src/world.js';
import {newRun,metaNew,context,tick} from '../src/game.js';
import {pilot,command} from './pilot.js';
import {writeFile,mkdir} from 'node:fs/promises';
// At each reached junction this scout chooses an unvisited local exit, then backtracks.
function survey(w,seed){
 const rng=random(seed^0xb4e3),seen=new Set(),walk=[w.start];
 function visit(id){seen.add(id);if(id===w.boss)return true;
  for(const next of shuffle(w.nodes[id].links,rng)){if(seen.has(next))continue;walk.push(next);if(visit(next))return true;walk.push(id);}
  return false;
 }
 visit(w.start);return walk;
}
const results=[];
for(const seed of (process.argv.slice(2).length?process.argv.slice(2).map(Number):[7,24,29,74,81917,235,1104,2026])){
 const w=generate(seed),meta=metaNew(),s=newRun(w,meta),g=context(w,s,meta),way=survey(w,seed),ai=pilot(g,way);let input,stuck=0,last=0;
 for(let f=0;f<60*3600&&!s.outcome;f++){
   if(f%3===0){const d=ai.step();command(g,d);input=d.input;}tick(g,1/60,input);g.events.length=0;
   if(f%3600===0){if(ai.log.length===last)stuck++;else stuck=0;last=ai.log.length;if(stuck>=3)break;}
 }
 const result={seed,shortestSites:route(w,w.start,w.boss).length,blindWaypoints:way.length,blindPathMetres:Math.round(way.slice(1).reduce((sum,id,i)=>sum+dist(w.nodes[id],w.nodes[way[i]]),0)),outcome:s.outcome,seconds:+s.time.toFixed(2),waypointsReached:ai.log.length,explored:s.seen.length,kills:s.stats.kills,clears:s.stats.clears,weapon:s.p.weapon};
 console.log(JSON.stringify(result));results.push(result);
}
await mkdir('qa/results',{recursive:true});await writeFile('qa/results/exploration.json',JSON.stringify({method:'Depth-first local exits, fixed seeds, free movement and ordinary combat. No idle time or human deliberation. A simulation, not observed human playtime.',results},null,2)+'\n');

