import {palette} from './palette.js';
export const width=360, radius=11, dt=1/120;
export function randomFrom(seed){
  return ()=>{
    seed=(seed+0x6d2b79f5)>>>0;
    let t=Math.imul(seed^(seed>>>15),seed|1);
    t^=t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
import {buildCourse,move,themes} from './course.js';
export function createRace(names,seed,map=0,seconds=50){
  const random=randomFrom(seed);
  map=map==='random'?Math.floor(random()*themes.length):Number(map);
  const course=buildCourse(random,map,seconds,names.length);
  const ids=names.map((_,i)=>i);
  for(let i=ids.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [ids[i],ids[j]]=[ids[j],ids[i]];
  }
  const cols=Math.min(10,names.length);
  const balls=ids.map((id,slot)=>{
    const row=Math.floor(slot/cols), count=Math.min(cols,names.length-row*cols);
    return {id,slot,name:names[id],color:palette[id],
      x:180+((slot%cols)-(count-1)/2)*Math.min(33,290/count),y:78-row*31,
      vx:(random()-.5)*360,vy:random()*110,angle:0,high:0,idle:0};
  });
  return {seed,map,seconds,course,balls,order:[],ticks:0,rescues:0};
}
export function award(rule,rank,count){
  if(rule.mode==='custom') return rule.labels[rank-1]||null;
  const hit={first:rank===1,last:rank===count,top:rank<=rule.n,bottom:rank>count-rule.n,exact:rank===rule.n};
  return hit[rule.mode]?rule.label:null;
}
export function standings(race){
  return race.order.concat(race.balls.filter(b=>!b.time).sort((a,b)=>b.y-a.y||a.slot-b.slot));
}
function strike(course,b,o,speed){
  if(speed<55)return;
  course.hit?.(b,o,speed);
  if(speed>course.impact){
    course.impact=speed;
    course.sound=o.elastic>=.85?'boing':speed>245?'rebound':'tick';
  }
}
function surface(b,nx,ny,depth,rebound){
  b.x+=nx*depth;b.y+=ny*depth;
  const v=b.vx*nx+b.vy*ny;
  if(v>=0)return 0;
  const impulse=-v*(1+rebound);
  b.vx+=impulse*nx;b.vy+=impulse*ny;
  const slip=b.vy*nx-b.vx*ny+b.spin*radius;
  const friction=Math.sign(slip)*Math.min(Math.abs(slip)/3,impulse*.085);
  b.vx+=friction*ny;b.vy-=friction*nx;b.spin-=2*friction/radius;
  return -v;
}
function walls(b,course){
  let hit=0;
  if(b.x<radius) hit=surface(b,1,0,radius-b.x,.48);
  if(b.x>width-radius) hit=surface(b,-1,0,b.x-width+radius,.48);
  if(b.y<radius) surface(b,0,1,radius-b.y,.35);
  if(course.gate>0 && b.y>=84 && b.y<100 && Math.min(b.x,width-b.x)<course.gate){
    hit=Math.max(hit,surface(b,0,-1,b.y-84,.12));
  }
  for(const r of course.buckets[Math.floor(b.y/128)]||[]){
    if(r.pin){
      const dx=b.x-r.x,dy=b.y-r.y,d2=dx*dx+dy*dy,R=radius+r.r;
      if(d2<R*R && d2){
        const d=Math.sqrt(d2);
        course.touch?.(b);
        const impact=surface(b,dx/d,dy/d,R-d,r.elastic);
        strike(course,b,r,impact);
        hit=Math.max(hit,impact);
      }
      continue;
    }
    const y=b.y-r.y;
    if(y < Math.min(0,r.dy)-18 || y>Math.max(0,r.dy)+18)continue;
    const x=b.x-r.x,t=Math.max(0,Math.min(1,(x*r.dx+y*r.dy)/r.len2));
    const dx=x-t*r.dx,dy=y-t*r.dy,d2=dx*dx+dy*dy;
    if(d2>=17*17 || !d2)continue;
    course.touch?.(b);
    const d=Math.sqrt(d2);
    const vx=r.vx||-(r.omega||0)*r.dy*(t-.5),vy=r.vy||(r.omega||0)*r.dx*(t-.5);
    b.vx-=vx;b.vy-=vy;
    const impact=surface(b,dx/d,dy/d,17-d,r.elastic??.36);
    b.vx+=vx;b.vy+=vy;
    strike(course,b,r,impact);
    if(r.boost&&impact>0)b.vx+=Math.sign(r.dx)*Math.min(impact*.34,120);
    hit=Math.max(hit,impact);
  }
  b.x=Math.max(radius,Math.min(width-radius,b.x));
  return hit;
}
function collide(a,b){
  const dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;
  if(d2>=4*radius*radius)return 0;
  const d=Math.sqrt(d2),nx=d?dx/d:1,ny=d?dy/d:0,p=radius-d/2;
  a.x-=nx*p;a.y-=ny*p;b.x+=nx*p;b.y+=ny*p;
  const speed=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
  if(speed<=0)return 0;
  const impulse=.905*speed;
  a.vx-=nx*impulse;a.vy-=ny*impulse;b.vx+=nx*impulse;b.vy+=ny*impulse;
  return speed;
}
export function step(race){
  const {balls,course,order}=race, crossed=[];
  course.impact=0;course.sound=null;
  course.gate=180*Math.max(0,1-(race.ticks+1)*dt/.17);
  for(const o of course.moving)move(o,(race.ticks+1)*dt);
  let bounce=0,contact=0;
  for(const b of balls){
    if(b.time)continue;
    b.prev=b.y;
    b.vy+=595*dt;
    const drag=Math.min(.9984,545/Math.hypot(b.vx,b.vy));
    b.vx*=drag;b.vy*=drag;
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    b.spin=(b.spin||0)*.999;b.angle+=b.spin*dt;
    if(b.y>b.high+6){b.high=b.y;b.idle=0;}
    // Same impulse rule for every stalled ball. Never adjust its position or rank.
    if(++b.idle>360){
      b.stalls=(b.stalls||0)+1;
      b.vy=-220-(b.stalls%4)*45;b.vx=(b.x<180?1:-1)*(b.stalls%2?245:-285);b.idle=0;race.rescues++;
    }
  }
  for(let k=0;k<3;k++){
    for(let i=0;i<balls.length;i++){
      const a=balls[i];if(a.time)continue;
      for(let j=i+1;j<balls.length;j++){
        const b=balls[j];if(!b.time)contact=Math.max(contact,collide(a,b));
      }
    }
    for(const b of balls)if(!b.time)bounce=Math.max(bounce,walls(b,course));
  }
  for(const b of balls){
    if(b.time)continue;
    const limit=Math.min(1,545/Math.hypot(b.vx,b.vy));
    b.vx*=limit;b.vy*=limit;
    b.section??=0;
    if(b.y>=course.sections[b.section]?.end){b.section++;}
    if(b.section && b.y<course.sections[b.section-1].end)b.section--;
    if(b.y>=course.finish){
      b.time=(race.ticks+(course.finish-b.prev)/(b.y-b.prev))*dt;
      crossed.push(b);
    }
  }
  crossed.sort((a,b)=>a.time-b.time||a.slot-b.slot);
  order.push(...crossed);race.ticks++;
  return crossed.length?'arrive':course.sound||(contact>110||bounce>145?'tick':null);
}
