import {createRace,step,dt} from '../src/marble/engine.js';
import {themes} from '../src/marble/course.js';
import {mkdirSync,writeFileSync} from 'node:fs';
const [file='work/r3/results.json',runs=2,from=0,to=themes.length]=process.argv.slice(2);
import {dirname} from 'node:path';
mkdirSync(dirname(file),{recursive:true});
const races=[],types={};
for(let map=+from;map<to;map++){
 for(const [level,seconds] of [25,50,88].entries()){
  const times=[];
  for(const n of [8,12,20])for(let i=0;i<runs;i++){
   const seed=map*100000+n*1000+level*100+i;
   const r=createRace(Array(n).fill('중복'),seed,map,seconds);
   let hits=0,rebounds=0,changes=0,stalls=0,out=false,leader;
   const record=k=>types[k]??={hits:0,passes:0,seconds:0};
   r.course.hit=(b,o,speed)=>{
    if(speed<55)return;
    hits++;record(o.kind).hits++;
    if(b.vy < -100)rebounds++;
   };
   while(r.order.length<n && r.ticks*dt<seconds*3+15){
    step(r);
    if(!r.order.length&&r.ticks%30===0){
     const first=r.balls.reduce((a,b)=>b.y>a.y?b:a);
     if(leader&&leader!==first)changes++;
     leader=first;
    }
    for(const b of r.balls){
     if(!(b.x>=11&&b.x<=349&&b.y>=0))out=true;
     if(b.idle===144&&!b.time)stalls++;
     const s=r.course.sections[b.passed||0];
     if(!s)continue;
     if(b.y>=s.y-65)b.enter??=r.ticks;
     if(b.y>=s.end-65){
      const t=record(s.kind);t.passes++;t.seconds+=(r.ticks-b.enter)*dt;
      b.enter=null;b.passed=(b.passed||0)+1;
     }
    }
   }
   const fail=new Set(r.order.map(b=>b.id)).size!==n;
   const last=r.order.at(-1)?.time;
   if(fail||out)console.log('ERROR',map,n,seconds,seed,r.balls.filter(b=>!b.time).map(b=>[b.x,b.y,r.course.sections[b.section]?.kind]));
   else times.push(last);
   races.push({map,n,level,seed,first:r.order[0]?.time,last,hits,rebounds,changes,stalls,rescues:r.rescues,fail,out,height:r.course.finish,count:r.course.sections.length,objects:r.course.sections.reduce((sum,s)=>sum+s.items.length,0)});
  }
  console.log(map,level,...[Math.min(...times),times.reduce((a,b)=>a+b,0)/times.length,Math.max(...times)].map(x=>x.toFixed(1)));
 }
}
writeFileSync(file,JSON.stringify({races,types}));