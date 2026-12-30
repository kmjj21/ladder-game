import test from 'node:test';
import assert from 'node:assert/strict';
import {createRace,step,dt,standings,award} from '../src/marble/engine.js';

function run(names,seed){
  const r=createRace(names,seed);
  while(r.ticks*dt<165&&r.order.length<names.length)step(r);
  return r;
}
for(const n of [2,8,12,20])test('구슬 '+n+'명 중복 이름, 완주, 순위 및 재시작',()=>{
  const names=Array(n).fill('같은이름');names[0]='가나다라마바사'.repeat(10);
  const starts=new Set();
  for(let seed=1;seed<=12;seed++){
    const r=run(names,seed);
    starts.add(r.balls[0].id);
    assert.equal(new Set(r.order.map(b=>b.id)).size,n);
    assert.equal(new Set(r.balls.map(b=>b.color)).size,n);
    assert.deepEqual(standings(r),r.order);
    for(const [i,b] of r.order.entries()){
      assert.equal(b.name,names[b.id]);
      assert.ok(b.y>=r.course.finish && b.prev<r.course.finish);
      if(i)assert.ok(b.time>=r.order[i-1].time);
    }
  }
  assert.ok(starts.size>1);
});
test('같은 시드에서 이름과 색이 물리에 영향을 주지 않음',()=>{
  const a=run(['가','나','다'],73),b=createRace(['나','가','라'],73);
  for(const ball of b.balls)ball.color='pink';
  while(b.ticks<a.ticks)step(b);
  assert.deepEqual(a.order.map(x=>[x.id,x.time]),b.order.map(x=>[x.id,x.time]));
});
test('한 스텝 내 통과 시각 우선, 동시라면 무작위 출발 슬롯 우선',()=>{
  const r=createRace(['a','b','c'],92);
  r.balls.forEach((b,i)=>Object.assign(b,{y:r.course.finish-(i===0?1:.5),vy:200,vx:0}));
  step(r);assert.deepEqual(r.order.map(b=>b.slot),[1,2,0]);
});
test('맞부딪히는 구슬은 튕기고 정체 시 같은 해소 조건을 적용',()=>{
  const r=createRace(['a','b'],30);
  r.balls.forEach((b,i)=>Object.assign(b,{x:160+i*22,vx:i?-100:100,vy:0}));
  step(r);assert.ok(r.balls[0].vx<0 && r.balls[1].vx>0);
  r.balls.forEach(b=>{b.idle=360;b.high=100;});step(r);
  assert.equal(r.rescues,2);
});
test('당첨 방식 6종과 직접 입력',()=>{
  for(const [mode,ranks] of Object.entries({first:[1],last:[5],top:[1,2],bottom:[4,5],exact:[2],custom:[1,3]})){
    const rule={mode,n:2,label:'당번',labels:['간식','','청소']};
    assert.deepEqual([1,2,3,4,5].filter(i=>award(rule,i,5)),ranks);
  }
});

