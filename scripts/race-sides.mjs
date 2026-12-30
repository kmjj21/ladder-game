import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [file,src='src/marble',runs=6,mixes=36]=process.argv.slice(2);
const {createRace,step,dt,standings}=await import(pathToFileURL(resolve(src,'engine.js')));
const results=[];
for(let map=0;map<=10;map++)for(const n of [8,12,20])for(let i=0;i<(map===10?mixes:runs);i++){
 const seed=map*100000+n*1000+i;
 const race=createRace(Array(n).fill('a'),seed,map,50);
 const lanes=[0,1,2].map(()=>({entries:0,ticks:0,dy:0}));
 const stats={map,n,seed,lanes,spin:0,up:0,passes:0,max:0,edge:0,bad:false};
 for(const b of race.balls){
   b.lane=b.x<90?0:b.x>270?2:1;
   lanes[b.lane].entries++;
   b.low=b.startEdge=b.y;
 }
 race.course.touch=b=>{b.low=b.startEdge=b.y;};
 race.course.hit=(b,o)=>{
   if(o.size&&!o.rock)stats.spin++;
   if(b.vy< -100)stats.up++;
 };
 let previous;
 while(race.ticks<165/dt&&race.order.length<n){
   step(race);
   for(const b of race.balls){
     if(b.time&&b.done)continue;
     if(b.time)b.done=true;
     if(!(b.x>=11&&b.x<=349&&b.y>=0&&Math.hypot(b.vx,b.vy)<=545.001))stats.bad=true;
     const wall=Math.min(b.x,360-b.x);
     b.low=Math.min(b.low,b.y);
     b.startEdge=wall<=54?Math.min(b.startEdge,b.y):b.y;
     stats.max=Math.max(stats.max,b.y-b.low);
     stats.edge=Math.max(stats.edge,b.y-b.startEdge);
     if(b.y>=236){
       const zone=lanes[b.x<54?0:b.x>306?2:1];
       zone.ticks++;zone.dy+=b.y-b.prev;
     }
   }
   if(race.ticks%30===0||race.order.length===n){
     const pos=[];
     standings(race).forEach((b,k)=>pos[b.id]=k);
     if(previous)for(let j=1;j<n;j++)for(let k=0;k<j;k++)
       if((previous[j]-previous[k])*(pos[j]-pos[k])<0)stats.passes++;
     previous=pos;
   }
 }
 stats.fail=race.order.length!==n||new Set(race.order.map(b=>b.id)).size!==n||
   race.order.some((b,k)=>!(b.prev<race.course.finish&&b.y>=race.course.finish&&
     Number.isFinite(b.time)&&(!k||race.order[k-1].time<=b.time)));
 stats.winner=race.order[0]?.lane;
 stats.time=race.ticks*dt;
 if(stats.fail||stats.bad)console.log('FAIL',seed,race.balls.filter(b=>!b.time).map(b=>[b.x,b.y,race.course.sections[b.section]?.kind]));
 results.push(stats);
}
writeFileSync(file,JSON.stringify(results));