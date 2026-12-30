import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [out='ranks.json',source='src/marble',runs=4,length=50]=process.argv.slice(2);
const {createRace,step,dt,standings}=await import(pathToFileURL(resolve(source,'engine.js')));
const results=[];
for(let map=0;map<11;map++)for(const n of [8,12,20])for(let i=0;i<runs;i++){
  const seed=map*100000+n*1000+i;
  const r=createRace(Array(n).fill('A'),seed,map,+length);
  let hits=0,bounces=0,outside=false,leaders=0,lateLeaders=0,passes=0,early,previous;
  const moves=Array(n).fill(0);
  r.course.hit=b=>{hits++;if(b.vy< -100)bounces++;};
  while(r.ticks*dt<length*3+15&&r.order.length<n){
    step(r);
    for(const b of r.balls)if(!(b.x>=11&&b.x<=349&&b.y>=0))outside=true;
    if(r.ticks%30&&r.order.length<n)continue;
    const order=standings(r),positions=[];
    order.forEach((b,k)=>positions[b.id]=k);
    const progress=order[0].y/r.course.finish;
    if(progress>=.2&&!early)early=positions;
    if(previous){
      if(previous[order[0].id]!==0){leaders++;if(progress>=.5)lateLeaders++;}
      for(let j=0;j<n;j++){
        if(previous[j]!==positions[j])moves[j]++;
        if(progress>=.5)for(let k=0;k<j;k++)
          if((previous[j]-previous[k])*(positions[j]-positions[k])<0)passes++;
      }
    }
    previous=positions;
  }
  const failed=new Set(r.order.map(b=>b.id)).size!==n;
  const first=r.order[0]?.time,last=r.order.at(-1)?.time;
  const rho=1-6*previous.reduce((s,v,j)=>s+(v-early[j])**2,0)/(n*(n*n-1));
  results.push({map,n,seed,leaders,lateLeaders,moves,perBall:moves.reduce((a,b)=>a+b)/n,rho,passes,hits,bounces,first,last,gap:last-first,failed,outside,rescues:r.rescues});
  if(failed||outside)console.log('FAIL',seed,r.balls.filter(b=>!b.time).map(b=>[b.x,b.y,r.course.sections[b.section]?.kind]));
}
writeFileSync(out,JSON.stringify(results));