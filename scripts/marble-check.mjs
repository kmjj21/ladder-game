import {createRace,step,dt,width,radius} from '../src/marble/engine.js';
import {themes} from '../src/marble/course.js';
const runs=Number(process.argv[2]||3);
for(const n of [2,8,12,20]){
 const ids=Array(n).fill(0),slots=ids.slice(),last=ids.slice();
 for(let map=0;map<themes.length;map++){
  const stats=[];
  for(const seconds of [25,50,88]){
   let total=0,max=0,fail=0,rescues=0,changes=0;
   for(let i=0;i<runs;i++){
    const seed=100000*map+1000*n+seconds*10+i;
    const r=createRace(Array(n).fill('중복'),seed,map,seconds);
    let lead;
    while(r.order.length<n && r.ticks*dt<seconds*3+15){
     step(r);
     let first;
     for(const b of r.balls){
      if(!(b.x>=radius-.01&&b.x<=width-radius+.01&&b.y>=0))throw Error('bounds '+seed);
      if(!first||b.y>first.y)first=b;
     }
     if(!r.order.length&&r.ticks%30===0){if(lead&&lead!==first)changes++;lead=first;}
    }
    if(new Set(r.order.map(b=>b.id)).size!==n){fail++;console.log('FAIL',seed,map,n,seconds,r.balls.filter(b=>!b.time).map(b=>[b.x,b.y,r.course.sections[b.section]?.kind]));continue;}
    ids[r.order[0].id]++;slots[r.order[0].slot]++;last[r.order.at(-1).id]++;
    total+=r.ticks*dt;max=Math.max(max,r.ticks*dt);rescues+=r.rescues;
   }
   stats.push([+(total/(runs-fail)).toFixed(1),+max.toFixed(1),fail,rescues,changes]);
  }
  console.log(n,map,JSON.stringify(stats));
 }
 console.log(JSON.stringify({n,runs,ids,slots,last}));
}