import {themes,modules,move} from '../src/marble/course.js';
for(const [map,[title]] of themes.entries()){
  test(title+' · 고정 시간 간격과 배속별 결과 일치',()=>{
    const names=Array(8).fill('같은 이름');
    const simulate=batch=>{
      const race=createRace(names,4582,map,15);
      while(race.order.length<8&&race.ticks<7200){
        for(let i=0;i<batch&&race.order.length<8;i++)step(race);
      }
      assert.equal(new Set(race.order.map(b=>b.id)).size,8);
      return race.order.map(b=>[b.id,b.time]);
    };
    assert.deepEqual(simulate(1),simulate(4));
    const courses=[25,50,88].map(t=>createRace(names,41,map,t).course);
    assert.ok(courses[0].finish<courses[1].finish&&courses[1].finish<courses[2].finish);
    assert.notDeepEqual(courses[0].sections,createRace(names,42,map,15).course.sections);
  });
}
test('모든 모듈의 충돌체와 이동 표면, 랜덤 맵',()=>{
  const kinds=new Set(),selected=new Set();
  for(let i=0;i<50;i++){
    const r=createRace(['가','나'],i,'random',60);
    selected.add(r.map);
    for(const s of r.course.sections){
      kinds.add(s.kind);
      assert.ok(s.items.length>1);
      for(const o of s.items)assert.ok(r.course.buckets[Math.floor(o.y/128)].includes(o));
    }
    for(const o of r.course.moving){
      const before=[o.x,o.y];move(o,.23);assert.notDeepEqual([o.x,o.y],before);
    }
  }
  assert.equal(selected.size,themes.length);assert.deepEqual(kinds,new Set(Object.keys(modules)));
});
test('닫힌 게이트가 초반 낙하를 막고 열리면 통과한다',()=>{
  const r=createRace(['가','나'],1);
  const b=r.balls[0];Object.assign(b,{x:52,y:83,vx:0,vy:300});
  step(r);assert.ok(b.y<=84);
  for(let i=0;i<60;i++)step(r);
  assert.ok(b.y>100);
});
test('랜덤 믹스 재현과 응원 추적의 물리 독립성',()=>{
  const names=Array(20).fill('동명');
  const a=createRace(names,714,10,25),b=createRace(names,714,10,25);
  assert.deepEqual(a.course,b.course);
  const layouts=new Set();
  for(let seed=0;seed<50;seed++){
    const kinds=createRace(names,seed,10,25).course.sections.map(s=>s.kind);
    assert.ok(kinds.includes('fork')&&kinds.includes('neck'));
    layouts.add(kinds.join());
  }
  assert.ok(layouts.size>45);
  while(a.order.length<20&&a.ticks<10800){
    b.favorite=a.ticks%20;b.mode='cheer';
    step(a);step(b);
    for(const ball of a.balls){
      assert.ok(ball.x>=11&&ball.x<=349);
      assert.ok(Math.hypot(ball.vx,ball.vy)<=545.000001);
    }
  }
  assert.equal(a.order.length,20);
  assert.deepEqual(a.order,b.order);
});
test('스프링의 실제 상향 반동과 움직이는 발판의 속도',()=>{
  const r=createRace(['가','나'],71,5,50);
  const pin=r.course.sections.find(s=>s.kind==='spring').items[0];
  const ball=r.balls[0];
  Object.assign(ball,{x:pin.x,y:pin.y-pin.r-11,vx:0,vy:200});
  step(r);
  assert.ok(ball.vy<-200);
  assert.ok(r.course.moving.some(o=>o.lift&&o.vy));
});
test('핀 양옆의 통로 확보 및 벽 쪽 정체 회귀',()=>{
  for(const [seed,map,n,seconds] of [[220100,2,20,50],[212201,2,12,88],[920002,9,20,25]]){
    const r=createRace(Array(n).fill('중복'),seed,map,seconds);
    for(const s of r.course.sections.filter(s=>s.kind==='pins')){
      for(const p of s.items){
        if(p.guide)assert.ok(p.pin?Math.min(p.x,360-p.x)<=0:p.dx*(180-p.x)>0);
        else assert.ok(Math.min(p.x,360-p.x)-p.r>=28);
      }
    }
    while(r.ticks*dt<seconds*3+15&&r.order.length<n)step(r);
    assert.equal(new Set(r.order.map(b=>b.id)).size,n);
  }
});
test('회전판 다섯 배치, 회전 반경과 구슬 통로 및 랜덤 믹스',()=>{
  for(const map of [1,10]){
    const patterns=new Set(),sizes=new Set();
    for(let seed=1;seed<=60;seed++){
      const r=createRace(Array(20).fill('같은 이름'),seed,map,50);
      for(const s of r.course.sections.filter(s=>s.pattern!==undefined)){
        patterns.add(s.pattern);
        const hubs=new Map();
        for(const o of s.items.filter(o=>o.size)){
          sizes.add(Math.floor(o.size));
          assert.ok(Math.abs(Math.hypot(o.dx,o.dy)-2*o.size)<1e-6);
          assert.ok(o.size+o.r<Math.min(o.cx,360-o.cx));
          hubs.set(o.cx,o);
        }
        assert.equal(hubs.size,[1,2,2,3,3][s.pattern]);
        for(const a of hubs.values())for(const b of hubs.values()){
          if(a===b)continue;
          assert.ok(Math.hypot(a.cx-b.cx,a.cy-b.cy)-a.size-b.size-a.r-b.r>=22);
        }
      }
    }
    assert.equal(patterns.size,5);
    assert.ok(sizes.size>15);
  }
});
test('전 맵 후반 경쟁 구간의 문이 열리고 닫히며 접촉면이 교차하지 않음',()=>{
  for(let map=0;map<themes.length;map++){
    for(const n of [8,12,20]){
      const r=createRace(Array(n).fill('구슬'),9134,map,50);
      const last=r.course.sections.at(-1);
      assert.ok(['pulse','rebound'].includes(last.kind));
      const [a,b]=last.items;
      let min=Infinity,max=0;
      for(let i=0;i<600;i++){
        move(a,i*dt);move(b,i*dt);
        const gap=Math.abs(a.x+a.dx-b.x-b.dx)-a.r-b.r;
        min=Math.min(min,gap);max=Math.max(max,gap);
      }
      assert.ok(min>=0&&min<22&&max>44);
    }
  }
});
test('통통통 12명 벽 근처 정체 재현 시드 완주',()=>{
  const r=createRace(Array(12).fill('참가자'),212001,2,50);
  while(r.ticks*dt<165&&r.order.length<12)step(r);
  assert.equal(r.order.length,12);
});
test('랜덤 믹스는 모든 길이에서 회전판과 갈림길, 병목을 유지한다',()=>{
  let wheels=0,total=0;
  for(const n of [8,12,20])for(const seconds of [25,50,88])for(let seed=0;seed<100;seed++){
    const r=createRace(Array(n).fill('A'),seed,10,seconds);
    const sections=r.course.sections;
    const groups=sections.filter(s=>s.pattern!==undefined);
    assert.ok(groups.length>0);
    for(const kind of ['neck','fork'])assert.ok(sections.some(s=>s.kind===kind));
    if(seconds===50){wheels+=groups.length;total+=sections.length;}
  }
  assert.ok(wheels/total>.14&&wheels/total<.21);
});
test('사이드 유도 장애물은 벽에 붙고 자유 범퍼는 양옆에 공간이 있다',()=>{
  for(let map=0;map<themes.length;map++){
    const used=new Set();
    for(let seed=0;seed<30;seed++){
      const r=createRace(Array(20).fill('A'),seed,map,50);
      for(const s of r.course.sections)for(const p of s.items){
        if(p.pin&&!p.guide)assert.ok(Math.min(p.x,360-p.x)-p.r>=34.99);
        if(!p.guide)continue;
        used.add(p.x<180?'left':'right');
        assert.ok(r.course.buckets[Math.floor(p.y/128)].includes(p));
        if(p.pin)assert.ok(Math.min(p.x,360-p.x)<=0);
        else assert.ok(p.dy>0&&p.dx*(180-p.x)>0);
      }
    }
    assert.equal(used.size,2);
  }
});
test('랜덤 믹스 벽과 범퍼 사이 정체 회귀',()=>{
  const r=createRace(Array(20).fill('A'),1020010,10,50);
  while(r.ticks*dt<165&&r.order.length<20)step(r);
  assert.equal(r.order.length,20);
});
